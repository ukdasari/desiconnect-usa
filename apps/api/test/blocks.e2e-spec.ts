import { auth, createTestApp, loginDemo, registerUser, type TestContext } from "./helpers";

const V = "/api/v1";
let ctx: TestContext;

beforeAll(async () => {
  ctx = await createTestApp();
});

afterAll(async () => {
  await ctx.app.close();
});

describe("blocking a business", () => {
  it("hides its listings, stops its messages, flags it for review, and can be undone", async () => {
    const member = await registerUser(ctx, "Block Tester");
    const provider = await loginDemo(ctx, "provider");
    const business = await ctx.prisma.provider.findFirstOrThrow({ where: { owner: { email: "provider@1stopdesi.example" } } });
    const listing = await ctx.prisma.listing.findFirstOrThrow({ where: { providerId: business.id, status: "PUBLISHED", deletedAt: null, kind: "SERVICE" } });

    // The member sends a request and saves the listing before blocking.
    const inquiry = await ctx.http.post(`${V}/inquiries`).set(auth(member.token)).send({ listingId: listing.id, message: "Do you cater for 50 people next month?", consentToShare: true }).expect(201);
    await ctx.http.post(`${V}/me/favorites/${listing.id}`).set(auth(member.token)).expect(200);

    const seen = async () => (await ctx.http.get(`${V}/search`).query({ q: listing.title.slice(0, 20), pageSize: 50 }).set(auth(member.token)).expect(200)).body.data.map((l: { id: string }) => l.id);
    expect(await seen()).toContain(listing.id);

    await ctx.http.post(`${V}/me/blocks`).set(auth(member.token)).send({ providerId: business.id, details: "Kept calling me" }).expect(200);

    // Gone from search and saved; the listing page says it's blocked.
    expect(await seen()).not.toContain(listing.id);
    expect((await ctx.http.get(`${V}/me/favorites`).set(auth(member.token)).expect(200)).body.data.map((l: { id: string }) => l.id)).not.toContain(listing.id);
    expect((await ctx.http.get(`${V}/listings/${listing.slug}`).set(auth(member.token)).expect(200)).body.data.isBlocked).toBe(true);
    // Still visible to everyone else.
    expect((await ctx.http.get(`${V}/search`).query({ q: listing.title.slice(0, 20), pageSize: 50 }).expect(200)).body.data.map((l: { id: string }) => l.id)).toContain(listing.id);

    // The business can no longer message the member.
    const msg = await ctx.http.post(`${V}/inquiries/${inquiry.body.data.id}/messages`).set(auth(provider.token)).send({ body: "Hello?" }).expect(403);
    expect(msg.body.error.message).toMatch(/no longer accepting messages/);

    // The team gets a report to review.
    const report = await ctx.prisma.report.findFirst({ where: { reporterId: member.id, targetType: "PROVIDER", targetId: business.id } });
    expect(report?.details).toContain("Kept calling me");

    const list = await ctx.http.get(`${V}/me/blocks`).set(auth(member.token)).expect(200);
    expect(list.body.data).toEqual([expect.objectContaining({ id: business.id, kind: "business", businessName: business.businessName })]);

    // A business owner can't block themselves.
    await ctx.http.post(`${V}/me/blocks`).set(auth(provider.token)).send({ providerId: business.id }).expect(400);

    await ctx.http.delete(`${V}/me/blocks/${business.id}`).set(auth(member.token)).expect(200);
    expect(await seen()).toContain(listing.id);
    await ctx.http.post(`${V}/inquiries/${inquiry.body.data.id}/messages`).set(auth(provider.token)).send({ body: "Yes, we can." }).expect(201);
  });

  it("blocks a single unclaimed listing when no business is behind it", async () => {
    const member = await registerUser(ctx, "Listing Blocker");
    const listing = await ctx.prisma.listing.findFirstOrThrow({ where: { providerId: null, status: "PUBLISHED", deletedAt: null } });
    const seen = async () => (await ctx.http.get(`${V}/search`).query({ q: listing.title.slice(0, 20), pageSize: 50 }).set(auth(member.token)).expect(200)).body.data.map((l: { id: string }) => l.id);
    expect(await seen()).toContain(listing.id);

    const res = await ctx.http.post(`${V}/me/blocks`).set(auth(member.token)).send({ listingId: listing.id }).expect(200);
    expect(res.body.data).toMatchObject({ blocked: true, kind: "listing", id: listing.id });
    expect(await seen()).not.toContain(listing.id);
    expect((await ctx.http.get(`${V}/listings/${listing.slug}`).set(auth(member.token)).expect(200)).body.data.isBlocked).toBe(true);
    expect((await ctx.http.get(`${V}/me/blocks`).set(auth(member.token)).expect(200)).body.data).toEqual([expect.objectContaining({ id: listing.id, kind: "listing", businessName: listing.title })]);
    expect(await ctx.prisma.report.count({ where: { reporterId: member.id, targetType: "LISTING", targetId: listing.id } })).toBe(1);

    await ctx.http.delete(`${V}/me/blocks/${listing.id}`).set(auth(member.token)).expect(200);
    expect(await seen()).toContain(listing.id);
  });

  it("a listing that belongs to a business blocks the business", async () => {
    const member = await registerUser(ctx, "Via Listing");
    const listing = await ctx.prisma.listing.findFirstOrThrow({ where: { providerId: { not: null }, status: "PUBLISHED", deletedAt: null, owner: { email: { not: "user@1stopdesi.example" } } } });
    const res = await ctx.http.post(`${V}/me/blocks`).set(auth(member.token)).send({ listingId: listing.id }).expect(200);
    expect(res.body.data).toMatchObject({ kind: "business", id: listing.providerId });
    // Unblocking by the listing id clears the business block too.
    await ctx.http.delete(`${V}/me/blocks/${listing.id}`).set(auth(member.token)).expect(200);
    expect((await ctx.http.get(`${V}/me/blocks`).set(auth(member.token)).expect(200)).body.data).toEqual([]);
  });
});
