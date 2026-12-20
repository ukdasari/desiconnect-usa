import { auth, createTestApp, loginDemo, registerUser, type TestContext } from "./helpers";

const V = "/api/v1";
let ctx: TestContext;
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==", "base64");
const inDays = (n: number) => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10);

beforeAll(async () => {
  ctx = await createTestApp();
});

afterAll(async () => {
  await ctx.app.close();
});

async function openShop(name: string, approve = true) {
  const owner = await registerUser(ctx, `${name} Owner`);
  const p = await ctx.http
    .post(`${V}/providers`)
    .set(auth(owner.token))
    .send({ businessName: name, description: "Chairs, tables, stages and DJ setups for Desi events across DFW.", email: "shop@test.example", phone: "(214) 555-0150", categorySlugs: ["event-services"], languages: ["English", "Telugu"], city: "Frisco", state: "TX" })
    .expect(201);
  if (approve) {
    const admin = await loginDemo(ctx, "admin");
    await ctx.http.post(`${V}/admin/providers/${p.body.data.id}/decision`).set(auth(admin.token)).send({ decision: "APPROVE" }).expect(200);
  }
  await ctx.http
    .put(`${V}/provider/rentals/settings`)
    .set(auth(owner.token))
    .send({ rentalsEnabled: true, pickup: true, delivery: true, deliveryFee: 50, minimumOrder: 20, leadDays: 2, pickupArea: "Frisco", notes: "Cash, Zelle or card." })
    .expect(200);
  const item = (fields: Record<string, string>, photo?: Buffer) => {
    const req = ctx.http.post(`${V}/provider/rentals/items`).set(auth(owner.token));
    for (const [k, v] of Object.entries(fields)) void req.field(k, v);
    if (photo) void req.attach("photo", photo, { filename: "photo.png", contentType: "image/png" });
    return req;
  };
  const chairs = (await item({ name: "White folding chair", category: "chairs", pricePerDay: "2", quantity: "100" }, PNG).expect(201)).body.data;
  const tables = (await item({ name: "Round table (60 in)", category: "tables", pricePerDay: "10", deposit: "5", quantity: "10" }).expect(201)).body.data;
  const dj = (await item({ name: "DJ with speakers and lights", category: "dj-sound", pricePerDay: "300", quantity: "1" }).expect(201)).body.data;
  const pkg = (
    await ctx.http
      .post(`${V}/provider/rentals/packages`)
      .set(auth(owner.token))
      .send({ name: "Sangeet package", description: "50 chairs and 5 tables", pricePerDay: 150, items: [{ itemId: chairs.id, quantity: 50 }, { itemId: tables.id, quantity: 5 }] })
      .expect(201)
  ).body.data;
  return { owner, providerId: p.body.data.id as string, chairs, tables, dj, pkg };
}

const request = (token: string, body: Record<string, unknown>) => ctx.http.post(`${V}/rentals/requests`).set(auth(token)).send({ phone: "(469) 555-0101", fulfillment: "PICKUP", ...body });

describe("Party Rentals", () => {
  it("lists a verified shop, prices requests, blocks double-booking on overlapping dates and lets the shop confirm", async () => {
    const shop = await openShop(`D Party Rentals ${Date.now()}`);
    const [a, b] = [await registerUser(ctx, "Anita Customer"), await registerUser(ctx, "Bharat Customer")];
    const D1 = inDays(30);
    const D2 = inDays(31);
    const D3 = inDays(32);

    // The shop shows up in browse and on its own page, with photos and package contents.
    const browse = await ctx.http.get(`${V}/rentals?market=dfw`).expect(200);
    expect(browse.body.data.shops.find((s: { providerId: string }) => s.providerId === shop.providerId)).toMatchObject({ itemCount: 3, pickup: true, delivery: true, deliveryFeeCents: 5000 });
    const page = await ctx.http.get(`${V}/rentals/shops/${shop.providerId}`).expect(200);
    expect(page.body.data.items.find((i: { id: string }) => i.id === shop.chairs.id)).toMatchObject({ pricePerDayCents: 200, quantity: 100, available: 100, photoUrl: `/rental-photo/${shop.chairs.id}` });
    expect(page.body.data.packages[0]).toMatchObject({ name: "Sangeet package", available: 2, items: expect.arrayContaining([{ itemId: shop.chairs.id, name: "White folding chair", quantity: 50 }]) });
    const photo = await ctx.http.get(`${V}/rentals/items/${shop.chairs.id}/photo`).expect(200);
    expect(photo.headers["content-type"]).toBe("image/png");

    // 60 chairs + a package with 50 more = 110 > 100 owned.
    const tooMany = await request(a.token, { providerId: shop.providerId, startDate: D1, endDate: D2, lines: [{ itemId: shop.chairs.id, quantity: 60 }, { packageId: shop.pkg.id, quantity: 1 }] }).expect(409);
    expect(tooMany.body.error.message).toMatch(/White folding chair \(100 left\)/);

    // 40 chairs + 1 package for 2 days, delivered: (40×$2 + $150) × 2 days + $50 delivery.
    const ok = await request(a.token, { providerId: shop.providerId, startDate: D1, endDate: D2, fulfillment: "DELIVERY", address: "123 Main St, Frisco TX", eventType: "Sangeet", lines: [{ itemId: shop.chairs.id, quantity: 40 }, { packageId: shop.pkg.id, quantity: 1 }] }).expect(201);
    expect(ok.body.data).toMatchObject({ status: "REQUESTED", days: 2, subtotalCents: 46000, deliveryFeeCents: 5000, totalCents: 51000 });

    // Requests don't hold items until the shop confirms.
    expect((await ctx.http.get(`${V}/rentals/shops/${shop.providerId}?start=${D1}&end=${D2}`)).body.data.items.find((i: { id: string }) => i.id === shop.chairs.id).available).toBe(100);
    const sellerList = await ctx.http.get(`${V}/provider/rentals/requests`).set(auth(shop.owner.token)).expect(200);
    expect(sellerList.body.data[0]).toMatchObject({ id: ok.body.data.id, customerName: "Anita Customer", address: "123 Main St, Frisco TX", phone: "(469) 555-0101" });

    // A customer can't confirm their own request; the shop can.
    await ctx.http.patch(`${V}/rental-requests/${ok.body.data.id}`).set(auth(a.token)).send({ status: "CONFIRMED" }).expect(403);
    await ctx.http.patch(`${V}/rental-requests/${ok.body.data.id}`).set(auth(shop.owner.token)).send({ status: "CONFIRMED", note: "We'll deliver at 9 AM." }).expect(200);

    // Now 90 chairs and 5 tables are out on D1–D2.
    const held = (await ctx.http.get(`${V}/rentals/shops/${shop.providerId}?start=${D2}&end=${D3}`)).body.data;
    expect(held.items.find((i: { id: string }) => i.id === shop.chairs.id).available).toBe(10);
    expect(held.items.find((i: { id: string }) => i.id === shop.tables.id).available).toBe(5);
    expect(held.packages[0].available).toBe(0);

    // Overlapping D2–D3 can't take 20 chairs; D3 alone can.
    await request(b.token, { providerId: shop.providerId, startDate: D2, endDate: D3, lines: [{ itemId: shop.chairs.id, quantity: 20 }] }).expect(409);
    await request(b.token, { providerId: shop.providerId, startDate: D3, endDate: D3, lines: [{ itemId: shop.chairs.id, quantity: 20 }] }).expect(201);

    // Two pending requests for the last 10 chairs: the shop can confirm only one.
    const r1 = await request(b.token, { providerId: shop.providerId, startDate: D1, endDate: D1, lines: [{ itemId: shop.chairs.id, quantity: 10 }] }).expect(201);
    const r2 = await request(a.token, { providerId: shop.providerId, startDate: D1, endDate: D1, lines: [{ itemId: shop.chairs.id, quantity: 10 }] }).expect(201);
    await ctx.http.patch(`${V}/rental-requests/${r1.body.data.id}`).set(auth(shop.owner.token)).send({ status: "CONFIRMED" }).expect(200);
    await ctx.http.patch(`${V}/rental-requests/${r2.body.data.id}`).set(auth(shop.owner.token)).send({ status: "CONFIRMED" }).expect(409);
    await ctx.http.patch(`${V}/rental-requests/${r2.body.data.id}`).set(auth(shop.owner.token)).send({ status: "DECLINED", note: "Sold out that day" }).expect(200);

    // The customer cancels; the chairs come back.
    await ctx.http.patch(`${V}/rental-requests/${r1.body.data.id}`).set(auth(b.token)).send({ status: "CANCELLED" }).expect(200);
    expect((await ctx.http.get(`${V}/rentals/shops/${shop.providerId}?start=${D1}&end=${D1}`)).body.data.items.find((i: { id: string }) => i.id === shop.chairs.id).available).toBe(10);
    const mine = await ctx.http.get(`${V}/me/rental-requests`).set(auth(a.token)).expect(200);
    expect(mine.body.data.map((r: { status: string }) => r.status).sort()).toEqual(["CONFIRMED", "DECLINED"]);
    expect(mine.body.data.find((r: { status: string }) => r.status === "DECLINED").sellerNote).toBe("Sold out that day");
  });

  it("enforces notice, minimum order, delivery address and shop ownership", async () => {
    const shop = await openShop(`Rules Rentals ${Date.now()}`);
    const c = await registerUser(ctx, "Rule Tester");
    const base = { providerId: shop.providerId, lines: [{ itemId: shop.tables.id, quantity: 3 }] };
    await request(c.token, { ...base, startDate: inDays(0), endDate: inDays(0) }).expect(400); // 2 days' notice
    await request(c.token, { ...base, startDate: inDays(10), endDate: inDays(10), lines: [{ itemId: shop.tables.id, quantity: 1 }] }).expect(400); // $10 < $20 minimum
    await request(c.token, { ...base, startDate: inDays(10), endDate: inDays(10), fulfillment: "DELIVERY" }).expect(400); // no address
    await request(c.token, { ...base, startDate: inDays(10), endDate: inDays(30) }).expect(400); // > 14 days
    await request(shop.owner.token, { ...base, startDate: inDays(10), endDate: inDays(10) }).expect(400); // own shop

    // Someone else can't edit this shop's items or see its requests.
    const other = await openShop(`Other Rentals ${Date.now()}`);
    await ctx.http.patch(`${V}/provider/rentals/items/${shop.chairs.id}`).set(auth(other.owner.token)).field("name", "Mine now").field("category", "chairs").field("pricePerDay", "1").field("quantity", "1").expect(404);
    await ctx.http.post(`${V}/provider/rentals/packages`).set(auth(other.owner.token)).send({ name: "Stolen", pricePerDay: 1, items: [{ itemId: shop.chairs.id, quantity: 1 }] }).expect(400);

    // Photos must really be images.
    await ctx.http.post(`${V}/provider/rentals/items`).set(auth(shop.owner.token)).field("name", "Fake photo").field("category", "decor").field("pricePerDay", "5").field("quantity", "2").attach("photo", Buffer.from("<svg onload=alert(1)>"), { filename: "x.png", contentType: "image/png" }).expect(400);
  });

  it("keeps shops private until the business is verified and rentals are on", async () => {
    const unverified = await openShop(`Unverified Rentals ${Date.now()}`, false);
    await ctx.http.get(`${V}/rentals/shops/${unverified.providerId}`).expect(404);
    const c = await registerUser(ctx, "Too Early");
    await request(c.token, { providerId: unverified.providerId, startDate: inDays(10), endDate: inDays(10), lines: [{ itemId: unverified.tables.id, quantity: 3 }] }).expect(404);

    const closed = await openShop(`Closed Rentals ${Date.now()}`);
    await ctx.http.put(`${V}/provider/rentals/settings`).set(auth(closed.owner.token)).send({ rentalsEnabled: false, pickup: true, delivery: false, leadDays: 2 }).expect(200);
    await ctx.http.get(`${V}/rentals/shops/${closed.providerId}`).expect(404);
    // The owner still sees everything in their dashboard.
    const dash = await ctx.http.get(`${V}/provider/rentals`).set(auth(closed.owner.token)).expect(200);
    expect(dash.body.data).toMatchObject({ settings: { rentalsEnabled: false }, status: "VERIFIED" });
    expect(dash.body.data.items).toHaveLength(3);
  });

  it("hides items that past requests use instead of deleting them", async () => {
    const shop = await openShop(`Hide Rentals ${Date.now()}`);
    const c = await registerUser(ctx, "Past Customer");
    await request(c.token, { providerId: shop.providerId, startDate: inDays(20), endDate: inDays(20), lines: [{ itemId: shop.dj.id, quantity: 1 }] }).expect(201);
    const del = await ctx.http.delete(`${V}/provider/rentals/items/${shop.dj.id}`).set(auth(shop.owner.token)).expect(200);
    expect(del.body.data).toEqual({ deleted: false, hidden: true });
    const page = await ctx.http.get(`${V}/rentals/shops/${shop.providerId}`).expect(200);
    expect(page.body.data.items.map((i: { id: string }) => i.id)).not.toContain(shop.dj.id);
    const freshItem = await ctx.http.post(`${V}/provider/rentals/items`).set(auth(shop.owner.token)).field("name", "Marigold garland").field("category", "decor").field("pricePerDay", "8").field("quantity", "30").expect(201);
    expect((await ctx.http.delete(`${V}/provider/rentals/items/${freshItem.body.data.id}`).set(auth(shop.owner.token)).expect(200)).body.data).toEqual({ deleted: true, hidden: false });
  });
});
