import { Injectable } from "@nestjs/common";
import type { DashboardDto } from "@desiconnect/contracts";
import { PrismaService } from "../common/prisma.service";

/** Member number shown on the dashboard card, e.g. 1SD-26-7F3A2C. Stable for the life of the account. */
export const memberNumber = (id: string, createdAt: Date) => `1SD-${String(createdAt.getUTCFullYear()).slice(2)}-${id.replace(/-/g, "").slice(0, 6).toUpperCase()}`;

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async forUser(userId: string): Promise<DashboardDto> {
    const now = new Date();
    const [user, openRequests, upcomingEvents, applications, saved, alerts, unread, upcoming, requests, apps] = await Promise.all([
      this.prisma.user.findUniqueOrThrow({
        where: { id: userId },
        select: { id: true, createdAt: true, phone: true, city: true, zipCode: true, smsOptIn: true, localCredential: { select: { userId: true } } },
      }),
      this.prisma.inquiry.count({ where: { requesterId: userId, status: { in: ["NEW", "VIEWED", "RESPONDED"] } } }),
      this.prisma.eventRegistration.count({ where: { userId, status: { not: "CANCELLED" }, event: { startAt: { gte: now } } } }),
      this.prisma.jobApplication.count({ where: { applicantId: userId, status: { not: "WITHDRAWN" } } }),
      this.prisma.favorite.count({ where: { userId, listing: { status: "PUBLISHED", deletedAt: null } } }),
      this.prisma.alert.count({ where: { userId } }),
      this.prisma.notification.count({ where: { userId, channel: "IN_APP", readAt: null } }),
      this.prisma.eventRegistration.findMany({
        where: { userId, status: { not: "CANCELLED" }, event: { startAt: { gte: now } } },
        include: { event: { include: { listing: { select: { slug: true, title: true } } } } },
        orderBy: { event: { startAt: "asc" } },
        take: 5,
      }),
      this.prisma.inquiry.findMany({
        where: { requesterId: userId },
        include: { listing: { select: { slug: true, title: true } } },
        orderBy: { updatedAt: "desc" },
        take: 5,
      }),
      this.prisma.jobApplication.findMany({
        where: { applicantId: userId },
        include: { job: { include: { listing: { select: { slug: true, title: true } } } } },
        orderBy: { updatedAt: "desc" },
        take: 5,
      }),
    ]);
    return {
      memberNumber: memberNumber(user.id, user.createdAt),
      memberSince: user.createdAt.toISOString(),
      counts: { openRequests, upcomingEvents, applications, saved, alerts, unread },
      upcoming: upcoming.map((r) => ({
        id: r.id,
        title: r.event.listing.title,
        slug: r.event.listing.slug,
        startsAt: r.event.startAt.toISOString(),
        venue: r.event.venue,
        guests: r.guests,
      })),
      requests: requests.map((r) => ({ id: r.id, listingTitle: r.listing.title, listingSlug: r.listing.slug, status: r.status, updatedAt: r.updatedAt.toISOString() })),
      applications: apps.map((a) => ({ id: a.id, jobTitle: a.job.listing.title, jobSlug: a.job.listing.slug, status: a.status, updatedAt: a.updatedAt.toISOString() })),
      setup: {
        phone: !!user.phone,
        location: !!(user.city || user.zipCode),
        sms: user.smsOptIn && !!user.phone,
        password: !!user.localCredential,
        alert: alerts > 0,
      },
    };
  }
}
