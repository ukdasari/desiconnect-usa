import { signStripePayload, verifyStripeSignature } from "../src/payments/stripe";
import { auth, createTestApp, loginDemo, registerUser, type TestContext } from "./helpers";

const V = "/api/v1";
let ctx: TestContext;
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==", "base64");

beforeAll(async () => {
  ctx = await createTestApp();
});
afterAll(async () => ctx.app.close());

async function hvac() {
  return (await ctx.http.get(`${V}/search`).query({ category: "hvac" }).expect(200)).body.data[0] as { id: string; slug: string };
}

describe("stripe signatures", () => {
  it("accepts a correctly signed payload and rejects tampering or stale timestamps", () => {
    const body = JSON.stringify({ hello: "world" });
    const sig = signStripePayload(body, "whsec_x");
    expect(verifyStripeSignature(Buffer.from(body), sig, "whsec_x")).toBe(true);
    expect(verifyStripeSignature(Buffer.from(body + " "), sig, "whsec_x")).toBe(false);
    expect(verifyStripeSignature(Buffer.from(body), sig, "whsec_other")).toBe(false);
    expect(verifyStripeSignature(Buffer.from(body), signStripePayload(body, "whsec_x", Math.floor(Date.now() / 1000) - 3600), "whsec_x")).toBe(false);
  });
});

describe("featured listings", () => {
  it("uses the test checkout in development and features the listing once paid", async () => {
    const prices = await ctx.http.get(`${V}/payments/prices`).expect(200);
    expect(prices.body.data).toMatchObject({ paymentsEnabled: true, testMode: true, featured: [{ days: 30, cents: 2900 }, { days: 90, cents: 6900 }] });

    const provider = await loginDemo(ctx, "provider");
    const listing = await hvac();
    const stranger = await registerUser(ctx);
    await ctx.http.post(`${V}/payments/featured`).set(auth(stranger.token)).send({ listingId: listing.id, days: 30 }).expect(404);

    const co = await ctx.http.post(`${V}/payments/featured`).set(auth(provider.token)).send({ listingId: listing.id, days: 30 }).expect(201);
    expect(co.body.data.url).toMatch(/\/checkout\/test\?payment=/);
    const pending = await ctx.http.get(`${V}/payments/${co.body.data.paymentId}`).set(auth(provider.token)).expect(200);
    expect(pending.body.data).toMatchObject({ status: "PENDING", amountCents: 2900, kind: "FEATURED_LISTING" });

    await ctx.http.post(`${V}/payments/${co.body.data.paymentId}/test-complete`).set(auth(stranger.token)).send({ result: "paid" }).expect(404);
    const paid = await ctx.http.post(`${V}/payments/${co.body.data.paymentId}/test-complete`).set(auth(provider.token)).send({ result: "paid" }).expect(200);
    expect(paid.body.data.status).toBe("PAID");

    const detail = await ctx.http.get(`${V}/listings/${listing.slug}`).expect(200);
    expect(detail.body.data.featured).toBe(true);
    expect(new Date(detail.body.data.featuredUntil).getTime()).toBeGreaterThan(Date.now() + 29 * 86_400_000);
    // Paying again doesn't double-apply.
    await ctx.http.post(`${V}/payments/${co.body.data.paymentId}/test-complete`).set(auth(provider.token)).send({ result: "paid" }).expect(200);
    const again = await ctx.http.get(`${V}/listings/${listing.slug}`).expect(200);
    expect(again.body.data.featuredUntil).toBe(detail.body.data.featuredUntil);

    // Featured listings come first in search.
    const results = await ctx.http.get(`${V}/search`).query({ category: "home-services", anywhere: 1 }).expect(200);
    expect(results.body.data[0].id).toBe(listing.id);
    await ctx.prisma.listing.update({ where: { id: listing.id }, data: { featuredUntil: null } });
  });
});

describe("event tickets", () => {
  it("sells tickets by card, registers the buyer, and blocks free RSVPs for paid events", async () => {
    const event = await ctx.prisma.listing.findFirstOrThrow({ where: { kind: "EVENT", status: "PUBLISHED", event: { startAt: { gt: new Date() } } }, include: { event: true } });
    await ctx.prisma.event.update({ where: { listingId: event.id }, data: { ticketsEnabled: true, ticketPriceCents: 1500, isFree: false, capacity: 300 } });
    const u = await registerUser(ctx, "Ticket Buyer");
    await ctx.http.post(`${V}/events/${event.id}/registrations`).set(auth(u.token)).send({ guests: 1 }).expect(400);
    await ctx.http.post(`${V}/payments/tickets`).set(auth(u.token)).send({ listingId: event.id, quantity: 11 }).expect(400);

    const co = await ctx.http.post(`${V}/payments/tickets`).set(auth(u.token)).send({ listingId: event.id, quantity: 3 }).expect(201);
    const p = await ctx.prisma.payment.findUniqueOrThrow({ where: { id: co.body.data.paymentId } });
    expect(p.amountCents).toBe(4500);

    // A signed Stripe webhook marks it paid (the real path in production).
    const payload = JSON.stringify({ type: "checkout.session.completed", data: { object: { id: "cs_test_1", payment_status: "paid", payment_intent: "pi_1", metadata: { paymentId: p.id } } } });
    await ctx.http.post(`${V}/payments/stripe/webhook`).set("content-type", "application/json").set("stripe-signature", "t=1,v1=bad").send(payload).expect(403);
    await ctx.http.post(`${V}/payments/stripe/webhook`).set("content-type", "application/json").set("stripe-signature", signStripePayload(payload, "whsec_test_secret")).send(payload).expect(200);
    await ctx.http.post(`${V}/payments/stripe/webhook`).set("content-type", "application/json").set("stripe-signature", signStripePayload(payload, "whsec_test_secret")).send(payload).expect(200); // repeat is harmless

    const reg = await ctx.prisma.eventRegistration.findUniqueOrThrow({ where: { eventId_userId: { eventId: event.id, userId: u.id } } });
    expect(reg).toMatchObject({ guests: 3, paidCents: 4500, status: "REGISTERED" });
    const mine = await ctx.http.get(`${V}/me/payments`).set(auth(u.token)).expect(200);
    expect(mine.body.data[0]).toMatchObject({ status: "PAID", kind: "EVENT_TICKETS" });
    await ctx.prisma.event.update({ where: { listingId: event.id }, data: { ticketsEnabled: false, ticketPriceCents: null, isFree: event.event!.isFree, capacity: event.event!.capacity } });
  });
});

describe("partner ads", () => {
  it("lets a business submit a logo, pay, get approved by an admin, and appear in the panel", async () => {
    const u = await registerUser(ctx, "Sponsor Owner");
    const bad = await ctx.http.post(`${V}/partner-ads`).set(auth(u.token)).field("name", "Spice Mart").field("url", "https://spicemart.example").field("months", "2").attach("logo", Buffer.from("not an image"), "logo.png").expect(400);
    expect(bad.body.error.details.logo).toBeTruthy();
    const ad = await ctx.http.post(`${V}/partner-ads`).set(auth(u.token)).field("name", "Spice Mart").field("url", "https://spicemart.example").field("tileColor", "#0a0a0a").field("months", "2").attach("logo", PNG, "logo.png").expect(201);
    expect(ad.body.data).toMatchObject({ status: "AWAITING_PAYMENT", months: 2, logoUrl: `/partner-logo/${ad.body.data.id}` });

    const co = await ctx.http.post(`${V}/partner-ads/${ad.body.data.id}/checkout`).set(auth(u.token)).expect(201);
    expect((await ctx.prisma.payment.findUniqueOrThrow({ where: { id: co.body.data.paymentId } })).amountCents).toBe(19800);
    await ctx.http.post(`${V}/payments/${co.body.data.paymentId}/test-complete`).set(auth(u.token)).send({ result: "paid" }).expect(200);

    const admin = await loginDemo(ctx, "admin");
    const queue = await ctx.http.get(`${V}/admin/partner-ads`).set(auth(admin.token)).expect(200);
    expect(queue.body.data.find((a: { id: string }) => a.id === ad.body.data.id)).toMatchObject({ status: "IN_REVIEW", owner: { email: u.email } });
    await ctx.http.get(`${V}/admin/partner-ads`).set(auth(u.token)).expect(403);
    expect((await ctx.http.get(`${V}/partner-ads`).expect(200)).body.data.find((a: { id: string }) => a.id === ad.body.data.id)).toBeUndefined();

    await ctx.http.patch(`${V}/admin/partner-ads/${ad.body.data.id}`).set(auth(admin.token)).send({ decision: "APPROVE" }).expect(200);
    const live = (await ctx.http.get(`${V}/partner-ads`).expect(200)).body.data.find((a: { id: string }) => a.id === ad.body.data.id);
    expect(live).toMatchObject({ name: "Spice Mart", status: "ACTIVE", tileColor: "#0a0a0a" });
    expect(new Date(live.endsAt).getTime()).toBeGreaterThan(Date.now() + 59 * 86_400_000);
    const logo = await ctx.http.get(`${V}/partner-ads/${ad.body.data.id}/logo`).expect(200);
    expect(logo.headers["content-type"]).toBe("image/png");

    // Expired ads drop out.
    await ctx.prisma.partnerAd.update({ where: { id: ad.body.data.id }, data: { endsAt: new Date(Date.now() - 1000) } });
    expect((await ctx.http.get(`${V}/partner-ads`).expect(200)).body.data.find((a: { id: string }) => a.id === ad.body.data.id)).toBeUndefined();
  });
});
