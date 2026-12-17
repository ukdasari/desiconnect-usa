import { auth, createTestApp, loginDemo, registerUser, type TestContext } from "./helpers";

const V = "/api/v1";
let ctx: TestContext;

beforeAll(async () => {
  ctx = await createTestApp();
});

afterAll(async () => {
  await ctx.app.close();
});

describe("WhatsApp button", () => {
  it("is off by default, shows on listings once a business opts in, and turns off again", async () => {
    const u = await registerUser(ctx, "Owner");
    const admin = await loginDemo(ctx, "admin");
    const p = await ctx.http
      .post(`${V}/providers`)
      .set(auth(u.token))
      .send({
        businessName: "Frisco Roof Pros", description: "Roof repair and replacement across Collin County.", email: "roof@test.example",
        phone: "(214) 555-0123", categorySlugs: ["home-services"], languages: ["English", "Telugu"], city: "Frisco", state: "TX",
      })
      .expect(201);
    expect(p.body.data.whatsapp).toBeNull();
    await ctx.http.post(`${V}/admin/providers/${p.body.data.id}/decision`).set(auth(admin.token)).send({ decision: "APPROVE" }).expect(200);
    const l = await ctx.http
      .post(`${V}/listings`)
      .set(auth(u.token))
      .send({ categorySlug: "roofing", title: "Roof repair after hail", description: "Hail damage inspections and insurance-ready roof repair.", city: "Frisco", state: "TX" })
      .expect(201);
    await ctx.http.post(`${V}/admin/listings/${l.body.data.id}/approve`).set(auth(admin.token)).send({}).expect(200);

    const before = await ctx.http.get(`${V}/listings/${l.body.data.slug}`).expect(200);
    expect(before.body.data.provider.whatsapp).toBeNull();

    await ctx.http.patch(`${V}/providers/me`).set(auth(u.token)).send({ whatsapp: "(214) 555-0199" }).expect(200);
    const on = await ctx.http.get(`${V}/listings/${l.body.data.slug}`).expect(200);
    expect(on.body.data.provider.whatsapp).toBe("(214) 555-0199");
    const profile = await ctx.http.get(`${V}/providers/${p.body.data.id}`).expect(200);
    expect(profile.body.data.whatsapp).toBe("(214) 555-0199");
    expect(profile.body.data.phone).toBeNull(); // the business phone stays private

    await ctx.http.patch(`${V}/providers/me`).set(auth(u.token)).send({ whatsapp: "" }).expect(200);
    const off = await ctx.http.get(`${V}/listings/${l.body.data.slug}`).expect(200);
    expect(off.body.data.provider.whatsapp).toBeNull();

    await ctx.http.patch(`${V}/providers/me`).set(auth(u.token)).send({ whatsapp: "not a number" }).expect(400);
  });
});
