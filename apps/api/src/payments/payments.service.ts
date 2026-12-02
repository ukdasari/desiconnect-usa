import { Inject, Injectable, Logger } from "@nestjs/common";
import type { Prisma } from "@desiconnect/database";
import type { CheckoutDto, PaymentDto, PricesDto } from "@desiconnect/contracts";
import { type AuthUser } from "../auth/auth.types";
import { badRequest, conflict, forbidden, notFound, unavailable } from "../common/errors";
import { PrismaService } from "../common/prisma.service";
import { APP_CONFIG, type AppConfig } from "../config/config.module";
import { NotificationsService } from "../notifications/notifications.service";
import { createCheckoutSession, verifyStripeSignature } from "./stripe";

const DAY = 86_400_000;
type Meta = { listingId?: string; days?: number; quantity?: number; partnerAdId?: string };

/**
 * Card payments through Stripe Checkout: featured listings, event tickets and partner ads.
 * Money is collected by the 1StopDesi Stripe account; ticket revenue is paid out to organizers by the team.
 * With no Stripe key outside production, a built-in test checkout stands in so everything can be tried end to end.
 */
@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  get testMode() {
    return !this.config.STRIPE_SECRET_KEY && this.config.NODE_ENV !== "production";
  }

  prices(): PricesDto {
    return {
      paymentsEnabled: !!this.config.STRIPE_SECRET_KEY || this.testMode,
      testMode: this.testMode,
      featured: [
        { days: 30, cents: this.config.FEATURED_30_CENTS },
        { days: 90, cents: this.config.FEATURED_90_CENTS },
      ],
      partnerAdMonthCents: this.config.PARTNER_AD_MONTH_CENTS,
    };
  }

  async featureListing(user: AuthUser, listingId: string, days: 30 | 90): Promise<CheckoutDto> {
    const listing = await this.prisma.listing.findFirst({ where: { id: listingId, deletedAt: null } });
    if (!listing || listing.ownerId !== user.id) throw notFound("Listing");
    if (listing.status !== "PUBLISHED") throw badRequest("Only live listings can be featured. Wait until it's approved.");
    const cents = days === 30 ? this.config.FEATURED_30_CENTS : this.config.FEATURED_90_CENTS;
    return this.checkout(user, {
      kind: "FEATURED_LISTING",
      amountCents: cents,
      description: `Featured listing for ${days} days: ${listing.title}`,
      metadata: { listingId, days },
      returnPath: `/provider/listings/${listing.id}`,
    });
  }

  async buyTickets(user: AuthUser, listingId: string, quantity: number): Promise<CheckoutDto> {
    const listing = await this.prisma.listing.findFirst({
      where: { id: listingId, status: "PUBLISHED", deletedAt: null },
      include: { event: { include: { registrations: { where: { status: "REGISTERED" }, select: { guests: true } } } } },
    });
    const event = listing?.event;
    if (!listing || !event) throw notFound("Event");
    if (!event.ticketsEnabled || !event.ticketPriceCents) throw badRequest("This event doesn't sell tickets here");
    if (listing.ownerId === user.id) throw badRequest("You can't buy tickets to your own event");
    if (event.startAt < new Date()) throw badRequest("This event has already started");
    const taken = event.registrations.reduce((n, r) => n + r.guests, 0);
    if (event.capacity && taken + quantity > event.capacity) throw conflict(`Only ${Math.max(0, event.capacity - taken)} tickets are left`);
    return this.checkout(user, {
      kind: "EVENT_TICKETS",
      amountCents: event.ticketPriceCents,
      quantity,
      description: `${quantity} ticket${quantity > 1 ? "s" : ""}: ${listing.title}`,
      metadata: { listingId, quantity },
      returnPath: `/listings/${listing.slug}`,
    });
  }

  async payForPartnerAd(user: AuthUser, partnerAdId: string): Promise<CheckoutDto> {
    const ad = await this.prisma.partnerAd.findUnique({ where: { id: partnerAdId } });
    if (!ad || ad.ownerId !== user.id) throw notFound("Partner ad");
    if (ad.status !== "AWAITING_PAYMENT") throw badRequest("This partner ad is already paid");
    return this.checkout(user, {
      kind: "PARTNER_AD",
      amountCents: this.config.PARTNER_AD_MONTH_CENTS * ad.months,
      description: `Partner panel spot for ${ad.months} month${ad.months > 1 ? "s" : ""}: ${ad.name}`,
      metadata: { partnerAdId },
      returnPath: "/provider/partner",
    });
  }

  async mine(user: AuthUser): Promise<PaymentDto[]> {
    const rows = await this.prisma.payment.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 50 });
    return Promise.all(rows.map((p) => this.toDto(p)));
  }

  async get(user: AuthUser, id: string): Promise<PaymentDto> {
    const p = await this.prisma.payment.findUnique({ where: { id } });
    if (!p || p.userId !== user.id) throw notFound("Payment");
    return this.toDto(p);
  }

  /** Stripe webhook. Only checkout.session.completed / expired matter; everything else is acknowledged. */
  async webhook(rawBody: Buffer | undefined, signature: string | undefined): Promise<{ received: true }> {
    if (!rawBody || !verifyStripeSignature(rawBody, signature, this.config.STRIPE_WEBHOOK_SECRET)) throw forbidden("Invalid signature");
    const event = JSON.parse(rawBody.toString("utf8")) as { type: string; data: { object: { id: string; payment_status?: string; payment_intent?: string | null; metadata?: { paymentId?: string } } } };
    const session = event.data.object;
    const paymentId = session.metadata?.paymentId;
    if (!paymentId) return { received: true };
    if (event.type === "checkout.session.completed" && session.payment_status === "paid") {
      await this.markPaid(paymentId, session.payment_intent ?? null);
    } else if (event.type === "checkout.session.expired") {
      await this.prisma.payment.updateMany({ where: { id: paymentId, status: "PENDING" }, data: { status: "CANCELLED" } });
    }
    return { received: true };
  }

  /** Test checkout (development only): pay or cancel without Stripe. */
  async testComplete(user: AuthUser, id: string, result: "paid" | "cancelled"): Promise<PaymentDto> {
    if (!this.testMode) throw forbidden("Test checkout is only available in development");
    const p = await this.prisma.payment.findUnique({ where: { id } });
    if (!p || p.userId !== user.id) throw notFound("Payment");
    if (result === "paid") await this.markPaid(id, `test_${id}`);
    else await this.prisma.payment.updateMany({ where: { id, status: "PENDING" }, data: { status: "CANCELLED" } });
    return this.get(user, id);
  }

  // ------------------------------------------------------------------ internals

  private async checkout(
    user: AuthUser,
    input: { kind: "FEATURED_LISTING" | "EVENT_TICKETS" | "PARTNER_AD"; amountCents: number; quantity?: number; description: string; metadata: Meta; returnPath: string },
  ): Promise<CheckoutDto> {
    if (!this.config.STRIPE_SECRET_KEY && !this.testMode) throw unavailable("Card payments aren't switched on yet. Please try again later.");
    const total = input.amountCents * (input.quantity ?? 1);
    const payment = await this.prisma.payment.create({
      data: { userId: user.id, kind: input.kind, amountCents: total, description: input.description, metadata: { ...input.metadata, returnPath: input.returnPath } },
    });
    const web = this.config.WEB_URL.replace(/\/$/, "");
    if (this.testMode) return { paymentId: payment.id, url: `${web}/checkout/test?payment=${payment.id}` };
    const session = await createCheckoutSession(this.config.STRIPE_SECRET_KEY, {
      amountCents: input.amountCents,
      quantity: input.quantity,
      name: input.description,
      successUrl: `${web}/checkout/done?payment=${payment.id}`,
      cancelUrl: `${web}${input.returnPath}?checkout=cancelled`,
      email: user.email,
      paymentId: payment.id,
    });
    await this.prisma.payment.update({ where: { id: payment.id }, data: { stripeSessionId: session.id } });
    return { paymentId: payment.id, url: session.url };
  }

  /** Marks a payment paid (once) and delivers what was bought. */
  private async markPaid(paymentId: string, stripePaymentId: string | null) {
    const claimed = await this.prisma.payment.updateMany({ where: { id: paymentId, status: "PENDING" }, data: { status: "PAID", paidAt: new Date(), stripePaymentId } });
    if (claimed.count !== 1) return; // already handled (webhooks can repeat)
    const p = await this.prisma.payment.findUniqueOrThrow({ where: { id: paymentId } });
    const meta = p.metadata as Meta;
    if (p.kind === "FEATURED_LISTING" && meta.listingId && meta.days) {
      const l = await this.prisma.listing.findUnique({ where: { id: meta.listingId }, select: { featuredUntil: true, title: true } });
      const from = Math.max(Date.now(), l?.featuredUntil?.getTime() ?? 0);
      await this.prisma.listing.update({ where: { id: meta.listingId }, data: { featuredUntil: new Date(from + meta.days * DAY) } });
    } else if (p.kind === "EVENT_TICKETS" && meta.listingId && meta.quantity) {
      await this.fulfillTickets(p.userId, meta.listingId, meta.quantity, p.amountCents, p.id);
    } else if (p.kind === "PARTNER_AD" && meta.partnerAdId) {
      await this.prisma.partnerAd.update({ where: { id: meta.partnerAdId }, data: { status: "IN_REVIEW" } });
      const admins = await this.prisma.user.findMany({ where: { roles: { some: { role: "ADMIN" } }, deletedAt: null, isDemo: false }, select: { id: true }, take: 10 });
      for (const a of admins) {
        await this.notifications.notify({ userId: a.id, eventType: "partner_ad.review", title: "A partner ad is waiting for review", body: p.description, payload: { partnerAdId: meta.partnerAdId } });
      }
    }
    this.logger.log({ paymentId, kind: p.kind, amountCents: p.amountCents }, "Payment received");
  }

  private async fulfillTickets(userId: string, listingId: string, quantity: number, cents: number, paymentId: string) {
    const existing = await this.prisma.eventRegistration.findUnique({ where: { eventId_userId: { eventId: listingId, userId } } });
    if (existing && existing.status === "REGISTERED") {
      await this.prisma.eventRegistration.update({ where: { id: existing.id }, data: { guests: existing.guests + quantity, paidCents: existing.paidCents + cents, paymentId } });
    } else if (existing) {
      await this.prisma.eventRegistration.update({ where: { id: existing.id }, data: { status: "REGISTERED", guests: quantity, paidCents: cents, paymentId } });
    } else {
      await this.prisma.eventRegistration.create({ data: { eventId: listingId, userId, guests: quantity, paidCents: cents, paymentId } });
    }
    const listing = await this.prisma.listing.findUnique({ where: { id: listingId }, select: { title: true, ownerId: true } });
    if (listing) {
      await this.notifications.notify({
        userId,
        eventType: "event.registered",
        title: `Your tickets for “${listing.title}”`,
        body: `You have ${quantity} ticket${quantity > 1 ? "s" : ""} ($${(cents / 100).toFixed(2)} paid). Show this email or your name at the door.`,
        payload: { listingId },
      });
    }
  }

  private async toDto(p: Prisma.PaymentGetPayload<object>): Promise<PaymentDto> {
    const meta = p.metadata as Meta & { returnPath?: string };
    return {
      id: p.id,
      kind: p.kind,
      status: p.status,
      amountCents: p.amountCents,
      description: p.description,
      createdAt: p.createdAt.toISOString(),
      paidAt: p.paidAt?.toISOString() ?? null,
      returnPath: meta.returnPath ?? "/account",
    };
  }
}
