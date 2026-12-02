import { auth, createTestApp, loginDemo, registerUser, type TestContext } from "./helpers";

const V = "/api/v1";
let ctx: TestContext;

beforeAll(async () => {
  ctx = await createTestApp();
});

afterAll(async () => {
  await ctx.app.close();
});

describe("sitemap", () => {
  it("lists only published, real listings and providers", async () => {
    const res = await ctx.http.get(`${V}/sitemap`).expect(200);
    const { listings, categories } = res.body.data;
    expect(categories).toContain("food");
    expect(listings.length).toBeGreaterThan(100); // imported restaurants
    expect(listings[0]).toEqual({ slug: expect.any(String), updatedAt: expect.any(String), city: expect.any(String), state: "TX", category: expect.any(String) });
    const demo = await ctx.prisma.listing.findFirst({ where: { isDemo: true }, select: { slug: true } });
    expect(listings.find((l: { slug: string }) => l.slug === demo!.slug)).toBeUndefined();
  });
});

describe("listing activity for the business dashboard", () => {
  it("counts views, contact taps and shares, but not the owner's own views", async () => {
    const provider = await loginDemo(ctx, "provider");
    const dash = await ctx.http.get(`${V}/provider/dashboard`).set(auth(provider.token)).expect(200);
    const listing = dash.body.data.listings.find((l: { status: string }) => l.status === "PUBLISHED");
    const visitor = await registerUser(ctx);

    for (const event of ["view", "view", "view", "contact", "share"]) {
      await ctx.http.post(`${V}/listings/${listing.id}/track`).send({ event }).expect(204);
    }
    await ctx.http.post(`${V}/listings/${listing.id}/track`).set(auth(visitor.token)).send({ event: "view" }).expect(204);
    await ctx.http.post(`${V}/listings/${listing.id}/track`).set(auth(provider.token)).send({ event: "view" }).expect(204); // owner: ignored
    await ctx.http.post(`${V}/listings/${listing.id}/track`).send({ event: "click" }).expect(400);
    await ctx.http.post(`${V}/listings/00000000-0000-4000-8000-000000000000/track`).send({ event: "view" }).expect(204); // unknown: ignored

    const after = await ctx.http.get(`${V}/provider/dashboard`).set(auth(provider.token)).expect(200);
    const row = after.body.data.listings.find((l: { id: string }) => l.id === listing.id);
    expect(row).toMatchObject({ views30: 4, contacts30: 1 });
    expect(after.body.data.stats).toMatchObject({ views30: 4, contacts30: 1, shares30: 1 });
    expect(after.body.data.stats.daily).toHaveLength(30);
    expect(after.body.data.stats.daily.at(-1)).toMatchObject({ views: 4, contacts: 1 });
  });
});
