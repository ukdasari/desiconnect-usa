import { auth, createTestApp, loginDemo, registerUser, type TestContext } from "./helpers";

const V = "/api/v1";
let ctx: TestContext;

beforeAll(async () => {
  ctx = await createTestApp();
});
afterAll(async () => {
  await ctx.app.close();
});

describe("wedding services", () => {
  it("one business profile shows under every wedding service it offers, and filters by service and event type", async () => {
    const stamp = Date.now();
    const owner = await registerUser(ctx, "Wedding Vendor");
    const p = await ctx.http
      .post(`${V}/providers`)
      .set(auth(owner.token))
      .send({
        businessName: `Kalyanam Events ${stamp}`,
        description: "Mandap and stage decor, DJ and photo booths for Telugu weddings across DFW.",
        email: "vendor@test.example",
        phone: "(214) 555-0161",
        categorySlugs: ["event-services"],
        services: ["decor", "djs-music", "photo-booths", "not-a-thing", "decor"],
        languages: ["English", "Telugu"],
        city: "Frisco",
        state: "TX",
      })
      .expect(201);
    expect(p.body.data.services).toEqual(["decor", "djs-music", "photo-booths"]);

    const admin = await loginDemo(ctx, "admin");
    await ctx.http.post(`${V}/admin/providers/${p.body.data.id}/decision`).set(auth(admin.token)).send({ decision: "APPROVE" }).expect(200);
    const l = await ctx.http
      .post(`${V}/listings`)
      .set(auth(owner.token))
      .send({
        categorySlug: "decor",
        title: `Kalyanam mandap decor ${stamp}`,
        description: "Traditional mandap, stage and floral decor, plus DJ and 360 photo booth packages.",
        city: "Frisco",
        state: "TX",
        tags: ["Mandap Decorators", "Telugu DJs", "360 Photo Booths", "Pellikuthuru", "Sangeet", "Reception"],
      })
      .expect(201);
    await ctx.http.post(`${V}/admin/listings/${l.body.data.id}/approve`).set(auth(admin.token)).expect(200);

    const ids = async (query: Record<string, string>) => (await ctx.http.get(`${V}/search`).query({ kind: "SERVICE", pageSize: 50, q: String(stamp), ...query }).expect(200)).body.data.map((x: { id: string }) => x.id);
    expect(await ids({ category: "decor" })).toContain(l.body.data.id);
    expect(await ids({ category: "djs-music" })).toContain(l.body.data.id);
    expect(await ids({ category: "photo-booths" })).toContain(l.body.data.id);
    expect(await ids({ category: "venues" })).not.toContain(l.body.data.id);
    expect(await ids({ category: "event-services", tag: "sangeet" })).toContain(l.body.data.id);
    expect(await ids({ category: "event-services", tag: "Haldi" })).not.toContain(l.body.data.id);
    expect(await ids({ category: "djs-music", tag: "Telugu DJs" })).toContain(l.body.data.id);

    // Updating the services moves the business between categories.
    await ctx.http.patch(`${V}/providers/me`).set(auth(owner.token)).send({ services: ["decor", "lighting-av"] }).expect(200);
    expect(await ids({ category: "djs-music" })).not.toContain(l.body.data.id);
    expect(await ids({ category: "lighting-av" })).toContain(l.body.data.id);
  });
});
