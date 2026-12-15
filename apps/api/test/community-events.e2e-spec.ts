import { communityEventId } from "../src/community-events/community-events";
import { createTestApp, type TestContext } from "./helpers";

const V = "/api/v1";
const KEY = "test-internal-key-0123456789abcdef";
let ctx: TestContext;

beforeAll(async () => {
  ctx = await createTestApp();
});
afterAll(async () => ctx.app.close());
afterEach(() => jest.restoreAllMocks());

const future = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);
const diwali = {
  title: `Test Diwali Mela ${Date.now().toString(36)}`,
  organizer: "Test Association",
  sub: "festivals",
  city: "Frisco",
  state: "TX",
  venue: "Frisco Commons Park",
  startAt: `${future(20)}T17:00:00-06:00`,
  endAt: `${future(20)}T22:00:00-06:00`,
  isFree: true,
  languages: ["Hindi", "English"],
  about: "Lights, food stalls and a cultural program for families.",
  source: "https://example.org/diwali-mela",
};

function mockFile(rows: unknown) {
  return jest.spyOn(global, "fetch").mockResolvedValue(new Response(JSON.stringify(rows), { status: 200 }));
}

describe("community events sync", () => {
  it("needs the internal key", async () => {
    await ctx.http.post(`${V}/internal/community-events/sync`).expect(403);
    await ctx.http.post(`${V}/internal/community-events/sync`).set("x-internal-key", "wrong-key-wrong-key-wrong-key-wrong").expect(403);
  });

  it("creates new events, updates them on the next run and skips bad rows", async () => {
    const bad = { ...diwali, title: "No source", source: "http://not-https.example" };
    mockFile([diwali, bad, { nonsense: true }]);
    const first = await ctx.http.post(`${V}/internal/community-events/sync`).set("x-internal-key", KEY).expect(200);
    expect(first.body.data).toMatchObject({ total: 3, created: 1, invalid: 2 });

    const id = communityEventId(diwali);
    const listing = await ctx.prisma.listing.findUnique({ where: { id }, include: { event: true, location: true } });
    expect(listing?.status).toBe("PUBLISHED");
    expect(listing?.location.city).toBe("Frisco");
    expect(listing?.description).toContain("not the organizer");

    mockFile([{ ...diwali, venue: "Toyota Stadium lawn" }]);
    const second = await ctx.http.post(`${V}/internal/community-events/sync`).set("x-internal-key", KEY).expect(200);
    expect(second.body.data).toMatchObject({ created: 0, updated: 1 });
    expect((await ctx.prisma.event.findUnique({ where: { listingId: id } }))?.venue).toBe("Toyota Stadium lawn");

    // It shows up in event search for Dallas–Fort Worth.
    const search = await ctx.http.get(`${V}/search`).query({ category: "events", q: diwali.title }).expect(200);
    expect(search.body.data.map((l: { id: string }) => l.id)).toContain(id);
  });

  it("reports a broken file instead of changing anything", async () => {
    jest.spyOn(global, "fetch").mockResolvedValue(new Response("not json", { status: 200 }));
    await ctx.http.post(`${V}/internal/community-events/sync`).set("x-internal-key", KEY).expect(400);
  });
});
