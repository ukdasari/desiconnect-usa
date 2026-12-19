import { createHash, randomBytes } from "node:crypto";
import { Inject, Injectable, Logger } from "@nestjs/common";
import type { EmailLinkInput, SessionDto } from "@desiconnect/contracts";
import { APP_CONFIG, type AppConfig } from "../config/config.module";
import { PrismaService } from "../common/prisma.service";
import { forbidden, unauthenticated } from "../common/errors";
import { EmailService } from "../notifications/email.service";
import { emailLayout } from "../notifications/email-layout";
import { AuthService } from "./auth.service";
import { TokenService } from "./token.service";

const LINK_MINUTES = 20;
const MAX_LINKS_PER_HOUR = 5;

const hash = (token: string) => createHash("sha256").update(token).digest("hex");

/**
 * Passwordless sign-in: "email me a sign-in link". The same link signs in an existing account, creates a new
 * one, or lets someone who forgot their password get back in (then set a new password from their account).
 * Links are single-use, expire after 20 minutes and only their SHA-256 hash is stored.
 */
@Injectable()
export class EmailLinkService {
  private readonly logger = new Logger(EmailLinkService.name);
  /** Last link per email, kept only in development/tests so automated tests can follow it. */
  readonly devOutbox = new Map<string, string>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly auth: AuthService,
    private readonly tokens: TokenService,
    private readonly email: EmailService,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  /** Always answers the same way, so the response never reveals whether an account exists. */
  async request(input: EmailLinkInput): Promise<{ sent: true; minutes: number }> {
    if (this.tokens.mode !== "local") throw forbidden("Sign-in is handled by the identity provider");
    const recent = await this.prisma.loginLink.count({ where: { email: input.email, createdAt: { gte: new Date(Date.now() - 3_600_000) } } });
    if (recent >= MAX_LINKS_PER_HOUR) {
      this.logger.warn("Sign-in link limit reached for an address");
      return { sent: true, minutes: LINK_MINUTES };
    }
    const user = await this.prisma.user.findUnique({ where: { email: input.email }, select: { name: true, deletedAt: true, status: true } });
    if (user?.deletedAt) return { sent: true, minutes: LINK_MINUTES };

    const token = randomBytes(32).toString("base64url");
    await this.prisma.loginLink.create({
      data: { email: input.email, tokenHash: hash(token), next: input.next ?? null, expiresAt: new Date(Date.now() + LINK_MINUTES * 60_000) },
    });
    const url = `${this.config.WEB_URL.replace(/\/$/, "")}/auth/email?token=${encodeURIComponent(token)}`;
    if (this.config.NODE_ENV !== "production") this.devOutbox.set(input.email, token);

    const existing = !!user;
    const heading = existing ? "Your sign-in link" : "Finish creating your 1StopDesi account";
    const greeting = user?.name ? `Namaste ${user.name.split(" ")[0]},` : "Namaste,";
    const body = existing
      ? `${greeting}\n\nUse the button below to sign in to 1StopDesi. The link works once and expires in ${LINK_MINUTES} minutes.\n\nForgot your password? Sign in with this link, then set a new one under Account → Profile & security.`
      : `${greeting}\n\nTap the button below to create your free 1StopDesi account and sign in. The link works once and expires in ${LINK_MINUTES} minutes.\n\nBy continuing you agree to the 1StopDesi terms and privacy policy.`;
    await this.email.send({
      to: input.email,
      subject: existing ? "Your 1StopDesi sign-in link" : "Create your 1StopDesi account",
      text: `${body}\n\n${existing ? "Sign in" : "Create my account"}: ${url}\n\nDidn't ask for this? You can ignore this email; nobody can sign in without the link.`,
      html: emailLayout({
        heading,
        body,
        cta: { label: existing ? "Sign in to 1StopDesi" : "Create my account", url },
        footer: "Didn't ask for this? You can ignore this email; nobody can sign in without the link.",
      }),
    });
    return { sent: true, minutes: LINK_MINUTES };
  }

  /** Exchanges a link for a session. Creates the account on first use. */
  async verify(token: string): Promise<SessionDto & { next: string | null; created: boolean }> {
    if (this.tokens.mode !== "local") throw forbidden("Sign-in is handled by the identity provider");
    const link = await this.prisma.loginLink.findUnique({ where: { tokenHash: hash(token) } });
    const invalid = () => unauthenticated("This sign-in link has expired or was already used. Ask for a new one.");
    if (!link || link.usedAt || link.expiresAt < new Date()) throw invalid();
    // Mark used atomically so two clicks can't both sign in.
    const claimed = await this.prisma.loginLink.updateMany({ where: { id: link.id, usedAt: null }, data: { usedAt: new Date() } });
    if (claimed.count !== 1) throw invalid();

    let user = await this.prisma.user.findUnique({ where: { email: link.email } });
    if (user?.deletedAt) throw invalid();
    const created = !user;
    if (user) await this.auth.confirmEmailOwnership(user.id);
    user ??= await this.auth.createEmailLinkUser(link.email);
    const session = await this.auth.sessionFor(user.id);
    return { ...session, next: link.next, created };
  }
}
