import { Controller, Get, Module, Param, Query } from "@nestjs/common";
import { ApiOperation, ApiQuery, ApiTags } from "@nestjs/swagger";
import { Prisma } from "@desiconnect/database";
import { MARKETS, marketBySlug, type CategoryDto, type MarketStatsDto, type SitemapDto } from "@desiconnect/contracts";
import { Public } from "../auth/decorators";
import { notFound } from "../common/errors";
import { PrismaService } from "../common/prisma.service";

@ApiTags("categories")
@Controller("categories")
export class CategoriesController {
  constructor(private readonly prisma: PrismaService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: "All active categories with subcategories and published listing counts" })
  @ApiQuery({ name: "market", required: false, description: "Count only listings in this market (e.g. dfw, nj)" })
  async list(@Query("market") marketSlug?: string): Promise<CategoryDto[]> {
    const market = marketBySlug(marketSlug);
    const [categories, countBy] = await Promise.all([
      this.prisma.category.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" } }),
      market ? this.countsNear(market.center.latitude, market.center.longitude, market.radiusMiles) : this.countsAll(),
    ]);
    const parents = categories.filter((c) => !c.parentId);
    return parents.map((p) => {
      const children = categories.filter((c) => c.parentId === p.id);
      const childDtos = children.map((c) => ({
        id: c.id, slug: c.slug, name: c.name, tagline: c.tagline, icon: c.icon, kind: c.kind, regulated: c.regulated,
        parentSlug: p.slug, listingCount: countBy.get(c.id) ?? 0,
      }));
      return {
        id: p.id, slug: p.slug, name: p.name, tagline: p.tagline, icon: p.icon, kind: p.kind, regulated: p.regulated, parentSlug: null,
        listingCount: (countBy.get(p.id) ?? 0) + childDtos.reduce((sum, c) => sum + c.listingCount, 0),
        children: childDtos,
      };
    });
  }

  private async countsAll(): Promise<Map<string, number>> {
    const counts = await this.prisma.listing.groupBy({ by: ["categoryId"], where: { status: "PUBLISHED", deletedAt: null }, _count: { _all: true } });
    return new Map(counts.map((c) => [c.categoryId, c._count._all]));
  }

  /** Published listings within a market's radius (remote jobs excluded, as they belong to no market). */
  private async countsNear(lat: number, lng: number, radiusMiles: number): Promise<Map<string, number>> {
    const rows = await this.prisma.$queryRaw<{ categoryId: string; n: bigint }[]>(Prisma.sql`
      SELECT l."categoryId", count(*)::bigint AS n
      FROM listings l JOIN locations loc ON loc.id = l."locationId"
      WHERE l.status = 'PUBLISHED' AND l."deletedAt" IS NULL
        AND ST_DWithin(loc.geog, ST_SetSRID(ST_MakePoint(${lng}, ${lat}), 4326)::geography, ${radiusMiles * 1609.344})
      GROUP BY l."categoryId"`);
    return new Map(rows.map((r) => [r.categoryId, Number(r.n)]));
  }

  @Public()
  @Get(":slug")
  @ApiOperation({ summary: "A single category (top-level or subcategory)" })
  async get(@Param("slug") slug: string): Promise<CategoryDto> {
    const all = await this.list();
    for (const c of all) {
      if (c.slug === slug) return c;
      const child = c.children.find((ch) => ch.slug === slug);
      if (child) return { ...child, children: [] };
    }
    throw notFound("Category");
  }
}

/** Everything search engines should index: published, real (non-demo) listings and providers. */
@ApiTags("sitemap")
@Controller("sitemap")
export class SitemapController {
  constructor(private readonly prisma: PrismaService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: "Published listings and providers for sitemap.xml and city landing pages" })
  async get(): Promise<SitemapDto> {
    const [listings, providers, categories] = await Promise.all([
      this.prisma.listing.findMany({
        where: { status: "PUBLISHED", deletedAt: null, isDemo: false },
        select: { slug: true, updatedAt: true, location: { select: { city: true, state: true } }, category: { select: { slug: true, parent: { select: { slug: true } } } } },
        orderBy: { updatedAt: "desc" },
        take: 20_000,
      }),
      this.prisma.provider.findMany({ where: { deletedAt: null, isDemo: false }, select: { id: true, updatedAt: true }, take: 20_000 }),
      this.prisma.category.findMany({ where: { isActive: true, parentId: null }, select: { slug: true } }),
    ]);
    return {
      listings: listings.map((l) => ({
        slug: l.slug,
        updatedAt: l.updatedAt.toISOString(),
        city: l.location.city,
        state: l.location.state,
        category: l.category.parent?.slug ?? l.category.slug,
      })),
      providers: providers.map((p) => ({ id: p.id, updatedAt: p.updatedAt.toISOString() })),
      categories: categories.map((c) => c.slug),
    };
  }
}

/** Listing counts for every city at once, for the city chooser on 1stopdesi.com. */
@ApiTags("categories")
@Controller("markets")
export class MarketsController {
  constructor(private readonly prisma: PrismaService) {}

  @Public()
  @Get("stats")
  @ApiOperation({ summary: "Published listings per market, by top-level category slug" })
  async stats(): Promise<MarketStatsDto[]> {
    const roots = await this.prisma.category.findMany({ where: { parentId: null }, select: { id: true, slug: true } });
    const children = await this.prisma.category.findMany({ where: { parentId: { not: null } }, select: { id: true, parentId: true } });
    const rootOf = new Map<string, string>(roots.map((r) => [r.id, r.slug]));
    for (const c of children) rootOf.set(c.id, rootOf.get(c.parentId!) ?? "");
    return Promise.all(
      MARKETS.map(async (m) => {
        const rows = await this.prisma.$queryRaw<{ categoryId: string; n: bigint }[]>(Prisma.sql`
          SELECT l."categoryId", count(*)::bigint AS n
          FROM listings l JOIN locations loc ON loc.id = l."locationId"
          WHERE l.status = 'PUBLISHED' AND l."deletedAt" IS NULL
            AND ST_DWithin(loc.geog, ST_SetSRID(ST_MakePoint(${m.center.longitude}, ${m.center.latitude}), 4326)::geography, ${m.radiusMiles * 1609.344})
          GROUP BY l."categoryId"`);
        const byCategory: Record<string, number> = {};
        let total = 0;
        for (const r of rows) {
          const slug = rootOf.get(r.categoryId) ?? "";
          byCategory[slug] = (byCategory[slug] ?? 0) + Number(r.n);
          total += Number(r.n);
        }
        return { market: m.slug, total, byCategory };
      }),
    );
  }
}

@Module({ controllers: [CategoriesController, SitemapController, MarketsController] })
export class CategoriesModule {}
