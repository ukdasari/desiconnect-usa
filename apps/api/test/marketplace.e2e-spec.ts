import { auth, createTestApp, loginDemo, registerUser, type TestContext } from "./helpers";

const V = "/api/v1";
let ctx: TestContext;
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==", "base64");

beforeAll(async () => {
  ctx = await createTestApp();
});
afterAll(async () => {
  await ctx.app.close();
});

function post(token: string, fields: Record<string, string>, photos = 0, id?: string) {
  const req = id ? ctx.http.patch(`${V}/marketplace/posts/${id}`) : ctx.http.post(`${V}/marketplace/posts`);
  void req.set(auth(token));
  for (const [k, v] of Object.entries(fields)) void req.field(k, v);
  for (let i = 0; i < photos; i++) void req.attach("photos", PNG, { filename: `p${i}.png`, contentType: "image/png" });
  return req;
}

const sofa = { title: "Grey 3-seater sofa", description: "Moving out, sofa in good shape, no pets, smoke-free home.", category: "furniture", condition: "GOOD", price: "150", negotiable: "true", market: "dfw", area: "Irving" };

describe("buy, sell & free", () => {
  it("a member posts an item with photos; it shows in the city's feed and search", async () => {
    const seller = await registerUser(ctx, "Sofa Seller");
    const created = (await post(seller.token, sofa, 2).expect(201)).body.data;
    expect(created).toMatchObject({ title: sofa.title, priceCents: 15000, negotiable: true, status: "ACTIVE", mine: true });
    expect(created.photoUrls).toHaveLength(2);
    const feed = (await ctx.http.get(`${V}/marketplace`).query({ market: "dfw", q: "3-seater" }).expect(200)).body.data;
    expect(feed.posts.map((p: { id: string }) => p.id)).toContain(created.id);
    expect(feed.posts[0].mine).toBe(false);
    expect(feed.posts[0].sellerName).toBe("Sofa S.");
    await ctx.http.get(`${V}/marketplace/photos/${created.photoUrls[0].split("/").pop()}`).expect(200).expect("content-type", /image\/png/);
    // Not in another city's feed.
    const nj = (await ctx.http.get(`${V}/marketplace`).query({ market: "nj", q: "3-seater" }).expect(200)).body.data;
    expect(nj.posts.find((p: { id: string }) => p.id === created.id)).toBeUndefined();
  });

  it("free items need no price; priced items do", async () => {
    const u = await registerUser(ctx, "Giver");
    await post(u.token, { ...sofa, title: "Baby crib", category: "kids-baby", price: "" }).expect(400);
    const free = (await post(u.token, { ...sofa, title: "Baby crib", category: "kids-baby", price: "", free: "true" }).expect(201)).body.data;
    expect(free).toMatchObject({ free: true, priceCents: null });
    const feed = (await ctx.http.get(`${V}/marketplace`).query({ market: "dfw", free: "1" }).expect(200)).body.data;
    expect(feed.posts.every((p: { free: boolean }) => p.free)).toBe(true);
  });

  it("buyer and seller message privately; sold posts leave the feed; only the seller can change a post", async () => {
    const seller = await registerUser(ctx, "Desk Seller");
    const buyer = await registerUser(ctx, "Desk Buyer");
    const desk = (await post(seller.token, { ...sofa, title: "Standing desk", category: "home-kitchen", price: "80" }).expect(201)).body.data;

    await ctx.http.post(`${V}/marketplace/posts/${desk.id}/messages`).set(auth(seller.token)).send({ body: "hi" }).expect(400);
    const { threadId } = (await ctx.http.post(`${V}/marketplace/posts/${desk.id}/messages`).set(auth(buyer.token)).send({ body: "Is this still available? Can pick up Saturday." }).expect(201)).body.data;
    // Same conversation on a second message.
    const again = (await ctx.http.post(`${V}/marketplace/posts/${desk.id}/messages`).set(auth(buyer.token)).send({ body: "Would you take 70?" }).expect(201)).body.data;
    expect(again.threadId).toBe(threadId);

    const inbox = (await ctx.http.get(`${V}/me/marketplace/threads`).set(auth(seller.token)).expect(200)).body.data;
    expect(inbox[0]).toMatchObject({ id: threadId, role: "seller", unread: true, withName: "Desk B.", lastMessage: "Would you take 70?" });
    const t = (await ctx.http.get(`${V}/me/marketplace/threads/${threadId}`).set(auth(seller.token)).expect(200)).body.data;
    expect(t.messages.map((m: { body: string }) => m.body)).toEqual(["Is this still available? Can pick up Saturday.", "Would you take 70?"]);
    await ctx.http.post(`${V}/me/marketplace/threads/${threadId}/messages`).set(auth(seller.token)).send({ body: "Yes, 75 and it's yours." }).expect(201);
    const buyerInbox = (await ctx.http.get(`${V}/me/marketplace/threads`).set(auth(buyer.token)).expect(200)).body.data;
    expect(buyerInbox[0]).toMatchObject({ role: "buyer", unread: true, withName: "Desk S." });
    const notes = (await ctx.http.get(`${V}/me/notifications`).set(auth(buyer.token)).expect(200)).body.data;
    expect(JSON.stringify(notes)).toContain("Standing desk");

    // A stranger can't read or post in the conversation, or edit the post.
    const stranger = await registerUser(ctx, "Stranger");
    await ctx.http.get(`${V}/me/marketplace/threads/${threadId}`).set(auth(stranger.token)).expect(404);
    await ctx.http.post(`${V}/me/marketplace/threads/${threadId}/messages`).set(auth(stranger.token)).send({ body: "x" }).expect(404);
    await ctx.http.put(`${V}/marketplace/posts/${desk.id}/status`).set(auth(stranger.token)).send({ status: "SOLD" }).expect(403);

    await ctx.http.put(`${V}/marketplace/posts/${desk.id}/status`).set(auth(seller.token)).send({ status: "SOLD" }).expect(200);
    const feed = (await ctx.http.get(`${V}/marketplace`).query({ market: "dfw", q: "Standing desk" }).expect(200)).body.data;
    expect(feed.posts).toHaveLength(0);
    // New buyers can't start a conversation on a sold item, but the existing one continues.
    await ctx.http.post(`${V}/marketplace/posts/${desk.id}/messages`).set(auth(stranger.token)).send({ body: "still there?" }).expect(409);
    await ctx.http.post(`${V}/me/marketplace/threads/${threadId}/messages`).set(auth(buyer.token)).send({ body: "Thanks!" }).expect(201);
    const mine = (await ctx.http.get(`${V}/me/marketplace/posts`).set(auth(seller.token)).expect(200)).body.data;
    expect(mine.find((p: { id: string }) => p.id === desk.id)).toMatchObject({ status: "SOLD", threadCount: 1 });
  });

  it("edits replace photos; reports let admins take a post down", async () => {
    const seller = await registerUser(ctx, "Lehenga Seller");
    const p = (await post(seller.token, { ...sofa, title: "Bridal lehenga", category: "clothing", price: "300" }, 2).expect(201)).body.data;
    const removeId = p.photoUrls[0].split("/").pop();
    const edited = (await post(seller.token, { ...sofa, title: "Bridal lehenga, worn once", category: "clothing", price: "250", removePhotoIds: removeId }, 1, p.id).expect(200)).body.data;
    expect(edited.title).toBe("Bridal lehenga, worn once");
    expect(edited.photoUrls).toHaveLength(2);
    expect(edited.photoUrls).not.toContain(p.photoUrls[0]);

    const reporter = await registerUser(ctx, "Reporter");
    const report = (await ctx.http.post(`${V}/reports`).set(auth(reporter.token)).send({ targetType: "MARKET_POST", targetId: p.id, reason: "FRAUD", details: "Asked me to pay a deposit by gift card" }).expect(201)).body.data;
    const admin = await loginDemo(ctx, "admin");
    const open = (await ctx.http.get(`${V}/admin/reports`).set(auth(admin.token)).expect(200)).body.data;
    expect(open.find((r: { id: string }) => r.id === report.id).targetTitle).toBe("Buy & sell: Bridal lehenga, worn once");
    await ctx.http.post(`${V}/admin/reports/${report.id}/resolve`).set(auth(admin.token)).send({ status: "RESOLVED", archiveTarget: true }).expect(200);
    await ctx.http.get(`${V}/marketplace/posts/${p.id}`).expect(404);
    // The reporter no longer sees that seller's other posts.
    await post(seller.token, { ...sofa, title: "Silk saree set", category: "clothing", price: "40" }).expect(201);
    const feed = (await ctx.http.get(`${V}/marketplace`).set(auth(reporter.token)).query({ market: "dfw", q: "Silk saree set" }).expect(200)).body.data;
    expect(feed.posts).toHaveLength(0);
  });
});
