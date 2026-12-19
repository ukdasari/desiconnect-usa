import { Inject, Injectable } from "@nestjs/common";
import bcrypt from "bcryptjs";
import { randomUUID } from "node:crypto";
import type { LoginInput, MeDto, RegisterInput, Role, SessionDto } from "@desiconnect/contracts";
import { APP_CONFIG, type AppConfig } from "../config/config.module";
import { PrismaService } from "../common/prisma.service";
import { AuditService } from "../audit/audit.service";
import { conflict, forbidden, tooMany, unauthenticated } from "../common/errors";
import type { AuthUser } from "./auth.types";
import { TokenService, type VerifiedClaims } from "./token.service";

const userInclude = {
  roles: true,
  providers: { where: { deletedAt: null }, select: { id: true } },
  localCredential: { select: { userId: true } },
} as const;

@Injectable()
export class AuthService {
  private readonly adminEmails: Set<string>;
  private static dummyHash: string | undefined;

  constructor(
    private readonly prisma: PrismaService,
    private readonly tokens: TokenService,
    private readonly audit: AuditService,
    @Inject(APP_CONFIG) config: AppConfig,
  ) {
    this.adminEmails = new Set(
      config.BOOTSTRAP_ADMIN_EMAILS.split(",").map((e) => e.trim().toLowerCase()).filter(Boolean),
    );
  }

  /** Bootstrap admins get ADMIN only once they've proved they own the address (link, Google, verified OIDC). */
  private initialRoles(email: string, emailVerified: boolean): Role[] {
    return emailVerified && this.adminEmails.has(email.toLowerCase()) ? ["CONSUMER", "ADMIN"] : ["CONSUMER"];
  }

  /** Rejects every sign-in token issued before now (password change, suspension, "sign out everywhere"). */
  async revokeSessions(userId: string): Promise<void> {
    await this.prisma.user.update({ where: { id: userId }, data: { tokensValidAfter: new Date() } });
  }

  /**
   * Call when a sign-in proved the person owns the email (email link, verified Google/OIDC). If the account
   * was created with a password but the email was never proved, someone else may have registered it first
   * ("pre-hijacking"): drop that password and sign out every other session, so only the real owner keeps access.
   */
  async confirmEmailOwnership(userId: string): Promise<void> {
    const user = await this.prisma.user.findUnique({ where: { id: userId }, select: { emailVerifiedAt: true, localCredential: { select: { userId: true } } } });
    if (!user || user.emailVerifiedAt) return;
    if (user.localCredential) {
      await this.prisma.localCredential.delete({ where: { userId } });
      await this.revokeSessions(userId);
      await this.audit.log({ actorId: userId, action: "user.unverified_password_removed", resourceType: "user", resourceId: userId });
    }
    await this.prisma.user.update({ where: { id: userId }, data: { emailVerifiedAt: new Date() } });
  }

  // Per-account sign-in lockout: after MAX_FAILURES wrong passwords in WINDOW_MS, refuse that email for LOCK_MS.
  private static readonly MAX_FAILURES = 8;
  private static readonly WINDOW_MS = 15 * 60_000;
  private static readonly LOCK_MS = 15 * 60_000;
  private readonly failures = new Map<string, { count: number; since: number; lockedUntil: number }>();

  private assertNotLocked(email: string) {
    const f = this.failures.get(email);
    if (f && f.lockedUntil > Date.now()) {
      throw tooMany("Too many wrong passwords for this account. Wait 15 minutes, or sign in with an email link instead.");
    }
  }

  private recordFailure(email: string) {
    const now = Date.now();
    let f = this.failures.get(email);
    if (!f || now - f.since > AuthService.WINDOW_MS) f = { count: 0, since: now, lockedUntil: 0 };
    f.count += 1;
    if (f.count >= AuthService.MAX_FAILURES) f.lockedUntil = now + AuthService.LOCK_MS;
    this.failures.set(email, f);
    if (this.failures.size > 50_000) for (const [k, v] of this.failures) if (now - v.since > AuthService.WINDOW_MS && v.lockedUntil < now) this.failures.delete(k);
  }

  async register(input: RegisterInput): Promise<SessionDto> {
    if (this.tokens.mode !== "local") throw forbidden("Registration is handled by the identity provider");
    const existing = await this.prisma.user.findUnique({ where: { email: input.email } });
    if (existing) throw conflict("An account with this email already exists");
    const id = randomUUID();
    const user = await this.prisma.user.create({
      data: {
        id,
        authSubject: `local:${id}`,
        email: input.email,
        name: input.name,
        roles: { create: this.initialRoles(input.email, false).map((role) => ({ role })) },
        localCredential: { create: { passwordHash: await bcrypt.hash(input.password, 12) } },
        consents: { create: [{ type: "TERMS", granted: true }, { type: "PRIVACY", granted: true }] },
      },
      include: userInclude,
    });
    await this.audit.log({ actorId: user.id, action: "user.register", resourceType: "user", resourceId: user.id });
    return this.session(user);
  }

  async login(input: LoginInput): Promise<SessionDto> {
    if (this.tokens.mode !== "local") throw forbidden("Sign-in is handled by the identity provider");
    const email = input.email.toLowerCase();
    this.assertNotLocked(email);
    const user = await this.prisma.user.findUnique({ where: { email: input.email }, include: { ...userInclude, localCredential: true } });
    // Compare against a dummy hash when the user is missing so response time doesn't reveal which emails exist.
    const hash = user?.localCredential?.passwordHash ?? (AuthService.dummyHash ??= bcrypt.hashSync(randomUUID(), 12));
    const ok = await bcrypt.compare(input.password, hash);
    if (!user || !user.localCredential || !ok || user.deletedAt) {
      this.recordFailure(email);
      throw unauthenticated("Email or password is incorrect");
    }
    this.failures.delete(email);
    return this.session(user);
  }

  /**
   * POST /auth/session. Exchanges a verified access token (plus, in OIDC mode, the ID token from the same
   * sign-in) for a platform user, creating or linking it on first sign-in.
   */
  async establishSession(token: string, idToken?: string): Promise<MeDto> {
    let claims: VerifiedClaims;
    try {
      claims = await this.tokens.verify(token);
    } catch {
      throw unauthenticated("Invalid or expired token");
    }
    if (this.tokens.mode === "local") {
      const user = await this.resolveClaims(claims);
      if (!user) throw unauthenticated("Account not found");
      return this.me(user.id);
    }

    // OIDC: identity details come from the ID token when the access token doesn't carry them.
    if (idToken) {
      let id: VerifiedClaims;
      try {
        id = await this.tokens.verifyIdToken(idToken);
      } catch {
        throw unauthenticated("Invalid ID token");
      }
      if (id.sub !== claims.sub) throw unauthenticated("ID token and access token belong to different users");
      claims = { sub: claims.sub, email: claims.email ?? id.email, emailVerified: claims.emailVerified ?? id.emailVerified, name: claims.name ?? id.name };
    }

    const existing = await this.prisma.user.findUnique({ where: { authSubject: claims.sub }, include: userInclude });
    if (existing) {
      if (existing.deletedAt) throw unauthenticated("Account not found");
      return this.me(existing.id);
    }
    if (!claims.email) throw unauthenticated("Your identity provider didn't share an email address. Include the 'email' scope.");
    if (this.tokens.requireVerifiedEmail && claims.emailVerified !== true) {
      throw forbidden("Verify your email address with your sign-in provider, then sign in again.");
    }
    const email = claims.email.toLowerCase();
    // Link to an existing account with the same (verified) email, e.g. one created before switching to OIDC.
    const byEmail = await this.prisma.user.findUnique({ where: { email } });
    if (byEmail && claims.emailVerified !== true) {
      // Never attach an identity to an existing account on the strength of an unverified email.
      throw forbidden("An account with this email already exists. Verify your email with your sign-in provider to link it.");
    }
    if (byEmail?.deletedAt) throw unauthenticated("Account not found");
    const user = byEmail
      ? await this.prisma.user.update({ where: { id: byEmail.id }, data: { authSubject: claims.sub, emailVerifiedAt: byEmail.emailVerifiedAt ?? new Date() }, include: userInclude })
      : await this.prisma.user.create({
          data: {
            authSubject: claims.sub,
            email,
            name: claims.name ?? null,
            roles: { create: this.initialRoles(email, claims.emailVerified === true).map((role) => ({ role })) },
            emailVerifiedAt: claims.emailVerified === true ? new Date() : null,
            consents: { create: [{ type: "TERMS", granted: true }, { type: "PRIVACY", granted: true }] },
          },
          include: userInclude,
        });
    await this.audit.log({
      actorId: user.id,
      action: byEmail ? "user.link_identity" : "user.register",
      resourceType: "user",
      resourceId: user.id,
      metadata: { provider: "oidc" },
    });
    return this.me(user.id);
  }

  /**
   * Used by AuthGuard on every request. Returns null for invalid tokens or subjects without an account
   * (in OIDC mode the account is created only by POST /auth/session).
   */
  async authenticate(token: string): Promise<AuthUser | null> {
    let claims: VerifiedClaims;
    try {
      claims = await this.tokens.verify(token);
    } catch {
      return null;
    }
    return this.resolveClaims(claims);
  }

  private async resolveClaims(claims: VerifiedClaims): Promise<AuthUser | null> {
    const user = await this.prisma.user.findUnique({ where: { authSubject: claims.sub }, include: userInclude });
    if (!user || user.deletedAt) return null;
    if (user.tokensValidAfter && (claims.issuedAtMs === undefined || claims.issuedAtMs < user.tokensValidAfter.getTime())) return null;
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      roles: [...new Set(user.roles.map((r) => r.role as Role))],
      providerId: user.providers[0]?.id ?? null,
      suspended: user.status === "SUSPENDED",
    };
  }

  /** Session for an existing user (social sign-in). */
  async sessionFor(userId: string): Promise<SessionDto> {
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: userId } });
    return this.session(user);
  }

  /** New account from a social sign-in: no password; the linked identity is how they sign in. */
  async createSocialUser(input: { email: string; name: string | null; provider: string; providerUserId: string; emailVerified: boolean }) {
    const id = randomUUID();
    return this.prisma.user.create({
      data: {
        id,
        authSubject: `local:${id}`,
        email: input.email,
        name: input.name,
        roles: { create: this.initialRoles(input.email, input.emailVerified).map((role) => ({ role })) },
        emailVerifiedAt: input.emailVerified ? new Date() : null,
        consents: { create: [{ type: "TERMS", granted: true }, { type: "PRIVACY", granted: true }] },
        socialIdentities: { create: { provider: input.provider, providerUserId: input.providerUserId, email: input.email } },
      },
    });
  }

  /** New account from an email sign-in link: the link proved they own the address; no password yet. */
  async createEmailLinkUser(email: string) {
    const id = randomUUID();
    const user = await this.prisma.user.create({
      data: {
        id,
        authSubject: `local:${id}`,
        email,
        roles: { create: this.initialRoles(email, true).map((role) => ({ role })) },
        emailVerifiedAt: new Date(),
        consents: { create: [{ type: "TERMS", granted: true }, { type: "PRIVACY", granted: true }] },
      },
    });
    await this.audit.log({ actorId: user.id, action: "user.register", resourceType: "user", resourceId: user.id, metadata: { via: "email_link" } });
    return user;
  }

  /**
   * Set a first password, or change it. Changing needs the current password, unless they signed in with an
   * email link in the last 15 minutes (that is the "forgot password" path: the link proved they own the email).
   */
  async changePassword(userId: string, input: { currentPassword?: string; newPassword: string }): Promise<SessionDto> {
    if (this.tokens.mode !== "local") throw forbidden("Passwords are managed by the identity provider");
    const cred = await this.prisma.localCredential.findUnique({ where: { userId } });
    if (cred) {
      if (input.currentPassword) {
        if (!(await bcrypt.compare(input.currentPassword, cred.passwordHash))) throw unauthenticated("Your current password is incorrect");
      } else {
        const user = await this.prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { email: true } });
        const recentLink = await this.prisma.loginLink.findFirst({
          where: { email: user.email, usedAt: { gte: new Date(Date.now() - 15 * 60_000) } },
        });
        if (!recentLink) throw unauthenticated("Enter your current password, or sign in with an email link first if you've forgotten it");
      }
    }
    const passwordHash = await bcrypt.hash(input.newPassword, 12);
    await this.prisma.localCredential.upsert({ where: { userId }, create: { userId, passwordHash }, update: { passwordHash } });
    await this.audit.log({ actorId: userId, action: cred ? "user.password_changed" : "user.password_set", resourceType: "user", resourceId: userId });
    // Changing a password signs out every other device (setting a first one doesn't); this request gets a fresh session.
    if (cred) await this.revokeSessions(userId);
    return this.sessionFor(userId);
  }

  private async session(user: { id: string; email: string }): Promise<SessionDto> {
    const { token, expiresAt } = await this.tokens.signLocal(user.id, user.email);
    return { token, expiresAt: expiresAt.toISOString(), user: await this.me(user.id) };
  }

  async me(userId: string): Promise<MeDto> {
    const u = await this.prisma.user.findUniqueOrThrow({ where: { id: userId }, include: userInclude });
    return {
      id: u.id,
      email: u.email,
      name: u.name,
      phone: u.phone,
      city: u.city,
      state: u.state,
      zipCode: u.zipCode,
      preferredLanguages: u.preferredLanguages,
      roles: [...new Set(u.roles.map((r) => r.role as Role))],
      providerId: u.providers[0]?.id ?? null,
      suspended: u.status === "SUSPENDED",
      smsOptIn: u.smsOptIn && !!u.phone,
      hasPassword: !!u.localCredential,
      createdAt: u.createdAt.toISOString(),
    };
  }
}
