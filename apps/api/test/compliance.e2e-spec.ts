import { auth, createTestApp, loginDemo, registerUser, type TestContext } from "./helpers";

const V = "/api/v1";
let ctx: TestContext;

beforeAll(async () => {
  ctx = await createTestApp();
});

afterAll(async () => {
  await ctx.app.close();
});

const rental = (description: string, transactionType = "RENT") => ({
  categorySlug: transactionType === "ROOMMATE" ? "roommates" : "rentals",
  title: "2 bedroom apartment in Frisco",
  description,
  city: "Frisco",
  state: "TX",
  property: { transactionType, propertyType: transactionType === "ROOMMATE" ? "ROOM" : "APARTMENT", price: 1800 },
});

describe("fair housing and equal employment", () => {
  it("blocks rentals that limit who can apply, and allows house rules and roommate preferences", async () => {
    const u = await registerUser(ctx, "Landlord");
    const bad = await ctx.http.post(`${V}/listings`).set(auth(u.token)).send(rental("Nice 2BHK near the temple. Telugu families only, no kids.")).expect(400);
    expect(bad.body.error.message).toMatch(/Telugu families only/);
    expect(bad.body.error.message).toMatch(/fair|Housing ads/i);

    const ok = await ctx.http.post(`${V}/listings`).set(auth(u.token)).send(rental("Nice 2BHK near the temple. Vegetarian kitchen, no smoking.")).expect(201);
    // Editing in discriminatory wording is blocked too.
    await ctx.http.patch(`${V}/listings/${ok.body.data.id}`).set(auth(u.token)).send({ description: "Nice 2BHK near the temple. Indians only please." }).expect(400);

    await ctx.http.post(`${V}/listings`).set(auth(u.token)).send(rental("Private room in a shared house, female only, vegetarian home.", "ROOMMATE")).expect(201);
  });

  it("blocks jobs that limit applicants by visa status or sex", async () => {
    const u = await registerUser(ctx, "Employer");
    const job = (description: string) => ({
      categorySlug: "technology", title: "Senior Java developer", description, city: "Irving", state: "TX",
      job: { company: "Acme Tech", employmentType: "FULL_TIME", workArrangement: "HYBRID" },
    });
    const bad = await ctx.http.post(`${V}/listings`).set(auth(u.token)).send(job("Spring Boot and AWS. H1B only, female candidates preferred.")).expect(400);
    expect(bad.body.error.message).toMatch(/H1B only/);
    await ctx.http.post(`${V}/listings`).set(auth(u.token)).send(job("Spring Boot and AWS. Must be authorized to work in the U.S.")).expect(201);
  });
});

describe("attorney-only categories", () => {
  it("requires a bar admission to list under Immigration and a verified one to go live", async () => {
    const u = await registerUser(ctx, "Visa Consultant");
    const admin = await loginDemo(ctx, "admin");
    const p = await ctx.http
      .post(`${V}/providers`)
      .set(auth(u.token))
      .send({
        businessName: "Frisco Visa Help", description: "Immigration help for families and professionals in Collin County.", email: "visa@test.example",
        phone: "(214) 555-0111", categorySlugs: ["immigration"], languages: ["English", "Telugu"], city: "Frisco", state: "TX",
      })
      .expect(201);
    await ctx.http.post(`${V}/admin/providers/${p.body.data.id}/decision`).set(auth(admin.token)).send({ decision: "APPROVE" }).expect(200);

    const listing = { categorySlug: "work-visas", title: "H-1B petitions and extensions", description: "H-1B filings, extensions and transfers for IT professionals.", city: "Frisco", state: "TX" };
    const refused = await ctx.http.post(`${V}/listings`).set(auth(u.token)).send(listing).expect(403);
    expect(refused.body.error.message).toMatch(/licensed attorneys/);

    const cred = await ctx.http.post(`${V}/providers/me/credentials`).set(auth(u.token)).send({ type: "BAR_ADMISSION", jurisdiction: "TX", licenseNumber: "24099999" }).expect(201);
    const created = await ctx.http.post(`${V}/listings`).set(auth(u.token)).send(listing).expect(201);

    // The admin can't publish it until the bar admission is checked.
    await ctx.http.post(`${V}/admin/listings/${created.body.data.id}/approve`).set(auth(admin.token)).send({}).expect(409);
    await ctx.http.post(`${V}/admin/credentials/${cred.body.data.id}/decision`).set(auth(admin.token)).send({ decision: "APPROVE" }).expect(200);
    await ctx.http.post(`${V}/admin/listings/${created.body.data.id}/approve`).set(auth(admin.token)).send({}).expect(200);
  });
});
