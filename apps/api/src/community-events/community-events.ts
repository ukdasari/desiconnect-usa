import { createHash, timingSafeEqual } from "node:crypto";
import { Body, Controller, Headers, HttpCode, Inject, Injectable, Logger, Module, Post } from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import { communityEventSchema, type CommunityEvent } from "@desiconnect/contracts";
import { Public } from "../auth/decorators";
import { badRequest, forbidden } from "../common/errors";
import { PrismaService } from "../common/prisma.service";
import { listingSlug } from "../common/slug";
import { APP_CONFIG, type AppConfig } from "../config/config.module";
import { GeoService } from "../search/geo.service";

/** The account that owns listings found in public sources until their owners claim them (created by the seed). */
export const DIRECTORY_EMAIL = "directory@desiconnect.example";

/** Same id formula as the database seed, so the seed and the sync update the same rows. */
export function communityEventId(e: Pick<CommunityEvent, "title" | "startAt" | "city">): string {
  const h = createHash("sha1").update(`community-event:${e.title.toLowerCase()}|${e.startAt}|${e.city.toLowerCase()}`).digest("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-5${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

export interface SyncResult {
  total: number;
  created: number;
  updated: number;
  skipped: number;
  invalid: number;
}

@Injectable()
export class CommunityEventsService {
  private readonly logger = new Logger(CommunityEventsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly geo: GeoService,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  /** Downloads the events file (from GitHub by default) and applies it. */
  async syncFromSource(): Promise<SyncResult> {
    const url = this.config.COMMUNITY_EVENTS_URL;
    const res = await fetch(url, { signal: AbortSignal.timeout(15_000), headers: { accept: "application/json" } });
    if (!res.ok) throw badRequest(`Could not download the events file (${res.status})`);
    const text = await res.text();
    if (text.length > 1_000_000) throw badRequest("The events file is too large");
    let data: unknown;
    try {
      data = JSON.parse(text);
    } catch {
      throw badRequest("The events file is not valid JSON");
    }
    if (!Array.isArray(data)) throw badRequest("The events file must be a list");
    return this.apply(data.slice(0, 300));
  }

  /** Creates or updates each valid event. Invalid entries, unknown places and claimed listings are skipped. */
  async apply(rows: unknown[]): Promise<SyncResult> {
    const owner = await this.prisma.user.findUnique({ where: { email: DIRECTORY_EMAIL } });
    if (!owner) throw badRequest("The directory account is missing; run the database seed first");
    const result: SyncResult = { total: rows.length, created: 0, updated: 0, skipped: 0, invalid: 0 };
    const categories = new Map((await this.prisma.category.findMany({ where: { parent: { slug: "events" } } })).map((c) => [c.slug, c.id]));

    for (const row of rows) {
      const parsed = communityEventSchema.safeParse(row);
      if (!parsed.success) {
        result.invalid++;
        continue;
      }
      const e = parsed.data;
      const categoryId = categories.get(e.sub);
      if (!categoryId) {
        result.invalid++;
        continue;
      }
      const id = communityEventId(e);
      const description = [
        e.about,
        `Organized by ${e.organizer}. 1StopDesi listed this event from public information and is not the organizer, so check the date, time and tickets with the organizer before you go.`,
      ].join("\n\n");
      const listingData = {
        title: e.title, description, languages: e.languages, priceText: e.isFree ? "Free" : (e.priceText ?? null),
        website: e.source, source: `seed:community-events:${e.source}`.slice(0, 500), categoryId,
      };
      const eventData = {
        startAt: new Date(e.startAt), endAt: e.endAt ? new Date(e.endAt) : null, venue: e.venue, isFree: e.isFree, ticketUrl: e.isFree ? null : e.source,
      };
      const existing = await this.prisma.listing.findUnique({ where: { id }, select: { ownerId: true } });
      if (existing && existing.ownerId !== owner.id) {
        result.skipped++; // claimed by the organizer: theirs to edit now
        continue;
      }
      if (existing) {
        await this.prisma.listing.update({ where: { id }, data: { ...listingData, event: { update: eventData } } });
        result.updated++;
        continue;
      }
      const coords = await this.geo.resolve({ city: e.city, state: e.state });
      if (!coords) {
        result.skipped++; // a place we can't map wouldn't show up in "near you" anyway
        continue;
      }
      await this.prisma.$transaction(async (tx) => {
        const location = await tx.location.create({
          data: { city: e.city, state: e.state, addressLine: e.address ?? null, showExact: !!e.address, latitude: coords.latitude, longitude: coords.longitude },
        });
        await tx.listing.create({
          data: {
            id, slug: listingSlug(e.title, id), ownerId: owner.id, locationId: location.id, kind: "EVENT", status: "PUBLISHED", isDemo: false,
            submittedAt: new Date(), publishedAt: new Date(), ...listingData, event: { create: eventData },
          },
        });
      });
      result.created++;
    }
    this.logger.log(`Community events: ${JSON.stringify(result)}`);
    return result;
  }
}

@ApiTags("internal")
@Controller("internal")
export class CommunityEventsController {
  constructor(
    private readonly events: CommunityEventsService,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  /** Called every 12 hours by Cloud Scheduler with the x-internal-key header. */
  @Public()
  @Post("community-events/sync")
  @HttpCode(200)
  @ApiOperation({ summary: "Pull the community events file and update event listings (scheduler only; needs x-internal-key)" })
  sync(@Headers("x-internal-key") key?: string, @Body() _body?: unknown) {
    const expected = this.config.INTERNAL_API_KEY;
    if (!expected || !key || key.length !== expected.length || !timingSafeEqual(Buffer.from(key), Buffer.from(expected))) throw forbidden();
    return this.events.syncFromSource();
  }
}

@Module({ controllers: [CommunityEventsController], providers: [CommunityEventsService], exports: [CommunityEventsService] })
export class CommunityEventsModule {}
