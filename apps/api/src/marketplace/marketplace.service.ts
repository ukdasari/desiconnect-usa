import { Injectable } from "@nestjs/common";
import type { Prisma } from "@desiconnect/database";
import {
  MARKETS,
  MARKET_MAX_ACTIVE_POSTS,
  MARKET_MAX_PHOTOS,
  MARKET_POST_DAYS,
  maskedName,
  marketCategoryName,
  type MarketCategory,
  type MarketCondition,
  type MarketMessageDto,
  type MarketPostDto,
  type MarketPostInput,
  type MarketThreadDto,
} from "@desiconnect/contracts";
import { type AuthUser, isAdmin } from "../auth/auth.types";
import { badRequest, conflict, forbidden, notFound } from "../common/errors";
import { PrismaService } from "../common/prisma.service";
import { NotificationsService } from "../notifications/notifications.service";
import { sniffImage } from "../payments/partner-ads.service";
import { StorageService } from "../storage/storage.service";

const DAY = 86_400_000;
const expiry = () => new Date(Date.now() + MARKET_POST_DAYS * DAY);
const money = (c: number) => `$${(c / 100).toLocaleString("en-US", { maximumFractionDigits: 2 })}`;

const postInclude = {
  photos: { orderBy: { position: "asc" }, select: { id: true } },
  seller: { select: { name: true, createdAt: true } },
} satisfies Prisma.MarketPostInclude;
type PostRow = Prisma.MarketPostGetPayload<{ include: typeof postInclude }>;

/** A live post: ACTIVE and not past its expiry date. */
const liveWhere = (): Prisma.MarketPostWhereInput => ({ status: "ACTIVE", expiresAt: { gt: new Date() } });

@Injectable()
export class MarketplaceService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
    private readonly notifications: NotificationsService,
  ) {}

  private dto(p: PostRow, user?: AuthUser | null): MarketPostDto {
    const expired = p.status === "ACTIVE" && p.expiresAt <= new Date();
    return {
      id: p.id,
      title: p.title,
      description: p.description,
      category: p.category as MarketCategory,
      categoryName: marketCategoryName(p.category),
      condition: p.condition as MarketCondition,
      free: p.free,
      priceCents: p.free ? null : p.priceCents,
      negotiable: p.negotiable,
      market: p.market,
      area: p.area,
      pickupOnly: p.pickupOnly,
      status: expired ? "EXPIRED" : p.status,
      photoUrls: p.photos.map((ph) => `/market-photo/${ph.id}`),
      sellerName: maskedName(p.seller.name),
      sellerSince: p.seller.createdAt.toISOString(),
      mine: user?.id === p.sellerId,
      createdAt: p.createdAt.toISOString(),
      expiresAt: p.expiresAt.toISOString(),
    };
  }

  // ---------------------------------------------------------------- browsing

  async browse(q: { market?: string; category?: string; q?: string; free?: boolean; page?: number }, user?: AuthUser | null) {
    const market = MARKETS.some((m) => m.slug === q.market) ? q.market! : "dfw";
    const term = q.q?.trim().slice(0, 80);
    const where: Prisma.MarketPostWhereInput = {
      ...liveWhere(),
      market,
      ...(q.category ? { category: q.category } : {}),
      ...(q.free ? { free: true } : {}),
      ...(term ? { OR: [{ title: { contains: term, mode: "insensitive" } }, { description: { contains: term, mode: "insensitive" } }] } : {}),
      ...(user ? { NOT: { sellerId: { in: await this.blockedSellers(user.id) } } } : {}),
    };
    const page = Math.max(1, Math.min(50, q.page ?? 1));
    const pageSize = 24;
    const [rows, total] = await Promise.all([
      this.prisma.marketPost.findMany({ where, include: postInclude, orderBy: { createdAt: "desc" }, skip: (page - 1) * pageSize, take: pageSize }),
      this.prisma.marketPost.count({ where }),
    ]);
    return { posts: rows.map((r) => this.dto(r, user)), total, page, pageSize };
  }

  /** Sellers this member has reported, so their other posts stop showing up for them. */
  private async blockedSellers(userId: string): Promise<string[]> {
    const reports = await this.prisma.report.findMany({ where: { reporterId: userId, targetType: "MARKET_POST" }, select: { targetId: true }, take: 200 });
    if (!reports.length) return [];
    const posts = await this.prisma.marketPost.findMany({ where: { id: { in: reports.map((r) => r.targetId) } }, select: { sellerId: true } });
    return [...new Set(posts.map((p) => p.sellerId))];
  }

  async get(id: string, user?: AuthUser | null): Promise<MarketPostDto & { threadId: string | null; threadCount: number }> {
    const p = await this.prisma.marketPost.findUnique({ where: { id }, include: postInclude });
    const owner = !!user && (user.id === p?.sellerId || isAdmin(user));
    if (!p || (p.status === "REMOVED" && !owner) || (p.status === "ACTIVE" && p.expiresAt <= new Date() && !owner)) throw notFound("Post");
    const [thread, threadCount] = await Promise.all([
      user && user.id !== p.sellerId ? this.prisma.marketThread.findUnique({ where: { postId_buyerId: { postId: id, buyerId: user.id } }, select: { id: true } }) : null,
      user?.id === p.sellerId ? this.prisma.marketThread.count({ where: { postId: id } }) : 0,
    ]);
    return { ...this.dto(p, user), threadId: thread?.id ?? null, threadCount };
  }

  async photo(photoId: string): Promise<{ buffer: Buffer; mime: string }> {
    const ph = await this.prisma.marketPhoto.findUnique({ where: { id: photoId }, select: { key: true, post: { select: { status: true } } } });
    if (!ph || ph.post.status === "REMOVED") throw notFound("Photo");
    const buffer = await this.storage.get(ph.key);
    return { buffer, mime: sniffImage(buffer)?.mime ?? "image/jpeg" };
  }

  // ---------------------------------------------------------------- selling

  async mine(user: AuthUser): Promise<(MarketPostDto & { threadCount: number })[]> {
    const rows = await this.prisma.marketPost.findMany({
      where: { sellerId: user.id, status: { not: "REMOVED" } },
      include: { ...postInclude, _count: { select: { threads: true } } },
      orderBy: { createdAt: "desc" },
      take: 100,
    });
    return rows.map((r) => ({ ...this.dto(r, user), threadCount: r._count.threads }));
  }

  async create(user: AuthUser, input: MarketPostInput, files: Express.Multer.File[] = []): Promise<MarketPostDto> {
    this.assertMarket(input.market);
    const active = await this.prisma.marketPost.count({ where: { sellerId: user.id, ...liveWhere() } });
    if (active >= MARKET_MAX_ACTIVE_POSTS) throw conflict(`You can have up to ${MARKET_MAX_ACTIVE_POSTS} posts up at once. Mark some as sold first.`);
    const photos = await this.savePhotos(files.slice(0, MARKET_MAX_PHOTOS));
    const p = await this.prisma.marketPost.create({
      data: {
        sellerId: user.id,
        ...this.fields(input),
        expiresAt: expiry(),
        photos: { create: photos.map((key, position) => ({ key, position })) },
      },
      include: postInclude,
    });
    return this.dto(p, user);
  }

  async update(user: AuthUser, id: string, input: MarketPostInput, files: Express.Multer.File[] = [], removePhotoIds: string[] = []): Promise<MarketPostDto> {
    this.assertMarket(input.market);
    const existing = await this.own(user, id);
    const remove = existing.photos.filter((ph) => removePhotoIds.includes(ph.id));
    const keep = existing.photos.length - remove.length;
    const added = await this.savePhotos(files.slice(0, Math.max(0, MARKET_MAX_PHOTOS - keep)));
    const p = await this.prisma.marketPost.update({
      where: { id },
      data: {
        ...this.fields(input),
        photos: {
          deleteMany: { id: { in: remove.map((r) => r.id) } },
          create: added.map((key, i) => ({ key, position: keep + i + 100 })),
        },
      },
      include: postInclude,
    });
    for (const r of remove) await this.storage.remove(r.key).catch(() => undefined);
    return this.dto(p, user);
  }

  /** Mark sold, or put back up (which also renews it for another 30 days). */
  async setStatus(user: AuthUser, id: string, status: "ACTIVE" | "SOLD"): Promise<MarketPostDto> {
    await this.own(user, id);
    const p = await this.prisma.marketPost.update({
      where: { id },
      data: status === "ACTIVE" ? { status, expiresAt: expiry() } : { status },
      include: postInclude,
    });
    return this.dto(p, user);
  }

  async remove(user: AuthUser, id: string) {
    const p = await this.prisma.marketPost.findUnique({ where: { id }, include: { photos: true } });
    if (!p || (p.sellerId !== user.id && !isAdmin(user))) throw notFound("Post");
    await this.prisma.$transaction([
      this.prisma.marketPhoto.deleteMany({ where: { postId: id } }),
      this.prisma.marketPost.update({ where: { id }, data: { status: "REMOVED" } }),
    ]);
    for (const ph of p.photos) await this.storage.remove(ph.key).catch(() => undefined);
    return { removed: true };
  }

  private fields(input: MarketPostInput) {
    return {
      market: input.market,
      category: input.category,
      title: input.title,
      description: input.description,
      condition: input.condition,
      free: input.free,
      priceCents: input.free || input.price === null ? null : Math.round(input.price * 100),
      negotiable: input.free ? false : input.negotiable,
      area: input.area,
      pickupOnly: input.pickupOnly,
    };
  }

  private assertMarket(slug: string) {
    if (!MARKETS.some((m) => m.slug === slug)) throw badRequest("Pick a city", { market: ["Pick a city"] });
  }

  private async own(user: AuthUser, id: string) {
    const p = await this.prisma.marketPost.findUnique({ where: { id }, include: { photos: true } });
    if (!p || p.status === "REMOVED") throw notFound("Post");
    if (p.sellerId !== user.id) throw forbidden("Only the seller can change this post");
    return p;
  }

  private async savePhotos(files: Express.Multer.File[]): Promise<string[]> {
    const typed = files.map((f) => ({ f, type: sniffImage(f.buffer) }));
    if (typed.some((t) => !t.type)) throw badRequest("Photos must be PNG, JPG or WebP images", { photos: ["Use PNG, JPG or WebP images"] });
    const keys: string[] = [];
    for (const { f, type } of typed) keys.push(await this.storage.put("market-photos", f.buffer, type!.mime, type!.extension));
    return keys;
  }

  // ---------------------------------------------------------------- messages

  /** A buyer messages the seller about a post; opens the conversation the first time. */
  async contact(user: AuthUser, postId: string, body: string): Promise<{ threadId: string }> {
    const p = await this.prisma.marketPost.findUnique({ where: { id: postId }, select: { id: true, sellerId: true, title: true, status: true, expiresAt: true } });
    if (!p || p.status === "REMOVED") throw notFound("Post");
    if (p.sellerId === user.id) throw badRequest("This is your own post");
    let thread = await this.prisma.marketThread.findUnique({ where: { postId_buyerId: { postId, buyerId: user.id } } });
    if (!thread) {
      if (p.status !== "ACTIVE" || p.expiresAt <= new Date()) throw conflict(p.status === "SOLD" ? "This item has been sold." : "This post is no longer up.");
      const opened = await this.prisma.marketThread.count({ where: { buyerId: user.id, createdAt: { gt: new Date(Date.now() - DAY) } } });
      if (opened >= 20) throw conflict("You've contacted a lot of sellers today. Try again tomorrow.");
      thread = await this.prisma.marketThread.create({ data: { postId, buyerId: user.id } });
    }
    await this.send(user, thread.id, body);
    return { threadId: thread.id };
  }

  async reply(user: AuthUser, threadId: string, body: string): Promise<MarketMessageDto> {
    return this.send(user, threadId, body);
  }

  private async send(user: AuthUser, threadId: string, body: string): Promise<MarketMessageDto> {
    const t = await this.prisma.marketThread.findUnique({ where: { id: threadId }, include: { post: { select: { sellerId: true, title: true, status: true } } } });
    if (!t || (t.buyerId !== user.id && t.post.sellerId !== user.id)) throw notFound("Conversation");
    if (t.post.status === "REMOVED") throw conflict("This post was taken down.");
    const now = new Date();
    const isSeller = t.post.sellerId === user.id;
    const [m] = await this.prisma.$transaction([
      this.prisma.marketMessage.create({ data: { threadId, senderId: user.id, body } }),
      this.prisma.marketThread.update({ where: { id: threadId }, data: { lastAt: now, ...(isSeller ? { sellerReadAt: now } : { buyerReadAt: now }) } }),
    ]);
    const to = isSeller ? t.buyerId : t.post.sellerId;
    const snippet = body.length > 140 ? `${body.slice(0, 137)}…` : body;
    await this.notifications.notify({
      userId: to,
      eventType: "market.message",
      title: `${maskedName(user.name)} about "${t.post.title}"`,
      body: snippet,
      payload: { threadId },
    });
    return { id: m.id, body: m.body, mine: true, createdAt: m.createdAt.toISOString() };
  }

  async threads(user: AuthUser): Promise<MarketThreadDto[]> {
    const rows = await this.prisma.marketThread.findMany({
      where: { OR: [{ buyerId: user.id }, { post: { sellerId: user.id } }], messages: { some: {} } },
      include: {
        post: { select: { id: true, title: true, status: true, expiresAt: true, sellerId: true, seller: { select: { name: true } }, photos: { orderBy: { position: "asc" }, take: 1, select: { id: true } } } },
        buyer: { select: { name: true } },
        messages: { orderBy: { createdAt: "desc" }, take: 1, select: { body: true, createdAt: true, senderId: true } },
      },
      orderBy: { lastAt: "desc" },
      take: 100,
    });
    return rows.map((t) => {
      const seller = t.post.sellerId === user.id;
      const last = t.messages[0]!;
      const readAt = seller ? t.sellerReadAt : t.buyerReadAt;
      return {
        id: t.id,
        postId: t.post.id,
        postTitle: t.post.title,
        postStatus: t.post.status === "ACTIVE" && t.post.expiresAt <= new Date() ? "EXPIRED" : t.post.status,
        photoUrl: t.post.photos[0] ? `/market-photo/${t.post.photos[0].id}` : null,
        withName: maskedName(seller ? t.buyer.name : t.post.seller.name),
        role: seller ? "seller" : "buyer",
        lastMessage: last.body,
        lastAt: last.createdAt.toISOString(),
        unread: last.senderId !== user.id && (!readAt || readAt < last.createdAt),
      };
    });
  }

  async thread(user: AuthUser, threadId: string): Promise<MarketThreadDto & { messages: MarketMessageDto[] }> {
    const t = await this.prisma.marketThread.findUnique({ where: { id: threadId }, include: { post: { select: { sellerId: true } } } });
    if (!t || (t.buyerId !== user.id && t.post.sellerId !== user.id)) throw notFound("Conversation");
    const seller = t.post.sellerId === user.id;
    await this.prisma.marketThread.update({ where: { id: threadId }, data: seller ? { sellerReadAt: new Date() } : { buyerReadAt: new Date() } });
    const [summary] = (await this.threads(user)).filter((x) => x.id === threadId);
    const messages = await this.prisma.marketMessage.findMany({ where: { threadId }, orderBy: { createdAt: "asc" }, take: 500 });
    const base: MarketThreadDto = summary ?? { id: t.id, postId: t.postId, postTitle: "", postStatus: "ACTIVE", photoUrl: null, withName: "", role: seller ? "seller" : "buyer", lastMessage: "", lastAt: t.lastAt.toISOString(), unread: false };
    return { ...base, unread: false, messages: messages.map((m) => ({ id: m.id, body: m.body, mine: m.senderId === user.id, createdAt: m.createdAt.toISOString() })) };
  }

  /** For the price shown in notifications or emails. */
  static priceLabel(p: { free: boolean; priceCents: number | null }) {
    return p.free ? "Free" : p.priceCents ? money(p.priceCents) : "";
  }
}
