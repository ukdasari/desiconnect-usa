import { maskContactInfo, maskedName } from "@desiconnect/contracts";
import { Injectable } from "@nestjs/common";
import type { Prisma } from "@desiconnect/database";
import { timeZoneForState, type AppointmentDto, type BookingSettingsDto, type BookingSettingsInput, type CreateAppointmentInput, type SlotsDto, type Weekday } from "@desiconnect/contracts";
import { type AuthUser, isAdmin } from "../auth/auth.types";
import { badRequest, conflict, forbidden, notFound } from "../common/errors";
import { PrismaService } from "../common/prisma.service";
import { NotificationsService } from "../notifications/notifications.service";
import { addDays, zonedDate, zonedToUtc } from "./zoned-time";

type Hours = Partial<Record<Weekday, { open: string; close: string } | null>>;

const include = {
  listing: { select: { id: true, slug: true, title: true, location: { select: { state: true } } } },
  provider: { select: { id: true, businessName: true, ownerId: true } },
  requester: { select: { name: true } },
} satisfies Prisma.AppointmentInclude;

/** Earliest bookable time: 2 hours from now, so the business has notice. */
const LEAD_MS = 2 * 3_600_000;
const MAX_DAYS = 30;

/** A time in the business's own time zone (from its listing's state), e.g. "Sat, Dec 6, 10:30 AM". */
const fmtWhen = (d: Date, tz: string) =>
  d.toLocaleString("en-US", { timeZone: tz, weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZoneName: "short" });

@Injectable()
export class BookingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
  ) {}

  async settings(user: AuthUser): Promise<BookingSettingsDto> {
    const p = await this.myProvider(user);
    return { bookingEnabled: p.bookingEnabled, slotMinutes: p.slotMinutes, hours: (p.bookingHours as Hours | null) ?? {} };
  }

  async saveSettings(user: AuthUser, input: BookingSettingsInput): Promise<BookingSettingsDto> {
    const p = await this.myProvider(user);
    const hours = Object.fromEntries(Object.entries(input.hours).filter(([, v]) => v)) as Hours;
    if (input.bookingEnabled && !Object.keys(hours).length) throw badRequest("Add opening hours for at least one day", { hours: ["Add hours for at least one day"] });
    const saved = await this.prisma.provider.update({
      where: { id: p.id },
      data: { bookingEnabled: input.bookingEnabled, slotMinutes: input.slotMinutes, bookingHours: hours },
    });
    return { bookingEnabled: saved.bookingEnabled, slotMinutes: saved.slotMinutes, hours };
  }

  /** Free times for the next `days` days, skipping past times and existing bookings. */
  async slots(listingId: string, days = 14): Promise<SlotsDto> {
    const { provider, tz } = await this.bookableListing(listingId);
    const hours = (provider.bookingHours as Hours | null) ?? {};
    const step = provider.slotMinutes;
    const now = Date.now();
    const today = zonedDate(new Date(), tz).date;
    const end = zonedToUtc(addDays(today, Math.min(days, MAX_DAYS) + 1), "00:00", tz);
    const taken = await this.prisma.appointment.findMany({
      where: { providerId: provider.id, status: { in: ["REQUESTED", "CONFIRMED"] }, startsAt: { gte: new Date(now), lt: end } },
      select: { startsAt: true },
    });
    const busy = new Set(taken.map((t) => t.startsAt.getTime()));
    const out: SlotsDto["days"] = [];
    for (let i = 0; i < Math.min(days, MAX_DAYS); i++) {
      const date = addDays(today, i);
      const weekday = zonedDate(zonedToUtc(date, "12:00", tz), tz).weekday;
      const h = hours[weekday];
      if (!h) continue;
      const slots: string[] = [];
      for (let t = zonedToUtc(date, h.open, tz).getTime(), close = zonedToUtc(date, h.close, tz).getTime(); t + step * 60_000 <= close; t += step * 60_000) {
        if (t >= now + LEAD_MS && !busy.has(t)) slots.push(new Date(t).toISOString());
      }
      if (slots.length) {
        const label = zonedToUtc(date, "12:00", tz).toLocaleDateString("en-US", { timeZone: tz, weekday: "short", month: "short", day: "numeric" });
        out.push({ date, label, slots });
      }
    }
    return { timezone: tz, slotMinutes: step, days: out };
  }

  async book(user: AuthUser, input: CreateAppointmentInput): Promise<AppointmentDto> {
    const { listing, provider, tz } = await this.bookableListing(input.listingId);
    if (provider.ownerId === user.id) throw badRequest("You can't book your own business");
    const startsAt = new Date(input.startsAt);
    const open = await this.slots(listing.id, MAX_DAYS);
    if (!open.days.some((d) => d.slots.includes(startsAt.toISOString()))) throw conflict("That time was just taken or isn't available. Please pick another.");
    const appt = await this.prisma.appointment.create({
      data: {
        providerId: provider.id,
        requesterId: user.id,
        listingId: listing.id,
        startsAt,
        endsAt: new Date(startsAt.getTime() + provider.slotMinutes * 60_000),
        notes: input.notes ? maskContactInfo(input.notes) : null,
        phone: input.phone ?? null,
      },
      include,
    });
    await this.notifications.notify({
      userId: provider.ownerId,
      eventType: "appointment.requested",
      title: `New booking request: ${fmtWhen(startsAt, tz)}`,
      body: `${maskedName(user.name)} asked to book “${listing.title}” on ${fmtWhen(startsAt, tz)}.${input.notes ? ` Note: ${maskContactInfo(input.notes).slice(0, 150)}` : ""} Confirm or decline it in your dashboard.`,
      payload: { appointmentId: appt.id },
    });
    return this.toDto(appt, false);
  }

  async mine(user: AuthUser): Promise<AppointmentDto[]> {
    const rows = await this.prisma.appointment.findMany({ where: { requesterId: user.id }, include, orderBy: { startsAt: "desc" }, take: 50 });
    return rows.map((r) => this.toDto(r, false));
  }

  async forProvider(user: AuthUser): Promise<AppointmentDto[]> {
    const p = await this.myProvider(user);
    const rows = await this.prisma.appointment.findMany({
      where: { providerId: p.id, startsAt: { gte: new Date(Date.now() - 30 * 86_400_000) } },
      include,
      orderBy: { startsAt: "asc" },
      take: 200,
    });
    return rows.map((r) => this.toDto(r, true));
  }

  /** The business confirms, completes or declines; the customer can cancel. */
  async update(user: AuthUser, id: string, status: "CONFIRMED" | "CANCELLED" | "COMPLETED"): Promise<AppointmentDto> {
    const appt = await this.prisma.appointment.findUnique({ where: { id }, include });
    if (!appt) throw notFound("Booking");
    const isBusiness = appt.provider.ownerId === user.id || isAdmin(user);
    const isCustomer = appt.requesterId === user.id;
    if (!isBusiness && !isCustomer) throw notFound("Booking");
    if (!isBusiness && status !== "CANCELLED") throw forbidden("You can only cancel your booking");
    if (appt.status === "CANCELLED" || appt.status === "COMPLETED") throw badRequest(`This booking is already ${appt.status.toLowerCase()}`);
    const updated = await this.prisma.appointment.update({ where: { id }, data: { status }, include });
    const when = fmtWhen(appt.startsAt, timeZoneForState(appt.listing?.location.state));
    const what = appt.listing?.title ?? appt.provider.businessName;
    if (isBusiness && status === "CONFIRMED") {
      await this.notifications.notify({ userId: appt.requesterId, eventType: "appointment.confirmed", title: `Booking confirmed: ${when}`, body: `${appt.provider.businessName} confirmed your booking for “${what}” on ${when}.`, payload: { appointmentId: id } });
    } else if (status === "CANCELLED") {
      await this.notifications.notify(
        isBusiness
          ? { userId: appt.requesterId, eventType: "appointment.cancelled", title: `Booking declined: ${when}`, body: `${appt.provider.businessName} can't make ${when} for “${what}”. Please pick another time.`, payload: { appointmentId: id } }
          : { userId: appt.provider.ownerId, eventType: "appointment.cancelled_by_customer", title: `Booking cancelled: ${when}`, body: `The customer cancelled their booking for “${what}” on ${when}.`, payload: { appointmentId: id } },
      );
    }
    return this.toDto(updated, isBusiness);
  }

  private async myProvider(user: AuthUser) {
    if (!user.providerId) throw forbidden("Set up your business profile first");
    const p = await this.prisma.provider.findFirst({ where: { id: user.providerId, deletedAt: null } });
    if (!p) throw forbidden("Set up your business profile first");
    return p;
  }

  private async bookableListing(listingId: string) {
    const listing = await this.prisma.listing.findFirst({
      where: { id: listingId, status: "PUBLISHED", deletedAt: null },
      include: { provider: true, location: { select: { state: true } } },
    });
    if (!listing?.provider || listing.provider.deletedAt || !listing.provider.bookingEnabled) throw notFound("Online booking for this listing");
    return { listing, provider: listing.provider, tz: timeZoneForState(listing.location.state) };
  }

  private toDto(r: Prisma.AppointmentGetPayload<{ include: typeof include }>, forBusiness: boolean): AppointmentDto {
    return {
      id: r.id,
      status: r.status,
      startsAt: r.startsAt.toISOString(),
      endsAt: r.endsAt?.toISOString() ?? null,
      notes: r.notes,
      phone: r.phone,
      listing: r.listing ? { id: r.listing.id, slug: r.listing.slug, title: r.listing.title } : null,
      provider: { id: r.provider.id, businessName: r.provider.businessName },
      timeZone: timeZoneForState(r.listing?.location.state),
      requester: forBusiness ? { name: maskedName(r.requester.name) } : undefined,
      createdAt: r.createdAt.toISOString(),
    };
  }
}
