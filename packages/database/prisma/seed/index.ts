/* Seed script: categories, gazetteer, markets and (outside production) clearly-labeled demo data.
 *
 *   pnpm db:seed                 # categories + geo + markets + demo data
 *   SEED_DEMO=false pnpm db:seed # reference data only
 *
 * Demo data is refused when NODE_ENV=production unless SEED_DEMO=true is set explicitly.
 */
import { createHash, randomUUID } from "node:crypto";
import bcrypt from "bcryptjs";
import { PrismaClient, type Prisma } from "@prisma/client";
import { CATEGORIES } from "@desiconnect/contracts";
import { DFW_CITIES, DFW_ZIPS, MARKETS, METRO_TOWNS, NJ_CITIES, US_METROS, type GeoSeed } from "./geo";
import { DEMO_EVENTS, DEMO_JOBS, DEMO_PROPERTIES, DEMO_SERVICES } from "./demo";
import { RESTAURANTS, type RestaurantSeed } from "./restaurants";
import { DIRECTORY, type DirectorySeed } from "./directory";
import { NJ_DIRECTORY } from "./nj-directory";
import { METRO_DIRECTORY } from "./metro-directory";
import { TEXAS_SERVICES } from "./texas-services";
import { DFW_SERVICES } from "./dfw-services";
import { DFW_MORE } from "./dfw-more";
import { COMMUNITY_EVENTS, type CommunityEventSeed } from "./community-events";

const prisma = new PrismaClient();

const DEMO_PASSWORD = process.env.SEED_DEMO_PASSWORD ?? "DemoPass123!";
const DEMO_ACCOUNTS = {
  admin: { email: "admin@1stopdesi.example", name: "Demo Admin" },
  provider: { email: "provider@1stopdesi.example", name: "Demo Provider" },
  user: { email: "user@1stopdesi.example", name: "Demo User" },
} as const;

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/\(demo\)/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

export function listingSlug(title: string, id: string): string {
  return `${slugify(title)}-${id.slice(0, 6)}`;
}

/** Deterministic small offset so demo pins in the same city don't overlap exactly. */
function jitter(seed: string, scale = 0.03): number {
  let h = 0;
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) | 0;
  return ((Math.abs(h) % 1000) / 1000 - 0.5) * scale;
}

const allPlaces: GeoSeed[] = [...DFW_CITIES, ...NJ_CITIES, ...US_METROS, ...METRO_TOWNS];
function cityCoords(city: string, state?: string): { state: string; lat: number; lng: number } {
  const place = allPlaces.find(([c, st]) => c === city && (!state || st === state));
  if (!place) throw new Error(`Seed city missing from gazetteer: ${city}`);
  return { state: place[1], lat: place[2], lng: place[3] };
}

async function seedCategories() {
  let order = 0;
  for (const def of CATEGORIES) {
    const parent = await prisma.category.upsert({
      where: { slug: def.slug },
      update: { name: def.name, tagline: def.tagline, icon: def.icon, kind: def.kind, regulated: def.regulated, sortOrder: order, parentId: null },
      create: { slug: def.slug, name: def.name, tagline: def.tagline, icon: def.icon, kind: def.kind, regulated: def.regulated, sortOrder: order },
    });
    order += 1;
    let subOrder = 0;
    for (const sub of def.subcategories) {
      await prisma.category.upsert({
        where: { slug: sub.slug },
        update: { name: sub.name, icon: def.icon, kind: def.kind, regulated: def.regulated, parentId: parent.id, sortOrder: subOrder },
        create: { slug: sub.slug, name: sub.name, icon: def.icon, kind: def.kind, regulated: def.regulated, parentId: parent.id, sortOrder: subOrder },
      });
      subOrder += 1;
    }
  }
  console.log(`✓ ${CATEGORIES.length} primary categories and their subcategories`);
}

async function seedGeo() {
  await prisma.geoPlace.deleteMany();
  const rows = [...DFW_CITIES, ...NJ_CITIES, ...DFW_ZIPS, ...US_METROS, ...METRO_TOWNS].map(([city, state, latitude, longitude, zipCode]) => ({
    city, state, latitude, longitude, zipCode: zipCode ?? null,
  }));
  await prisma.geoPlace.createMany({ data: rows });
  for (const m of MARKETS) {
    await prisma.market.upsert({
      where: { slug: m.slug },
      update: { name: m.name, state: m.state, latitude: m.latitude, longitude: m.longitude, radiusMiles: m.radiusMiles },
      create: { ...m, launchedAt: m.isActive ? new Date() : null },
    });
  }
  console.log(`✓ ${rows.length} gazetteer places, ${MARKETS.length} markets (${MARKETS.filter((m) => m.isActive).map((m) => m.slug).join(", ")} active)`);
}

async function clearDemoData() {
  // Includes listings the demo accounts created while someone tried the app (they aren't flagged isDemo).
  const demoListings = await prisma.listing.findMany({ where: { OR: [{ isDemo: true }, { owner: { isDemo: true } }] }, select: { id: true } });
  const ids = demoListings.map((l) => l.id);
  await prisma.$transaction([
    prisma.inquiry.deleteMany({ where: { listingId: { in: ids } } }),
    prisma.appointment.deleteMany({ where: { listingId: { in: ids } } }),
    prisma.report.deleteMany({ where: { targetId: { in: ids } } }),
    prisma.jobApplication.deleteMany({ where: { job: { listingId: { in: ids } } } }),
    // Claims on these listings, and any claim a demo account made (e.g. on a directory restaurant).
    prisma.listingClaim.deleteMany({ where: { OR: [{ listingId: { in: ids } }, { claimant: { isDemo: true } }, { provider: { isDemo: true } }] } }),
    prisma.listing.deleteMany({ where: { id: { in: ids } } }),
    prisma.provider.deleteMany({ where: { isDemo: true } }),
    prisma.attachment.deleteMany({ where: { owner: { isDemo: true } } }),
    prisma.user.deleteMany({ where: { isDemo: true } }),
  ]);
}

async function createDemoUser(email: string, name: string, roles: Prisma.UserRoleCreateWithoutUserInput[], withPassword: boolean) {
  const id = randomUUID();
  return prisma.user.create({
    data: {
      id,
      authSubject: `local:${id}`,
      email,
      name,
      isDemo: true,
      city: "Frisco",
      state: "TX",
      roles: { create: roles },
      localCredential: withPassword ? { create: { passwordHash: await bcrypt.hash(DEMO_PASSWORD, 10) } } : undefined,
      consents: { create: [{ type: "TERMS", granted: true }, { type: "PRIVACY", granted: true }] },
    },
  });
}

async function createLocation(city: string, seed: string, addressLine?: string, showExact = false, state?: string) {
  const c = cityCoords(city, state);
  return prisma.location.create({
    data: {
      city, state: c.state, addressLine: addressLine ?? null,
      latitude: c.lat + jitter(seed), longitude: c.lng + jitter(`${seed}-lng`),
      showExact,
    },
  });
}

async function seedDemo() {
  await clearDemoData();
  const categories = await prisma.category.findMany();
  const bySlug = new Map(categories.map((c) => [c.slug, c]));
  const cat = (slug: string) => {
    const c = bySlug.get(slug);
    if (!c) throw new Error(`Unknown category ${slug}`);
    return c;
  };

  const admin = await createDemoUser(DEMO_ACCOUNTS.admin.email, DEMO_ACCOUNTS.admin.name, [{ role: "ADMIN" }, { role: "CONSUMER" }], true);
  const providerUser = await createDemoUser(
    DEMO_ACCOUNTS.provider.email, DEMO_ACCOUNTS.provider.name,
    [{ role: "CONSUMER" }, { role: "PROVIDER" }, { role: "ORGANIZER" }, { role: "EMPLOYER" }, { role: "ADVERTISER" }], true,
  );
  const consumer = await createDemoUser(DEMO_ACCOUNTS.user.email, DEMO_ACCOUNTS.user.name, [{ role: "CONSUMER" }], true);

  const now = Date.now();
  const createdListings: { id: string; title: string; category: string }[] = [];

  // ---- service providers + listings
  for (const [index, s] of DEMO_SERVICES.entries()) {
    const owner =
      s.category === "home-services" && s.sub === "hvac"
        ? providerUser
        : await createDemoUser(`demo-provider-${index + 1}@1stopdesi.example`, `${s.businessName} owner`, [{ role: "CONSUMER" }, { role: "PROVIDER" }], false);
    const location = await createLocation(s.city, s.businessName);
    const parent = cat(s.category);
    const listingCategory = s.sub ? cat(s.sub) : parent;
    const provider = await prisma.provider.create({
      data: {
        ownerId: owner.id,
        businessName: s.businessName,
        description: s.description,
        email: `contact+${index + 1}@1stopdesi.example`,
        phone: `(214) 555-01${String(index).padStart(2, "0")}`,
        languages: s.languages,
        verification: s.verification,
        verifiedAt: s.verification === "VERIFIED" ? new Date() : null,
        isDemo: true,
        categories: { create: [{ categoryId: parent.id }] },
        locations: { create: [{ locationId: location.id, serviceRadiusMiles: 25, isPrimary: true }] },
        credentials: s.credential
          ? {
              create: [{
                type: s.credential,
                jurisdiction: "TX",
                licenseNumber: `DEMO-${String(10000 + index * 37)}`,
                issuingAuthority: "Demonstration data — not a real license",
                reviewStatus: s.verification === "VERIFIED" ? "VERIFIED" : "PENDING",
                reviewedAt: s.verification === "VERIFIED" ? new Date() : null,
                reviewedById: s.verification === "VERIFIED" ? admin.id : null,
              }],
            }
          : undefined,
      },
    });
    const id = randomUUID();
    await prisma.listing.create({
      data: {
        id,
        slug: listingSlug(s.title, id),
        ownerId: owner.id,
        providerId: provider.id,
        categoryId: listingCategory.id,
        kind: parent.kind,
        title: s.title,
        description: s.description,
        locationId: location.id,
        languages: s.languages,
        contactEmail: provider.email,
        contactPhone: provider.phone,
        priceText: s.priceText ?? null,
        tags: s.tags ?? [],
        status: s.pending ? "PENDING_REVIEW" : "PUBLISHED",
        isDemo: true,
        source: "seed:demo",
        submittedAt: new Date(now - (index + 1) * 3600_000),
        publishedAt: s.pending ? null : new Date(now - (index + 1) * 3600_000),
      },
    });
    createdListings.push({ id, title: s.title, category: s.category });
  }

  // ---- events (organized by the demo provider account)
  for (const e of DEMO_EVENTS) {
    const location = await createLocation(e.city, e.title, e.venue);
    const start = new Date(now + e.inDays * 86_400_000);
    start.setUTCHours(e.hour + 6, 0, 0, 0); // Central time ≈ UTC-6 in winter; demo precision is fine.
    const id = randomUUID();
    await prisma.listing.create({
      data: {
        id, slug: listingSlug(e.title, id), ownerId: providerUser.id, categoryId: cat(e.sub).id, kind: "EVENT",
        title: e.title, description: e.description, locationId: location.id, languages: e.languages,
        contactEmail: DEMO_ACCOUNTS.provider.email, priceText: e.isFree ? "Free" : (e.priceText ?? null),
        status: "PUBLISHED", isDemo: true, source: "seed:demo", submittedAt: new Date(), publishedAt: new Date(),
        event: {
          create: {
            startAt: start, endAt: new Date(start.getTime() + e.durationHours * 3600_000),
            venue: e.venue, capacity: e.capacity ?? null, isFree: e.isFree,
          },
        },
      },
    });
    createdListings.push({ id, title: e.title, category: "events" });
  }

  // ---- jobs
  for (const j of DEMO_JOBS) {
    const location = await createLocation(j.city, j.title);
    const id = randomUUID();
    const salary =
      j.salaryMin && j.salaryMax
        ? `$${j.salaryMin.toLocaleString("en-US")}–$${j.salaryMax.toLocaleString("en-US")} / ${j.salaryPeriod?.toLowerCase()}`
        : null;
    await prisma.listing.create({
      data: {
        id, slug: listingSlug(j.title, id), ownerId: providerUser.id, categoryId: cat(j.sub).id, kind: "JOB",
        title: j.title, description: j.description, locationId: location.id, languages: ["English"],
        contactEmail: DEMO_ACCOUNTS.provider.email, priceText: salary, priceValue: j.salaryMax ?? null, tags: j.skills,
        status: "PUBLISHED", isDemo: true, source: "seed:demo", submittedAt: new Date(), publishedAt: new Date(),
        job: {
          create: {
            company: j.company, employmentType: j.employmentType, workArrangement: j.workArrangement,
            salaryMin: j.salaryMin ?? null, salaryMax: j.salaryMax ?? null, salaryPeriod: j.salaryPeriod ?? null, skills: j.skills,
          },
        },
      },
    });
    createdListings.push({ id, title: j.title, category: "jobs" });
  }

  // ---- properties
  for (const p of DEMO_PROPERTIES) {
    const location = await createLocation(p.city, p.title);
    const id = randomUUID();
    const priceText = p.transactionType === "SALE" ? `$${p.price.toLocaleString("en-US")}` : `$${p.price.toLocaleString("en-US")} / month`;
    await prisma.listing.create({
      data: {
        id, slug: listingSlug(p.title, id), ownerId: providerUser.id, categoryId: cat(p.sub).id, kind: "PROPERTY",
        title: p.title, description: p.description, locationId: location.id, languages: ["English"],
        contactEmail: DEMO_ACCOUNTS.provider.email, priceText, priceValue: p.price,
        status: "PUBLISHED", isDemo: true, source: "seed:demo", submittedAt: new Date(), publishedAt: new Date(),
        property: {
          create: {
            transactionType: p.transactionType, propertyType: p.propertyType, price: p.price, beds: p.beds, baths: p.baths,
            sqft: p.sqft ?? null, availableFrom: p.availableInDays ? new Date(now + p.availableInDays * 86_400_000) : null,
          },
        },
      },
    });
    createdListings.push({ id, title: p.title, category: "real-estate" });
  }

  // ---- sample activity so dashboards are not empty
  const hvac = createdListings.find((l) => l.title.startsWith("AC repair"));
  const diwali = createdListings.find((l) => l.title.startsWith("Diwali"));
  const caterer = createdListings.find((l) => l.title.startsWith("Indian catering"));
  if (hvac) {
    await prisma.inquiry.create({
      data: {
        listingId: hvac.id, requesterId: consumer.id, preferredContact: "PHONE", phone: "(214) 555-0199",
        message: "Demo inquiry: our upstairs AC is blowing warm air. Could someone come out this week?",
      },
    });
    await prisma.consentRecord.create({ data: { userId: consumer.id, type: "CONTACT_SHARING", granted: true, context: "demo-inquiry" } });
  }
  if (diwali) await prisma.eventRegistration.create({ data: { eventId: diwali.id, userId: consumer.id, guests: 3 } });
  if (caterer) {
    await prisma.favorite.create({ data: { userId: consumer.id, listingId: caterer.id } });
    await prisma.report.create({
      data: {
        reporterId: consumer.id, targetType: "LISTING", targetId: caterer.id, reason: "MISLEADING",
        details: "Demo report: pricing on the listing does not match the quote I received.",
      },
    });
  }

  const total = await prisma.listing.count({ where: { isDemo: true } });
  console.log(`✓ ${total} demo listings (all flagged isDemo and labeled "(Demo)")`);
  console.log(`  Demo sign-ins (password: ${DEMO_PASSWORD}):`);
  for (const a of Object.values(DEMO_ACCOUNTS)) console.log(`   - ${a.email}`);
}

/** Real DFW Indian and Pakistani restaurants from public listings (see restaurants.ts). Not demo data. */
export const RESTAURANT_SOURCE = "import:dfw-restaurants";
const DIRECTORY_EMAIL = "directory@desiconnect.example";

export function restaurantDescription(r: RestaurantSeed): string {
  const kind = r.cuisine === "Indian & Pakistani" ? "Indian and Pakistani" : r.cuisine;
  const styles = (r.styles ?? []).filter((s) => !["Indian", "Pakistani"].includes(s));
  return [
    `${r.name} serves ${kind} food in ${r.city}, Texas.${styles.length ? ` Known for: ${styles.join(", ").toLowerCase()}.` : ""}`,
    "1StopDesi listed this restaurant from public information. The restaurant hasn't claimed or confirmed this listing yet, so check the address and hours before you go.",
    "Own this restaurant? Contact 1StopDesi to claim the listing and keep it up to date.",
  ].join("\n\n");
}

/** Stable id per restaurant (name + city), so re-seeding updates listings in place instead of replacing them. */
function restaurantId(r: RestaurantSeed): string {
  const h = createHash("sha1").update(`dfw-restaurant:${r.name.toLowerCase()}|${r.city.toLowerCase()}`).digest("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-5${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

async function seedRestaurants() {
  const restaurants = await prisma.category.findUnique({ where: { slug: "restaurants" } });
  if (!restaurants) throw new Error("Category 'restaurants' is missing; run seedCategories first");
  const owner =
    (await prisma.user.findUnique({ where: { email: DIRECTORY_EMAIL } })) ??
    (await prisma.user.create({
      data: { id: randomUUID(), authSubject: `system:directory`, email: DIRECTORY_EMAIL, name: "1StopDesi directory", isDemo: false, roles: { create: [{ role: "CONSUMER" }] } },
    }));

  const wanted = new Set(RESTAURANTS.map(restaurantId));
  // Earlier imports used random ids: remove those (and any claims on them) once, if still unclaimed.
  const stale = await prisma.listing.findMany({
    where: { source: { startsWith: RESTAURANT_SOURCE }, ownerId: owner.id, id: { notIn: [...wanted] } },
    select: { id: true, locationId: true, _count: { select: { claims: { where: { status: "PENDING" } } } } },
  });
  const removable = stale.filter((l) => l._count.claims === 0);
  if (removable.length) {
    const ids = removable.map((l) => l.id);
    await prisma.$transaction([
      prisma.listingClaim.deleteMany({ where: { listingId: { in: ids } } }),
      prisma.favorite.deleteMany({ where: { listingId: { in: ids } } }),
      prisma.report.deleteMany({ where: { targetId: { in: ids } } }),
      prisma.review.deleteMany({ where: { listingId: { in: ids } } }),
      prisma.listing.deleteMany({ where: { id: { in: ids } } }),
      prisma.location.deleteMany({ where: { id: { in: removable.map((l) => l.locationId) } } }),
    ]);
  }

  let created = 0, updated = 0, claimed = 0;
  const now = Date.now();
  for (const [i, r] of RESTAURANTS.entries()) {
    const id = restaurantId(r);
    const existing = await prisma.listing.findUnique({ where: { id }, select: { ownerId: true, locationId: true } });
    const data = {
      title: r.name,
      description: restaurantDescription(r),
      contactPhone: r.phone ?? null,
      tags: [...new Set([...(r.cuisine === "Indian & Pakistani" ? ["Indian", "Pakistani"] : [r.cuisine]), ...(r.styles ?? [])])],
      source: `${RESTAURANT_SOURCE}:${r.source}`.slice(0, 500),
    };
    if (existing && existing.ownerId !== owner.id) {
      claimed++; // the restaurant claimed its listing; it's theirs to edit now
      continue;
    }
    if (existing) {
      const c = cityCoords(r.city);
      await prisma.location.update({ where: { id: existing.locationId }, data: { city: r.city, state: c.state, addressLine: r.address ?? null, showExact: !!r.address } });
      await prisma.listing.update({ where: { id }, data });
      updated++;
      continue;
    }
    // A restaurant's street address is public business information, so it's shown when a source gave one.
    const location = await createLocation(r.city, r.name, r.address, !!r.address);
    await prisma.listing.create({
      data: {
        id,
        slug: listingSlug(r.name, id),
        ownerId: owner.id,
        categoryId: restaurants.id,
        kind: "SERVICE",
        locationId: location.id,
        languages: [],
        priceText: null,
        status: "PUBLISHED",
        isDemo: false,
        submittedAt: new Date(now - i * 60_000),
        publishedAt: new Date(now - i * 60_000),
        ...data,
      },
    });
    created++;
  }
  console.log(`✓ ${RESTAURANTS.length} DFW Indian and Pakistani restaurants (${created} new, ${updated} updated, ${claimed} claimed by their owners)`);
}

/** Real DFW temples, Indian grocery stores and community organizations from public listings (see directory.ts). */
export const DIRECTORY_SOURCE = "import:dfw-directory";

const DIRECTORY_KIND: Record<DirectorySeed["category"], string> = {
  temples: "temple", grocery: "store", organizations: "organization", restaurants: "restaurant", "drivers-license": "service",
  clothing: "store", jewelry: "store", "sweets-bakery": "shop", catering: "business", "music-dance": "school", languages: "school",
  priests: "service", decor: "business", venues: "venue", "travel-agents": "business",
  "cricket-academies": "academy", "bal-vihar": "program", abacus: "learning center", "chess-stem": "academy", mehndi: "artist",
  "photo-video": "studio", "djs-music": "business", "bridal-makeup": "artist", "event-planners": "business",
  "puja-items": "store", "hall-rentals": "venue", "senior-centers": "community", "adult-day-care": "center",
};
/** Categories whose listing note says "check details and hours before you go". The rest are services you contact. */
const VISIT_CATEGORIES = new Set<DirectorySeed["category"]>(["temples", "grocery", "restaurants", "clothing", "jewelry", "sweets-bakery"]);
const STATE_NAMES: Record<string, string> = { TX: "Texas", NJ: "New Jersey", NY: "New York", CA: "California", IL: "Illinois", VA: "Virginia", MD: "Maryland", DC: "Washington, DC", GA: "Georgia", WA: "Washington", MA: "Massachusetts", PA: "Pennsylvania", MI: "Michigan", AZ: "Arizona", NC: "North Carolina", MN: "Minnesota", OH: "Ohio", FL: "Florida", CO: "Colorado" };

export function directoryDescription(d: DirectorySeed): string {
  const kind = DIRECTORY_KIND[d.category];
  return [
    d.category === "drivers-license"
      ? `${d.about} ${d.name} works online for people anywhere in ${STATE_NAMES[d.state ?? "TX"] ?? d.state}.`
      : `${d.about} ${d.name} is in ${d.city}, ${STATE_NAMES[d.state ?? "TX"] ?? d.state}.`,
    d.category === "organizations" || d.category === "drivers-license" || VISIT_CATEGORIES.has(d.category)
      ? `1StopDesi listed this ${kind} from public information. It hasn't claimed or confirmed this listing yet, so check details${d.category === "organizations" ? " and upcoming events" : d.category === "drivers-license" ? " and prices on its website" : " and hours"} before you ${d.category === "drivers-license" ? "sign up" : "go"}.`
      : `1StopDesi listed this ${kind} from public information. It hasn't claimed or confirmed this listing yet, so confirm details and prices directly before you book.`,
    `Run this ${kind}? Contact 1StopDesi to claim the listing and keep it up to date.`,
  ].join("\n\n");
}

function directoryId(d: DirectorySeed): string {
  const h = createHash("sha1").update(`dfw-directory:${d.category}|${d.name.toLowerCase()}|${d.city.toLowerCase()}|${(d.address ?? "").toLowerCase()}${d.state && d.state !== "TX" ? `|${d.state}` : ""}`).digest("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-5${h.slice(13, 16)}-b${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

const ALL_DIRECTORY: DirectorySeed[] = [...DIRECTORY, ...DFW_SERVICES, ...DFW_MORE, ...NJ_DIRECTORY, ...METRO_DIRECTORY, ...TEXAS_SERVICES];

async function seedDirectory() {
  const owner = await prisma.user.findUnique({ where: { email: DIRECTORY_EMAIL } });
  if (!owner) throw new Error("Directory user is missing; seedRestaurants runs first");
  const categories = new Map((await prisma.category.findMany({ where: { slug: { in: [...new Set(ALL_DIRECTORY.map((d) => d.category))] } } })).map((c) => [c.slug, c.id]));
  let created = 0, updated = 0, claimed = 0;
  const now = Date.now();
  for (const [i, d] of ALL_DIRECTORY.entries()) {
    const categoryId = categories.get(d.category);
    if (!categoryId) throw new Error(`Category '${d.category}' is missing; run seedCategories first`);
    const id = directoryId(d);
    const existing = await prisma.listing.findUnique({ where: { id }, select: { ownerId: true, locationId: true } });
    const data = {
      title: d.name,
      description: directoryDescription(d),
      contactPhone: d.phone ?? null,
      website: d.website ?? null,
      tags: [...new Set(d.tags ?? [])],
      source: `${DIRECTORY_SOURCE}:${d.source}`.slice(0, 500),
    };
    if (existing && existing.ownerId !== owner.id) {
      claimed++;
      continue;
    }
    if (existing) {
      const c = cityCoords(d.city, d.state);
      await prisma.location.update({ where: { id: existing.locationId }, data: { city: d.city, state: c.state, addressLine: d.address ?? null, showExact: !!d.address } });
      await prisma.listing.update({ where: { id }, data: { ...data, categoryId } });
      updated++;
      continue;
    }
    const location = await createLocation(d.city, d.name, d.address, !!d.address, d.state);
    await prisma.listing.create({
      data: {
        id,
        slug: listingSlug(d.name, id),
        ownerId: owner.id,
        categoryId,
        kind: "SERVICE",
        locationId: location.id,
        languages: [],
        priceText: null,
        status: "PUBLISHED",
        isDemo: false,
        submittedAt: new Date(now - i * 60_000),
        publishedAt: new Date(now - i * 60_000),
        ...data,
      },
    });
    created++;
  }
  console.log(`✓ ${ALL_DIRECTORY.length} directory listings: DFW ${DIRECTORY.length + DFW_SERVICES.length + DFW_MORE.length}, NJ ${NJ_DIRECTORY.length}, other cities ${METRO_DIRECTORY.length}, Texas-wide services ${TEXAS_SERVICES.length} (${created} new, ${updated} updated, ${claimed} claimed)`);
}

function eventId(e: CommunityEventSeed): string {
  const h = createHash("sha1").update(`community-event:${e.title.toLowerCase()}|${e.startAt}|${e.city.toLowerCase()}`).digest("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-5${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

/** Real upcoming community events (owned by the directory account until the organizer claims them). */
async function seedCommunityEvents() {
  const owner = await prisma.user.findUnique({ where: { email: DIRECTORY_EMAIL } });
  if (!owner) throw new Error("Directory user is missing; seedRestaurants runs first");
  let created = 0, updated = 0, skipped = 0;
  for (const e of COMMUNITY_EVENTS) {
    const category = await prisma.category.findUnique({ where: { slug: e.sub } });
    if (!category) throw new Error(`Category '${e.sub}' is missing`);
    const id = eventId(e);
    const description = [
      e.about,
      `Organized by ${e.organizer}. 1StopDesi listed this event from public information and is not the organizer, so check the date, time and tickets with the organizer before you go.`,
    ].join("\n\n");
    const listingData = {
      title: e.title, description, languages: e.languages, priceText: e.isFree ? "Free" : (e.priceText ?? null),
      website: e.source, source: `seed:community-events:${e.source}`.slice(0, 500), categoryId: category.id,
    };
    const eventData = {
      startAt: new Date(e.startAt), endAt: e.endAt ? new Date(e.endAt) : null, venue: e.venue, isFree: e.isFree, ticketUrl: e.isFree ? null : e.source,
    };
    const existing = await prisma.listing.findUnique({ where: { id }, select: { ownerId: true } });
    if (existing && existing.ownerId !== owner.id) { skipped++; continue; }
    if (existing) {
      await prisma.listing.update({ where: { id }, data: { ...listingData, event: { update: eventData } } });
      updated++;
      continue;
    }
    let location;
    try {
      location = await createLocation(e.city, e.title, e.address, !!e.address, e.state);
    } catch {
      console.warn(`  skipped "${e.title}": ${e.city}, ${e.state} is not in the gazetteer`);
      skipped++;
      continue;
    }
    await prisma.listing.create({
      data: {
        id, slug: listingSlug(e.title, id), ownerId: owner.id, kind: "EVENT", locationId: location.id, status: "PUBLISHED",
        isDemo: false, submittedAt: new Date(), publishedAt: new Date(), ...listingData, event: { create: eventData },
      },
    });
    created++;
  }
  console.log(`✓ ${COMMUNITY_EVENTS.length} community events (${created} new, ${updated} updated, ${skipped} claimed or skipped)`);
}

async function main() {
  await seedCategories();
  await seedGeo();
  if (process.env.SEED_RESTAURANTS !== "false") {
    await seedRestaurants();
    await seedDirectory();
    await seedCommunityEvents();
  }
  const demoFlag = process.env.SEED_DEMO;
  const isProd = process.env.NODE_ENV === "production";
  if (demoFlag === "false" || (isProd && demoFlag !== "true")) {
    console.log("• Demo data skipped");
    return;
  }
  await seedDemo();
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
