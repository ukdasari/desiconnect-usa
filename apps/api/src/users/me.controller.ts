import { Controller, Delete, Get, HttpCode, Param, Patch, Post } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { blockProviderSchema, changePasswordSchema, deleteAccountSchema, type BlockedProviderDto, registerDeviceSchema, updateProfileSchema, type UpdateProfileInput } from "@desiconnect/contracts";
import type { z } from "zod";
import { AuditService } from "../audit/audit.service";
import { AuthService } from "../auth/auth.service";
import { CurrentUser } from "../auth/decorators";
import type { AuthUser } from "../auth/auth.types";
import { PrismaService } from "../common/prisma.service";
import { ApiZodBody, ZodBody } from "../common/zod";
import { EngagementService } from "../engagement/engagement.service";
import { listingSummaryInclude, toListingSummary } from "../listings/listing.mapper";
import { ListingsService } from "../listings/listings.service";
import { AccountService } from "./account.service";
import { DashboardService } from "./dashboard.service";
import { badRequest, notFound } from "../common/errors";

@ApiTags("me")
@ApiBearerAuth()
@Controller("me")
export class MeController {
  constructor(
    private readonly auth: AuthService,
    private readonly prisma: PrismaService,
    private readonly engagement: EngagementService,
    private readonly listings: ListingsService,
    private readonly audit: AuditService,
    private readonly account: AccountService,
    private readonly dashboardService: DashboardService,
  ) {}

  @Delete()
  @HttpCode(200)
  @ApiOperation({ summary: "Delete my account and personal data (body: { confirm: \"DELETE\" })" })
  @ApiZodBody(deleteAccountSchema)
  deleteAccount(@CurrentUser() user: AuthUser, @ZodBody(deleteAccountSchema) _body: z.infer<typeof deleteAccountSchema>) {
    return this.account.deleteAccount(user);
  }

  @Get()
  @ApiOperation({ summary: "Current user" })
  me(@CurrentUser() user: AuthUser) {
    return this.auth.me(user.id);
  }

  @Patch()
  @ApiOperation({ summary: "Update my profile" })
  @ApiZodBody(updateProfileSchema)
  async update(@CurrentUser() user: AuthUser, @ZodBody(updateProfileSchema) body: z.output<typeof updateProfileSchema> & UpdateProfileInput) {
    const current = await this.prisma.user.findUniqueOrThrow({ where: { id: user.id }, select: { phone: true, smsOptIn: true } });
    const phone = body.phone ?? current.phone;
    if (body.smsOptIn && !phone) throw badRequest("Add a mobile number to get text messages", { phone: ["Add a mobile number to get texts"] });
    const smsChanged = body.smsOptIn !== undefined && body.smsOptIn !== current.smsOptIn;
    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        name: body.name,
        phone: body.phone,
        city: body.city,
        state: body.state,
        zipCode: body.zipCode,
        preferredLanguages: body.preferredLanguages,
        ...(smsChanged ? { smsOptIn: body.smsOptIn, smsOptInAt: body.smsOptIn ? new Date() : null } : {}),
        // Keep a record of the text-message consent (TCPA): when, and to which number.
        ...(smsChanged ? { consents: { create: { type: "SMS", granted: !!body.smsOptIn, context: body.smsOptIn ? `phone:${phone}` : null } } } : {}),
      },
    });
    return this.auth.me(user.id);
  }

  @Get("dashboard")
  @ApiOperation({ summary: "Account overview: counts, upcoming events, latest requests and applications, setup checklist" })
  dashboard(@CurrentUser() user: AuthUser) {
    return this.dashboardService.forUser(user.id);
  }

  @Post("password")
  @HttpCode(200)
  @ApiOperation({ summary: "Set a password (link or social accounts) or change it" })
  @ApiZodBody(changePasswordSchema)
  async password(@CurrentUser() user: AuthUser, @ZodBody(changePasswordSchema) body: z.output<typeof changePasswordSchema>) {
    const session = await this.auth.changePassword(user.id, body);
    return { updated: true, token: session.token, expiresAt: session.expiresAt };
  }

  @Post("sessions/revoke")
  @HttpCode(200)
  @ApiOperation({ summary: "Sign out of every other device; returns a fresh session for this one" })
  async revokeSessions(@CurrentUser() user: AuthUser) {
    await this.auth.revokeSessions(user.id);
    const session = await this.auth.sessionFor(user.id);
    return { token: session.token, expiresAt: session.expiresAt };
  }

  @Get("inquiries")
  @ApiOperation({ summary: "Requests I have sent" })
  inquiries(@CurrentUser() user: AuthUser) {
    return this.engagement.myInquiries(user);
  }

  @Get("applications")
  @ApiOperation({ summary: "Jobs I have applied to" })
  applications(@CurrentUser() user: AuthUser) {
    return this.engagement.myApplications(user);
  }

  @Get("registrations")
  @ApiOperation({ summary: "Events I have registered for" })
  registrations(@CurrentUser() user: AuthUser) {
    return this.engagement.myRegistrations(user);
  }

  @Get("listings")
  @ApiOperation({ summary: "Listings I own, in every status" })
  myListings(@CurrentUser() user: AuthUser) {
    return this.listings.mine(user);
  }

  @Get("blocks")
  @ApiOperation({ summary: "Businesses and listings I've blocked" })
  async blocks(@CurrentUser() user: AuthUser): Promise<BlockedProviderDto[]> {
    const [businesses, listings] = await Promise.all([
      this.prisma.userBlock.findMany({ where: { userId: user.id }, include: { provider: { select: { businessName: true } } } }),
      this.prisma.listingBlock.findMany({ where: { userId: user.id }, include: { listing: { select: { title: true } } } }),
    ]);
    return [
      ...businesses.map((r) => ({ id: r.providerId, providerId: r.providerId, kind: "business" as const, businessName: r.provider.businessName, blockedAt: r.createdAt.toISOString() })),
      ...listings.map((r) => ({ id: r.listingId, kind: "listing" as const, businessName: r.listing.title, blockedAt: r.createdAt.toISOString() })),
    ].sort((x, y) => y.blockedAt.localeCompare(x.blockedAt));
  }

  @Post("blocks")
  @HttpCode(200)
  @ApiOperation({
    summary: "Block a business (or a listing nobody has claimed): hides it from me, stops its messages, and flags it to the 1StopDesi team",
  })
  @ApiZodBody(blockProviderSchema)
  async block(@CurrentUser() user: AuthUser, @ZodBody(blockProviderSchema) body: z.infer<typeof blockProviderSchema>) {
    let providerId = body.providerId;
    let listing: { id: string; ownerId: string; providerId: string | null } | null = null;
    if (body.listingId) {
      listing = await this.prisma.listing.findFirst({ where: { id: body.listingId, deletedAt: null }, select: { id: true, ownerId: true, providerId: true } });
      if (!listing) throw notFound("Listing");
      providerId = listing.providerId ?? undefined;
    }
    const reason = `Blocked by a member${body.details ? `: ${body.details}` : ""}`;
    if (providerId) {
      // A listing that belongs to a business: block the whole business.
      const provider = await this.prisma.provider.findUnique({ where: { id: providerId }, select: { id: true, ownerId: true } });
      if (!provider) throw notFound("Business");
      if (provider.ownerId === user.id) throw badRequest("You can't block your own business");
      await this.prisma.$transaction([
        this.prisma.userBlock.upsert({
          where: { userId_providerId: { userId: user.id, providerId: provider.id } },
          create: { userId: user.id, providerId: provider.id },
          update: {},
        }),
        // Every block reaches the moderation queue so the team can act on abusive businesses.
        this.prisma.report.create({ data: { reporterId: user.id, targetType: "PROVIDER", targetId: provider.id, reason: "OTHER", details: reason } }),
      ]);
      await this.audit.log({ actorId: user.id, action: "provider.blocked", resourceType: "provider", resourceId: provider.id });
      return { blocked: true, kind: "business", id: provider.id };
    }
    // An unclaimed listing: block just that listing.
    if (listing!.ownerId === user.id) throw badRequest("You can't block your own listing");
    await this.prisma.$transaction([
      this.prisma.listingBlock.upsert({
        where: { userId_listingId: { userId: user.id, listingId: listing!.id } },
        create: { userId: user.id, listingId: listing!.id },
        update: {},
      }),
      this.prisma.report.create({ data: { reporterId: user.id, targetType: "LISTING", targetId: listing!.id, reason: "OTHER", details: reason } }),
    ]);
    await this.audit.log({ actorId: user.id, action: "listing.blocked", resourceType: "listing", resourceId: listing!.id });
    return { blocked: true, kind: "listing", id: listing!.id };
  }

  @Delete("blocks/:id")
  @HttpCode(200)
  @ApiOperation({ summary: "Unblock a business or listing (pass a business id, a listing id, or the listing id of a blocked business)" })
  async unblock(@CurrentUser() user: AuthUser, @Param("id") id: string) {
    const listing = await this.prisma.listing.findUnique({ where: { id }, select: { providerId: true } }).catch(() => null);
    const providerIds = [id, ...(listing?.providerId ? [listing.providerId] : [])];
    await this.prisma.$transaction([
      this.prisma.userBlock.deleteMany({ where: { userId: user.id, providerId: { in: providerIds } } }),
      this.prisma.listingBlock.deleteMany({ where: { userId: user.id, listingId: id } }),
    ]);
    return { blocked: false };
  }

  @Get("favorites")
  @ApiOperation({ summary: "Saved listings" })
  async favorites(@CurrentUser() user: AuthUser) {
    const rows = await this.prisma.favorite.findMany({
      where: { userId: user.id, listing: { status: "PUBLISHED", deletedAt: null, NOT: [{ provider: { blockedBy: { some: { userId: user.id } } } }, { blockedBy: { some: { userId: user.id } } }] } },
      include: { listing: { include: listingSummaryInclude } },
      orderBy: { createdAt: "desc" },
    });
    return rows.map((r) => toListingSummary(r.listing, { isFavorite: true }));
  }

  @Get("notifications")
  @ApiOperation({ summary: "In-app notifications (latest 50)" })
  async notifications(@CurrentUser() user: AuthUser) {
    const rows = await this.prisma.notification.findMany({ where: { userId: user.id, channel: "IN_APP" }, orderBy: { createdAt: "desc" }, take: 50 });
    return rows.map((n) => ({ id: n.id, eventType: n.eventType, title: n.title, body: n.body, read: !!n.readAt, createdAt: n.createdAt.toISOString() }));
  }

  @Post("notifications/read-all")
  @HttpCode(200)
  async readAll(@CurrentUser() user: AuthUser) {
    const { count } = await this.prisma.notification.updateMany({ where: { userId: user.id, readAt: null }, data: { readAt: new Date(), status: "READ" } });
    return { updated: count };
  }

  @Post("devices")
  @HttpCode(200)
  @ApiOperation({ summary: "Register this device's Expo push token" })
  @ApiZodBody(registerDeviceSchema)
  async registerDevice(@CurrentUser() user: AuthUser, @ZodBody(registerDeviceSchema) body: z.infer<typeof registerDeviceSchema>) {
    // A token belongs to one device; if another account used it before, move it to this user.
    await this.prisma.deviceToken.upsert({
      where: { token: body.token },
      update: { userId: user.id, platform: body.platform, lastSeenAt: new Date() },
      create: { userId: user.id, token: body.token, platform: body.platform },
    });
    return { registered: true };
  }

  @Delete("devices/:token")
  @ApiOperation({ summary: "Unregister a push token (on sign-out)" })
  async removeDevice(@CurrentUser() user: AuthUser, @Param("token") token: string) {
    const { count } = await this.prisma.deviceToken.deleteMany({ where: { token, userId: user.id } });
    return { removed: count };
  }

  @Delete("ai-history")
  @ApiOperation({ summary: "Delete all of my Desi AI conversation history" })
  async deleteAiHistory(@CurrentUser() user: AuthUser) {
    const { count } = await this.prisma.aiConversation.deleteMany({ where: { userId: user.id } });
    await this.audit.log({ actorId: user.id, action: "ai.history.delete", resourceType: "user", resourceId: user.id, metadata: { conversations: count } });
    return { deletedConversations: count };
  }
}
