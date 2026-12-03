import { Injectable } from "@nestjs/common";
import type { Prisma } from "@desiconnect/database";
import type { PartnerAdDto, PartnerAdInput } from "@desiconnect/contracts";
import type { AuthUser } from "../auth/auth.types";
import { badRequest, notFound } from "../common/errors";
import { PrismaService } from "../common/prisma.service";
import { NotificationsService } from "../notifications/notifications.service";
import { StorageService } from "../storage/storage.service";

export const PARTNER_LOGO_MAX_BYTES = 2 * 1024 * 1024;
const DAY = 86_400_000;

/** PNG, JPEG or WebP, judged by the file's bytes rather than its name. */
export function sniffImage(buffer: Buffer): { mime: string; extension: string } | null {
  if (buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return { mime: "image/png", extension: ".png" };
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return { mime: "image/jpeg", extension: ".jpg" };
  if (buffer.subarray(0, 4).toString("latin1") === "RIFF" && buffer.subarray(8, 12).toString("latin1") === "WEBP") return { mime: "image/webp", extension: ".webp" };
  return null;
}

type Row = Prisma.PartnerAdGetPayload<object> & { owner?: { name: string | null; email: string } };

/** Self-serve sponsor tiles: a business uploads its logo, pays, an admin approves, and it runs for the paid months. */
@Injectable()
export class PartnerAdsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
    private readonly notifications: NotificationsService,
  ) {}

  async create(user: AuthUser, input: PartnerAdInput, file?: Express.Multer.File): Promise<PartnerAdDto> {
    if (!file) throw badRequest("Upload your logo", { logo: ["Upload your logo (PNG, JPG or WebP, up to 2 MB)"] });
    const type = sniffImage(file.buffer);
    if (!type) throw badRequest("Logo must be a PNG, JPG or WebP image", { logo: ["Use a PNG, JPG or WebP image"] });
    const logoKey = await this.storage.put("partner-logos", file.buffer, type.mime, type.extension);
    const ad = await this.prisma.partnerAd.create({
      data: { ownerId: user.id, name: input.name, url: input.url, tileColor: input.tileColor ?? null, months: input.months, market: input.market, logoKey },
    });
    return this.toDto(ad);
  }

  async mine(user: AuthUser): Promise<PartnerAdDto[]> {
    await this.expire();
    const rows = await this.prisma.partnerAd.findMany({ where: { ownerId: user.id }, orderBy: { createdAt: "desc" } });
    return rows.map((r) => this.toDto(r));
  }

  /** Live tiles for the panel, oldest first so early supporters keep their place. */
  async active(market?: string): Promise<PartnerAdDto[]> {
    await this.expire();
    const rows = await this.prisma.partnerAd.findMany({ where: { status: "ACTIVE", endsAt: { gt: new Date() }, ...(market ? { market } : {}) }, orderBy: { startsAt: "asc" }, take: 30 });
    return rows.map((r) => this.toDto(r));
  }

  async forAdmin(): Promise<PartnerAdDto[]> {
    await this.expire();
    const rows = await this.prisma.partnerAd.findMany({ where: { status: { not: "AWAITING_PAYMENT" } }, orderBy: { updatedAt: "desc" }, take: 100 });
    const owners = await this.prisma.user.findMany({ where: { id: { in: rows.map((r) => r.ownerId) } }, select: { id: true, name: true, email: true } });
    return rows.map((r) => this.toDto({ ...r, owner: owners.find((o) => o.id === r.ownerId) }));
  }

  async review(id: string, decision: "APPROVE" | "REJECT", note?: string): Promise<PartnerAdDto> {
    const ad = await this.prisma.partnerAd.findUnique({ where: { id } });
    if (!ad) throw notFound("Partner ad");
    if (ad.status !== "IN_REVIEW") throw badRequest("Only paid ads waiting for review can be approved or rejected");
    const now = new Date();
    const updated = await this.prisma.partnerAd.update({
      where: { id },
      data:
        decision === "APPROVE"
          ? { status: "ACTIVE", startsAt: now, endsAt: new Date(now.getTime() + ad.months * 30 * DAY), reviewNote: note ?? null }
          : { status: "REJECTED", reviewNote: note ?? null },
    });
    await this.notifications.notify(
      decision === "APPROVE"
        ? { userId: ad.ownerId, eventType: "partner_ad.approved", title: "Your partner ad is live", body: `${ad.name} now shows in the “Proudly supported by” panel for ${ad.months} month${ad.months > 1 ? "s" : ""}.`, payload: { partnerAdId: id } }
        : { userId: ad.ownerId, eventType: "partner_ad.rejected", title: "Your partner ad wasn't approved", body: `${note ? `${note} ` : ""}Reply to this email or use Contact us and we'll sort out a refund or a fix.`, payload: { partnerAdId: id } },
    );
    return this.toDto(updated);
  }

  async logo(id: string): Promise<{ buffer: Buffer; mime: string }> {
    const ad = await this.prisma.partnerAd.findUnique({ where: { id } });
    if (!ad || ad.status === "REJECTED") throw notFound("Logo");
    const buffer = await this.storage.get(ad.logoKey);
    return { buffer, mime: sniffImage(buffer)?.mime ?? "application/octet-stream" };
  }

  private async expire() {
    await this.prisma.partnerAd.updateMany({ where: { status: "ACTIVE", endsAt: { lte: new Date() } }, data: { status: "EXPIRED" } });
  }

  private toDto(r: Row): PartnerAdDto {
    return {
      id: r.id,
      name: r.name,
      url: r.url,
      // Served by the website, which proxies /api/v1/partner-ads/:id/logo.
      logoUrl: `/partner-logo/${r.id}`,
      tileColor: r.tileColor,
      market: r.market,
      status: r.status,
      months: r.months,
      startsAt: r.startsAt?.toISOString() ?? null,
      endsAt: r.endsAt?.toISOString() ?? null,
      reviewNote: r.reviewNote,
      owner: r.owner,
    };
  }
}
