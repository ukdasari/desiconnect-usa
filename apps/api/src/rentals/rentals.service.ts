import { Injectable } from "@nestjs/common";
import type { Prisma } from "@desiconnect/database";
import {
  MARKETS,
  RENTAL_MAX_AHEAD_DAYS,
  maskedName,
  marketForLocation,
  rentalCategoryName,
  rentalDays,
  type RentalCategory,
  type RentalDecisionInput,
  type RentalItemDto,
  type RentalItemInput,
  type RentalPackageDto,
  type RentalPackageInput,
  type RentalRequestDto,
  type RentalRequestInput,
  type RentalSettingsDto,
  type RentalSettingsInput,
  type RentalShopDto,
  type RentalShopSummaryDto,
} from "@desiconnect/contracts";
import { type AuthUser, isAdmin } from "../auth/auth.types";
import { badRequest, conflict, forbidden, notFound } from "../common/errors";
import { PrismaService } from "../common/prisma.service";
import { NotificationsService } from "../notifications/notifications.service";
import { sniffImage } from "../payments/partner-ads.service";
import { StorageService } from "../storage/storage.service";

const cents = (dollars: number | null | undefined) => (dollars === null || dollars === undefined ? null : Math.round(dollars * 100));
const money = (c: number) => `$${(c / 100).toLocaleString("en-US", { minimumFractionDigits: c % 100 ? 2 : 0, maximumFractionDigits: 2 })}`;
const isoDay = (d: Date) => d.toISOString().slice(0, 10);
const day = (s: string) => new Date(`${s}T00:00:00.000Z`);
const addDays = (s: string, n: number) => isoDay(new Date(day(s).getTime() + n * 86_400_000));
/** Today's date in a market's time zone, e.g. "2026-12-20". */
const todayIn = (tz: string) => new Date().toLocaleDateString("en-CA", { timeZone: tz });
const fmtDates = (a: string, b: string) => {
  const f = (s: string) => day(s).toLocaleDateString("en-US", { timeZone: "UTC", weekday: "short", month: "short", day: "numeric" });
  return a === b ? f(a) : `${f(a)} – ${f(b)}`;
};

const shopProviderSelect = {
  id: true,
  ownerId: true,
  businessName: true,
  verification: true,
  deletedAt: true,
  rentalsEnabled: true,
  rentalPickup: true,
  rentalDelivery: true,
  rentalDeliveryFeeCents: true,
  rentalMinOrderCents: true,
  rentalLeadDays: true,
  rentalPickupArea: true,
  rentalNotes: true,
  rentalMarket: true,
  locations: { where: { isPrimary: true }, select: { location: { select: { city: true, state: true } } }, take: 1 },
} satisfies Prisma.ProviderSelect;
type ShopProvider = Prisma.ProviderGetPayload<{ select: typeof shopProviderSelect }>;

const requestInclude = {
  provider: { select: { id: true, businessName: true, ownerId: true } },
  requester: { select: { name: true } },
  lines: true,
} satisfies Prisma.RentalRequestInclude;
type RequestRow = Prisma.RentalRequestGetPayload<{ include: typeof requestInclude }>;

type ItemRow = Prisma.RentalItemGetPayload<{ include: { provider: { select: { businessName: true } } } }>;
type PackageRow = Prisma.RentalPackageGetPayload<{ include: { items: { include: { item: { select: { name: true } } } } } }>;

/** Shops are public only when the business turned rentals on and an admin has verified it. */
const PUBLIC_SHOP: Prisma.ProviderWhereInput = { rentalsEnabled: true, verification: "VERIFIED", deletedAt: null };

@Injectable()
export class RentalsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
    private readonly storage: StorageService,
  ) {}

  // ------------------------------------------------------------------ availability

  /**
   * Items already promised on [start, end] by confirmed requests: for each item, the busiest single day.
   * Packages count as their items. `exclude` skips one request (re-checking it on confirmation).
   */
  async reserved(providerId: string, start: string, end: string, exclude?: string): Promise<Map<string, number>> {
    const rows = await this.prisma.rentalRequest.findMany({
      where: { providerId, status: "CONFIRMED", startDate: { lte: day(end) }, endDate: { gte: day(start) }, ...(exclude ? { id: { not: exclude } } : {}) },
      select: { startDate: true, endDate: true, lines: { select: { itemId: true, quantity: true, package: { select: { items: { select: { itemId: true, quantity: true } } } } } } },
    });
    const perDay = new Map<string, Map<string, number>>(); // itemId -> date -> qty
    for (const r of rows) {
      const from = isoDay(r.startDate) > start ? isoDay(r.startDate) : start;
      const to = isoDay(r.endDate) < end ? isoDay(r.endDate) : end;
      const qty = new Map<string, number>();
      for (const l of r.lines) {
        if (l.itemId) qty.set(l.itemId, (qty.get(l.itemId) ?? 0) + l.quantity);
        for (const pi of l.package?.items ?? []) qty.set(pi.itemId, (qty.get(pi.itemId) ?? 0) + pi.quantity * l.quantity);
      }
      for (let d = from; d <= to; d = addDays(d, 1)) {
        for (const [itemId, q] of qty) {
          const m = perDay.get(itemId) ?? new Map<string, number>();
          m.set(d, (m.get(d) ?? 0) + q);
          perDay.set(itemId, m);
        }
      }
    }
    const out = new Map<string, number>();
    for (const [itemId, m] of perDay) out.set(itemId, Math.max(...m.values()));
    return out;
  }

  private validRange(start?: string, end?: string): { start: string; end: string } | null {
    if (!start || !/^\d{4}-\d{2}-\d{2}$/.test(start)) return null;
    const e = end && /^\d{4}-\d{2}-\d{2}$/.test(end) ? end : start;
    const days = rentalDays(start, e);
    return days >= 1 && days <= 31 ? { start, end: e } : null;
  }

  // ------------------------------------------------------------------ public shop

  async browse(query: { market?: string; category?: string; q?: string; start?: string; end?: string }): Promise<{ shops: RentalShopSummaryDto[]; items: RentalItemDto[] }> {
    const market = MARKETS.find((m) => m.slug === query.market)?.slug ?? "dfw";
    const providers = await this.prisma.provider.findMany({ where: { ...PUBLIC_SHOP, rentalMarket: market }, select: shopProviderSelect, take: 100 });
    if (!providers.length) return { shops: [], items: [] };
    const q = query.q?.trim().slice(0, 80);
    const items = await this.prisma.rentalItem.findMany({
      where: {
        providerId: { in: providers.map((p) => p.id) },
        active: true,
        ...(query.category ? { category: query.category } : {}),
        ...(q ? { OR: [{ name: { contains: q, mode: "insensitive" } }, { description: { contains: q, mode: "insensitive" } }] } : {}),
      },
      include: { provider: { select: { businessName: true } } },
      orderBy: [{ category: "asc" }, { priceCents: "asc" }],
      take: 200,
    });
    const range = this.validRange(query.start, query.end);
    const reservedBy = new Map<string, Map<string, number>>();
    if (range) for (const p of providers) reservedBy.set(p.id, await this.reserved(p.id, range.start, range.end));
    const allItems = await this.prisma.rentalItem.findMany({ where: { providerId: { in: providers.map((p) => p.id) }, active: true }, select: { providerId: true, category: true, priceCents: true, photoKey: true, id: true } });
    const shops = providers
      .map((p) => {
        const mine = allItems.filter((i) => i.providerId === p.id);
        return { ...this.shopSummary(p, mine.length), categories: [...new Set(mine.map((i) => i.category as RentalCategory))], fromPricePerDayCents: mine.length ? Math.min(...mine.map((i) => i.priceCents)) : null, photoUrl: mine.find((i) => i.photoKey) ? `/rental-photo/${mine.find((i) => i.photoKey)!.id}` : null };
      })
      .filter((s) => s.itemCount > 0)
      .sort((a, b) => b.itemCount - a.itemCount);
    return { shops, items: items.map((i) => this.itemDto(i, reservedBy.get(i.providerId))) };
  }

  async shop(providerId: string, query: { start?: string; end?: string }): Promise<RentalShopDto> {
    const p = await this.prisma.provider.findFirst({ where: { id: providerId, ...PUBLIC_SHOP }, select: shopProviderSelect });
    if (!p) throw notFound("This rental shop isn't open");
    return this.shopDto(p, query, true);
  }

  async photo(itemId: string): Promise<{ buffer: Buffer; mime: string }> {
    const item = await this.prisma.rentalItem.findUnique({ where: { id: itemId }, select: { photoKey: true } });
    if (!item?.photoKey) throw notFound("No photo");
    const buffer = await this.storage.get(item.photoKey);
    return { buffer, mime: sniffImage(buffer)?.mime ?? "application/octet-stream" };
  }

  private shopSummary(p: ShopProvider, itemCount: number): RentalShopSummaryDto {
    return {
      providerId: p.id,
      businessName: p.businessName,
      city: p.locations[0]?.location.city ?? null,
      verified: p.verification === "VERIFIED",
      pickup: p.rentalPickup,
      delivery: p.rentalDelivery,
      deliveryFeeCents: p.rentalDelivery ? p.rentalDeliveryFeeCents : null,
      itemCount,
      fromPricePerDayCents: null,
      categories: [],
      photoUrl: null,
    };
  }

  private async shopDto(p: ShopProvider, query: { start?: string; end?: string }, publicOnly: boolean): Promise<RentalShopDto> {
    const [items, packages] = await Promise.all([
      this.prisma.rentalItem.findMany({ where: { providerId: p.id, ...(publicOnly ? { active: true } : {}) }, include: { provider: { select: { businessName: true } } }, orderBy: [{ category: "asc" }, { name: "asc" }] }),
      this.prisma.rentalPackage.findMany({ where: { providerId: p.id, ...(publicOnly ? { active: true } : {}) }, include: { items: { include: { item: { select: { name: true } } } } }, orderBy: { priceCents: "asc" } }),
    ]);
    const range = this.validRange(query.start, query.end);
    const reserved = range ? await this.reserved(p.id, range.start, range.end) : undefined;
    const itemDtos = items.map((i) => this.itemDto(i, reserved));
    const withPhoto = items.find((i) => i.photoKey);
    return {
      ...this.shopSummary(p, items.length),
      categories: [...new Set(items.map((i) => i.category as RentalCategory))],
      fromPricePerDayCents: items.length ? Math.min(...items.map((i) => i.priceCents)) : null,
      photoUrl: withPhoto ? `/rental-photo/${withPhoto.id}` : null,
      minimumOrderCents: p.rentalMinOrderCents,
      leadDays: p.rentalLeadDays,
      pickupArea: p.rentalPickupArea,
      notes: p.rentalNotes,
      items: itemDtos,
      packages: packages.filter((k) => !publicOnly || k.items.every((pi) => items.some((i) => i.id === pi.itemId && i.active))).map((k) => this.packageDto(k, itemDtos)),
    };
  }

  private itemDto(i: ItemRow, reserved?: Map<string, number>): RentalItemDto {
    return {
      id: i.id,
      providerId: i.providerId,
      businessName: i.provider.businessName,
      name: i.name,
      description: i.description,
      category: i.category as RentalCategory,
      categoryName: rentalCategoryName(i.category),
      pricePerDayCents: i.priceCents,
      depositCents: i.depositCents,
      quantity: i.quantity,
      available: Math.max(0, i.quantity - (reserved?.get(i.id) ?? 0)),
      photoUrl: i.photoKey ? `/rental-photo/${i.id}` : null,
      active: i.active,
    };
  }

  private packageDto(k: PackageRow, items: RentalItemDto[]): RentalPackageDto {
    const available = Math.min(...k.items.map((pi) => Math.floor((items.find((i) => i.id === pi.itemId)?.available ?? 0) / pi.quantity)));
    return {
      id: k.id,
      providerId: k.providerId,
      name: k.name,
      description: k.description,
      pricePerDayCents: k.priceCents,
      items: k.items.map((pi) => ({ itemId: pi.itemId, name: pi.item.name, quantity: pi.quantity })),
      available: Number.isFinite(available) ? Math.max(0, available) : 0,
      active: k.active,
    };
  }

  // ------------------------------------------------------------------ seller: settings, items, packages

  private async myProvider(user: AuthUser) {
    if (!user.providerId) throw forbidden("Set up your business profile first");
    const p = await this.prisma.provider.findFirst({ where: { id: user.providerId, deletedAt: null }, select: shopProviderSelect });
    if (!p) throw forbidden("Set up your business profile first");
    return p;
  }

  async settings(user: AuthUser): Promise<RentalSettingsDto> {
    return this.settingsDto(await this.myProvider(user));
  }

  private settingsDto(p: ShopProvider): RentalSettingsDto {
    return {
      rentalsEnabled: p.rentalsEnabled,
      pickup: p.rentalPickup,
      delivery: p.rentalDelivery,
      deliveryFeeCents: p.rentalDeliveryFeeCents,
      minimumOrderCents: p.rentalMinOrderCents,
      leadDays: p.rentalLeadDays,
      pickupArea: p.rentalPickupArea ?? "",
      notes: p.rentalNotes ?? "",
    };
  }

  async saveSettings(user: AuthUser, input: RentalSettingsInput): Promise<RentalSettingsDto> {
    const p = await this.myProvider(user);
    const loc = p.locations[0]?.location;
    const saved = await this.prisma.provider.update({
      where: { id: p.id },
      data: {
        rentalsEnabled: input.rentalsEnabled,
        rentalPickup: input.pickup,
        rentalDelivery: input.delivery,
        rentalDeliveryFeeCents: input.delivery ? cents(input.deliveryFee) : null,
        rentalMinOrderCents: cents(input.minimumOrder),
        rentalLeadDays: input.leadDays,
        rentalPickupArea: input.pickupArea || null,
        rentalNotes: input.notes || null,
        rentalMarket: marketForLocation(loc?.city, loc?.state).slug,
      },
      select: shopProviderSelect,
    });
    return this.settingsDto(saved);
  }

  async myShop(user: AuthUser): Promise<RentalShopDto & { settings: RentalSettingsDto; status: string }> {
    const p = await this.myProvider(user);
    const shop = await this.shopDto(p, {}, false);
    return { ...shop, settings: this.settingsDto(p), status: p.verification };
  }

  async createItem(user: AuthUser, input: RentalItemInput, file?: Express.Multer.File): Promise<RentalItemDto> {
    const p = await this.myProvider(user);
    if ((await this.prisma.rentalItem.count({ where: { providerId: p.id } })) >= 500) throw badRequest("A shop can have up to 500 items");
    const photoKey = file ? await this.savePhoto(file) : null;
    const item = await this.prisma.rentalItem.create({
      data: { providerId: p.id, name: input.name, description: input.description, category: input.category, priceCents: cents(input.pricePerDay)!, depositCents: cents(input.deposit), quantity: input.quantity, active: input.active, photoKey },
      include: { provider: { select: { businessName: true } } },
    });
    return this.itemDto(item);
  }

  async updateItem(user: AuthUser, id: string, input: RentalItemInput, file?: Express.Multer.File): Promise<RentalItemDto> {
    const p = await this.myProvider(user);
    const existing = await this.prisma.rentalItem.findFirst({ where: { id, providerId: p.id } });
    if (!existing) throw notFound("Item not found");
    const photoKey = file ? await this.savePhoto(file) : existing.photoKey;
    const item = await this.prisma.rentalItem.update({
      where: { id },
      data: { name: input.name, description: input.description, category: input.category, priceCents: cents(input.pricePerDay)!, depositCents: cents(input.deposit), quantity: input.quantity, active: input.active, photoKey },
      include: { provider: { select: { businessName: true } } },
    });
    if (file && existing.photoKey) await this.storage.remove(existing.photoKey).catch(() => undefined);
    return this.itemDto(item);
  }

  /** Removes an item, or hides it when past requests or packages still point at it. */
  async deleteItem(user: AuthUser, id: string): Promise<{ deleted: boolean; hidden: boolean }> {
    const p = await this.myProvider(user);
    const item = await this.prisma.rentalItem.findFirst({ where: { id, providerId: p.id }, include: { _count: { select: { lines: true, packages: true } } } });
    if (!item) throw notFound("Item not found");
    if (item._count.lines || item._count.packages) {
      await this.prisma.rentalItem.update({ where: { id }, data: { active: false } });
      return { deleted: false, hidden: true };
    }
    await this.prisma.rentalItem.delete({ where: { id } });
    if (item.photoKey) await this.storage.remove(item.photoKey).catch(() => undefined);
    return { deleted: true, hidden: false };
  }

  private async savePhoto(file: Express.Multer.File): Promise<string> {
    const type = sniffImage(file.buffer);
    if (!type) throw badRequest("Photo must be a PNG, JPG or WebP image", { photo: ["Use a PNG, JPG or WebP image"] });
    return this.storage.put("rental-photos", file.buffer, type.mime, type.extension);
  }

  async createPackage(user: AuthUser, input: RentalPackageInput): Promise<RentalPackageDto> {
    const p = await this.myProvider(user);
    await this.assertOwnItems(p.id, input.items.map((i) => i.itemId));
    const k = await this.prisma.rentalPackage.create({
      data: { providerId: p.id, name: input.name, description: input.description, priceCents: cents(input.pricePerDay)!, active: input.active, items: { create: input.items.map((i) => ({ itemId: i.itemId, quantity: i.quantity })) } },
      include: { items: { include: { item: { select: { name: true } } } } },
    });
    return this.packageDto(k, await this.myItemDtos(p.id));
  }

  async updatePackage(user: AuthUser, id: string, input: RentalPackageInput): Promise<RentalPackageDto> {
    const p = await this.myProvider(user);
    if (!(await this.prisma.rentalPackage.findFirst({ where: { id, providerId: p.id } }))) throw notFound("Package not found");
    await this.assertOwnItems(p.id, input.items.map((i) => i.itemId));
    const k = await this.prisma.$transaction(async (tx) => {
      await tx.rentalPackageItem.deleteMany({ where: { packageId: id } });
      return tx.rentalPackage.update({
        where: { id },
        data: { name: input.name, description: input.description, priceCents: cents(input.pricePerDay)!, active: input.active, items: { create: input.items.map((i) => ({ itemId: i.itemId, quantity: i.quantity })) } },
        include: { items: { include: { item: { select: { name: true } } } } },
      });
    });
    return this.packageDto(k, await this.myItemDtos(p.id));
  }

  async deletePackage(user: AuthUser, id: string): Promise<{ deleted: boolean; hidden: boolean }> {
    const p = await this.myProvider(user);
    const k = await this.prisma.rentalPackage.findFirst({ where: { id, providerId: p.id }, include: { _count: { select: { lines: true } } } });
    if (!k) throw notFound("Package not found");
    if (k._count.lines) {
      await this.prisma.rentalPackage.update({ where: { id }, data: { active: false } });
      return { deleted: false, hidden: true };
    }
    await this.prisma.rentalPackage.delete({ where: { id } });
    return { deleted: true, hidden: false };
  }

  private async assertOwnItems(providerId: string, ids: string[]) {
    const unique = [...new Set(ids)];
    if (unique.length !== ids.length) throw badRequest("Each item can be in a package once", { items: ["Each item can be in a package once"] });
    const count = await this.prisma.rentalItem.count({ where: { id: { in: unique }, providerId } });
    if (count !== unique.length) throw badRequest("Packages can only use your own items", { items: ["Pick items from your shop"] });
  }

  private async myItemDtos(providerId: string) {
    const items = await this.prisma.rentalItem.findMany({ where: { providerId }, include: { provider: { select: { businessName: true } } } });
    return items.map((i) => this.itemDto(i));
  }

  // ------------------------------------------------------------------ requests

  async request(user: AuthUser, input: RentalRequestInput): Promise<RentalRequestDto> {
    const p = await this.prisma.provider.findFirst({ where: { id: input.providerId, ...PUBLIC_SHOP }, select: shopProviderSelect });
    if (!p) throw notFound("This rental shop isn't open");
    if (p.ownerId === user.id) throw badRequest("You can't rent from your own shop");
    if (input.fulfillment === "PICKUP" && !p.rentalPickup) throw badRequest("This shop only delivers", { fulfillment: ["Choose delivery"] });
    if (input.fulfillment === "DELIVERY" && !p.rentalDelivery) throw badRequest("This shop is pickup only", { fulfillment: ["Choose pickup"] });

    const tz = MARKETS.find((m) => m.slug === p.rentalMarket)?.timeZone ?? "America/Chicago";
    const earliest = addDays(todayIn(tz), p.rentalLeadDays);
    if (input.startDate < earliest) throw badRequest(`This shop needs ${p.rentalLeadDays} day${p.rentalLeadDays === 1 ? "" : "s"} notice. The earliest date is ${fmtDates(earliest, earliest)}.`, { startDate: [`Earliest is ${earliest}`] });
    if (input.startDate > addDays(todayIn(tz), RENTAL_MAX_AHEAD_DAYS)) throw badRequest("That's too far ahead. Pick a date within a year.", { startDate: ["Pick a date within a year"] });

    const itemIds = [...new Set(input.lines.flatMap((l) => (l.itemId ? [l.itemId] : [])))];
    const packageIds = [...new Set(input.lines.flatMap((l) => (l.packageId ? [l.packageId] : [])))];
    const [items, packages] = await Promise.all([
      this.prisma.rentalItem.findMany({ where: { id: { in: itemIds }, providerId: p.id, active: true } }),
      this.prisma.rentalPackage.findMany({ where: { id: { in: packageIds }, providerId: p.id, active: true }, include: { items: { include: { item: { select: { name: true, active: true } } } } } }),
    ]);
    if (items.length !== itemIds.length || packages.length !== packageIds.length || packages.some((k) => k.items.some((pi) => !pi.item.active))) {
      throw badRequest("Some items are no longer available. Refresh the shop and try again.");
    }

    const days = rentalDays(input.startDate, input.endDate);
    const lines = input.lines.map((l) => {
      const item = l.itemId ? items.find((i) => i.id === l.itemId)! : null;
      const pkg = l.packageId ? packages.find((k) => k.id === l.packageId)! : null;
      const unit = item ? item.priceCents : pkg!.priceCents;
      return { itemId: item?.id ?? null, packageId: pkg?.id ?? null, name: item ? item.name : pkg!.name, quantity: l.quantity, unitPricePerDayCents: unit, lineTotalCents: unit * l.quantity * days };
    });
    await this.assertAvailable(p.id, input.startDate, input.endDate, lines);

    const subtotal = lines.reduce((s, l) => s + l.lineTotalCents, 0);
    if (p.rentalMinOrderCents && subtotal < p.rentalMinOrderCents) throw badRequest(`This shop's minimum order is ${money(p.rentalMinOrderCents)}.`);
    const deliveryFee = input.fulfillment === "DELIVERY" ? (p.rentalDeliveryFeeCents ?? 0) : 0;

    const row = await this.prisma.rentalRequest.create({
      data: {
        providerId: p.id,
        requesterId: user.id,
        startDate: day(input.startDate),
        endDate: day(input.endDate),
        fulfillment: input.fulfillment,
        address: input.fulfillment === "DELIVERY" ? input.address : null,
        eventType: input.eventType || null,
        notes: input.notes || null,
        phone: input.phone,
        subtotalCents: subtotal,
        deliveryFeeCents: deliveryFee,
        totalCents: subtotal + deliveryFee,
        lines: { create: lines },
      },
      include: requestInclude,
    });
    const what = lines.map((l) => `${l.quantity} × ${l.name}`).join(", ");
    await this.notifications.notify({
      userId: p.ownerId,
      eventType: "rental.requested",
      title: `New rental request: ${fmtDates(input.startDate, input.endDate)}`,
      body: `${maskedName(user.name)} wants to rent ${what.slice(0, 300)} for ${fmtDates(input.startDate, input.endDate)} (${input.fulfillment === "DELIVERY" ? "delivery" : "pickup"}). Estimated total ${money(subtotal + deliveryFee)}. Confirm or decline it in your dashboard.`,
      payload: { rentalRequestId: row.id },
    });
    return this.requestDto(row, "customer");
  }

  /** Throws 409 when the lines need more of any item than is free on those dates (counting confirmed requests). */
  private async assertAvailable(providerId: string, start: string, end: string, lines: { itemId: string | null; packageId: string | null; quantity: number }[], exclude?: string) {
    const need = new Map<string, number>();
    const pkgIds = lines.flatMap((l) => (l.packageId ? [l.packageId] : []));
    const pkgItems = pkgIds.length ? await this.prisma.rentalPackageItem.findMany({ where: { packageId: { in: pkgIds } } }) : [];
    for (const l of lines) {
      if (l.itemId) need.set(l.itemId, (need.get(l.itemId) ?? 0) + l.quantity);
      for (const pi of pkgItems.filter((x) => x.packageId === l.packageId)) need.set(pi.itemId, (need.get(pi.itemId) ?? 0) + pi.quantity * l.quantity);
    }
    const [reserved, owned] = await Promise.all([
      this.reserved(providerId, start, end, exclude),
      this.prisma.rentalItem.findMany({ where: { id: { in: [...need.keys()] } }, select: { id: true, name: true, quantity: true } }),
    ]);
    const short = owned.filter((i) => (need.get(i.id) ?? 0) > i.quantity - (reserved.get(i.id) ?? 0));
    if (short.length) {
      throw conflict(`Not enough available on those dates: ${short.map((i) => `${i.name} (${Math.max(0, i.quantity - (reserved.get(i.id) ?? 0))} left)`).join(", ")}.`);
    }
  }

  async mine(user: AuthUser): Promise<RentalRequestDto[]> {
    const rows = await this.prisma.rentalRequest.findMany({ where: { requesterId: user.id }, include: requestInclude, orderBy: { createdAt: "desc" }, take: 50 });
    return rows.map((r) => this.requestDto(r, "customer"));
  }

  async forSeller(user: AuthUser): Promise<RentalRequestDto[]> {
    const p = await this.myProvider(user);
    const rows = await this.prisma.rentalRequest.findMany({
      where: { providerId: p.id, endDate: { gte: new Date(Date.now() - 60 * 86_400_000) } },
      include: requestInclude,
      orderBy: [{ startDate: "asc" }],
      take: 300,
    });
    return rows.map((r) => this.requestDto(r, "seller"));
  }

  async decide(user: AuthUser, id: string, input: RentalDecisionInput): Promise<RentalRequestDto> {
    const r = await this.prisma.rentalRequest.findUnique({ where: { id }, include: requestInclude });
    if (!r) throw notFound("Request not found");
    const seller = r.provider.ownerId === user.id || isAdmin(user);
    const customer = r.requesterId === user.id;
    if (!seller && !customer) throw notFound("Request not found");
    const dates = fmtDates(isoDay(r.startDate), isoDay(r.endDate));

    if (customer && !seller) {
      if (input.status !== "CANCELLED") throw forbidden("You can only cancel your own request");
      if (!["REQUESTED", "CONFIRMED"].includes(r.status)) throw conflict("This request is already closed");
      const saved = await this.prisma.rentalRequest.update({ where: { id }, data: { status: "CANCELLED" }, include: requestInclude });
      await this.notifications.notify({ userId: r.provider.ownerId, eventType: "rental.cancelled_by_customer", title: `Rental cancelled: ${dates}`, body: `${maskedName(r.requester.name)} cancelled their rental for ${dates}. The items are free again.`, payload: { rentalRequestId: id } });
      return this.requestDto(saved, "customer");
    }

    const allowed: Record<string, string[]> = { CONFIRMED: ["REQUESTED"], DECLINED: ["REQUESTED"], COMPLETED: ["CONFIRMED"], CANCELLED: ["CONFIRMED", "REQUESTED"] };
    if (!allowed[input.status]!.includes(r.status)) throw conflict(`A ${r.status.toLowerCase()} request can't be marked ${input.status.toLowerCase()}`);
    if (input.status === "CONFIRMED") {
      await this.assertAvailable(r.providerId, isoDay(r.startDate), isoDay(r.endDate), r.lines, r.id);
    }
    const saved = await this.prisma.rentalRequest.update({ where: { id }, data: { status: input.status, sellerNote: input.note || r.sellerNote }, include: requestInclude });
    const note = input.note ? ` Note from ${r.provider.businessName}: ${input.note}` : "";
    if (input.status === "CONFIRMED") {
      await this.notifications.notify({ userId: r.requesterId, eventType: "rental.confirmed", title: `Rental confirmed: ${dates}`, body: `${r.provider.businessName} confirmed your rental for ${dates}. Estimated total ${money(r.totalCents)}; they'll contact you about payment${r.fulfillment === "DELIVERY" ? " and delivery" : " and pickup"}.${note}`, payload: { rentalRequestId: id } });
    } else if (input.status === "DECLINED" || input.status === "CANCELLED") {
      await this.notifications.notify({ userId: r.requesterId, eventType: "rental.declined", title: `Rental ${input.status === "DECLINED" ? "not available" : "cancelled"}: ${dates}`, body: `${r.provider.businessName} ${input.status === "DECLINED" ? "can't take" : "cancelled"} your rental for ${dates}.${note} Try other dates or another shop on 1StopDesi.`, payload: { rentalRequestId: id } });
    }
    return this.requestDto(saved, "seller");
  }

  private requestDto(r: RequestRow, view: "seller" | "customer"): RentalRequestDto {
    const start = isoDay(r.startDate);
    const end = isoDay(r.endDate);
    return {
      id: r.id,
      providerId: r.providerId,
      businessName: r.provider.businessName,
      status: r.status,
      startDate: start,
      endDate: end,
      days: rentalDays(start, end),
      fulfillment: r.fulfillment as RentalRequestDto["fulfillment"],
      address: r.address,
      eventType: r.eventType,
      notes: r.notes,
      phone: r.phone,
      customerName: view === "seller" ? r.requester.name : null,
      lines: r.lines.map((l) => ({ name: l.name, quantity: l.quantity, unitPricePerDayCents: l.unitPricePerDayCents, lineTotalCents: l.lineTotalCents, packageId: l.packageId, itemId: l.itemId })),
      subtotalCents: r.subtotalCents,
      deliveryFeeCents: r.deliveryFeeCents,
      totalCents: r.totalCents,
      sellerNote: r.sellerNote,
      createdAt: r.createdAt.toISOString(),
    };
  }
}
