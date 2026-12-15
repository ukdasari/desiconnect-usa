import { EmailService } from "../src/notifications/email.service";
import { ReviewPromptsService } from "../src/booking/review-prompts";
import { zonedToUtc } from "../src/booking/zoned-time";
import { auth, createTestApp, loginDemo, registerUser, type TestContext } from "./helpers";

const V = "/api/v1";
let ctx: TestContext;
let sent: { to: string; subject: string }[] = [];

beforeAll(async () => {
  ctx = await createTestApp();
  jest.spyOn(ctx.app.get(EmailService), "send").mockImplementation(async (m) => void sent.push(m));
});
beforeEach(() => (sent = []));
afterAll(async () => ctx.app.close());

async function hvacListing() {
  const r = await ctx.http.get(`${V}/search`).query({ category: "hvac" }).expect(200);
  return r.body.data[0] as { id: string; slug: string; title: string };
}

describe("time zones", () => {
  it("converts Dallas wall-clock times to UTC across daylight saving", () => {
    expect(zonedToUtc("2026-07-01", "09:00").toISOString()).toBe("2026-07-01T14:00:00.000Z"); // CDT
    expect(zonedToUtc("2026-12-01", "09:00").toISOString()).toBe("2026-12-01T15:00:00.000Z"); // CST
  });
});

describe("messages on a request", () => {
  it("lets the customer and the business go back and forth, notifying the other side", async () => {
    const provider = await loginDemo(ctx, "provider");
    const u = await registerUser(ctx, "Thread Tester");
    const listing = await hvacListing();
    const inq = await ctx.http.post(`${V}/inquiries`).set(auth(u.token)).send({ listingId: listing.id, message: "Can you service a Trane unit this week?", consentToShare: true }).expect(201);
    const id = inq.body.data.id;

    const r1 = await ctx.http.post(`${V}/inquiries/${id}/messages`).set(auth(provider.token)).send({ body: "Yes, Thursday morning works." }).expect(201);
    expect(r1.body.data).toMatchObject({ status: "RESPONDED", messages: [{ fromProvider: true, body: "Yes, Thursday morning works." }] });
    expect(sent.find((m) => m.to === u.email)?.subject).toMatch(/New message about/);

    sent = [];
    const r2 = await ctx.http.post(`${V}/inquiries/${id}/messages`).set(auth(u.token)).send({ body: "Great, 10am please." }).expect(201);
    expect(r2.body.data.messages.map((m: { fromProvider: boolean }) => m.fromProvider)).toEqual([true, false]);
    expect(sent.some((m) => m.subject.startsWith("New message about"))).toBe(true);

    const stranger = await registerUser(ctx);
    await ctx.http.post(`${V}/inquiries/${id}/messages`).set(auth(stranger.token)).send({ body: "hello there" }).expect(404);
    await ctx.http.post(`${V}/inquiries/${id}/messages`).set(auth(u.token)).send({ body: "x" }).expect(400);

    const mine = await ctx.http.get(`${V}/me/inquiries`).set(auth(u.token)).expect(200);
    expect(mine.body.data.find((i: { id: string }) => i.id === id).messages).toHaveLength(2);
  });
});

describe("online booking", () => {
  it("lets a business open hours, a customer book a free slot, and the business confirm it", async () => {
    const provider = await loginDemo(ctx, "provider");
    const listing = await hvacListing();
    await ctx.http.get(`${V}/listings/${listing.id}/slots`).expect(404); // booking is off by default

    const all = { open: "09:00", close: "12:00" };
    const bad = await ctx.http.put(`${V}/provider/booking`).set(auth(provider.token)).send({ bookingEnabled: true, slotMinutes: 60, hours: { mon: { open: "12:00", close: "09:00" } } }).expect(400);
    expect(bad.body.error.details["hours.mon.close"]).toBeTruthy();
    await ctx.http
      .put(`${V}/provider/booking`)
      .set(auth(provider.token))
      .send({ bookingEnabled: true, slotMinutes: 60, hours: { mon: all, tue: all, wed: all, thu: all, fri: all, sat: all, sun: all } })
      .expect(200);

    const slots = await ctx.http.get(`${V}/listings/${listing.id}/slots`).expect(200);
    expect(slots.body.data).toMatchObject({ timezone: "America/Chicago", slotMinutes: 60 });
    const day = slots.body.data.days.find((d: { slots: string[] }) => d.slots.length >= 2);
    expect(day.slots.length).toBeLessThanOrEqual(3);
    const pick = day.slots[0];

    const u = await registerUser(ctx, "Booking Tester");
    const booked = await ctx.http.post(`${V}/appointments`).set(auth(u.token)).send({ listingId: listing.id, startsAt: pick, notes: "AC not cooling" }).expect(201);
    expect(booked.body.data).toMatchObject({ status: "REQUESTED", startsAt: pick, notes: "AC not cooling" });
    expect(sent.find((m) => m.subject.startsWith("New booking request"))).toBeTruthy();

    // The slot is gone, and can't be double-booked.
    const after = await ctx.http.get(`${V}/listings/${listing.id}/slots`).expect(200);
    expect(after.body.data.days.flatMap((d: { slots: string[] }) => d.slots)).not.toContain(pick);
    const other = await registerUser(ctx);
    await ctx.http.post(`${V}/appointments`).set(auth(other.token)).send({ listingId: listing.id, startsAt: pick }).expect(409);
    await ctx.http.post(`${V}/appointments`).set(auth(provider.token)).send({ listingId: listing.id, startsAt: day.slots[1] }).expect(400);

    const list = await ctx.http.get(`${V}/provider/appointments`).set(auth(provider.token)).expect(200);
    expect(list.body.data.find((a: { id: string }) => a.id === booked.body.data.id).requester.email).toBeUndefined();
    await ctx.http.patch(`${V}/appointments/${booked.body.data.id}`).set(auth(u.token)).send({ status: "CONFIRMED" }).expect(403);
    sent = [];
    await ctx.http.patch(`${V}/appointments/${booked.body.data.id}`).set(auth(provider.token)).send({ status: "CONFIRMED" }).expect(200);
    expect(sent.find((m) => m.to === u.email)?.subject).toMatch(/^Booking confirmed/);

    const mine = await ctx.http.get(`${V}/me/appointments`).set(auth(u.token)).expect(200);
    expect(mine.body.data[0]).toMatchObject({ status: "CONFIRMED", provider: { businessName: expect.any(String) } });
    await ctx.http.patch(`${V}/appointments/${booked.body.data.id}`).set(auth(u.token)).send({ status: "CANCELLED" }).expect(200);
    await ctx.http.put(`${V}/provider/booking`).set(auth(provider.token)).send({ bookingEnabled: false, slotMinutes: 30, hours: {} }).expect(200);
  });
});

describe("review requests", () => {
  it("asks once, a few days after a reply, and never after a review", async () => {
    const provider = await loginDemo(ctx, "provider");
    const listing = await hvacListing();
    await ctx.prisma.listing.update({ where: { id: listing.id }, data: { isDemo: false } });
    const u = await registerUser(ctx, "Review Asker");
    const inq = await ctx.http.post(`${V}/inquiries`).set(auth(u.token)).send({ listingId: listing.id, message: "Please quote a new furnace install.", consentToShare: true }).expect(201);
    await ctx.http.patch(`${V}/inquiries/${inq.body.data.id}`).set(auth(provider.token)).send({ providerResponse: "Sure, $3,200 installed." }).expect(200);
    const prompts = ctx.app.get(ReviewPromptsService);

    sent = [];
    await prompts.run();
    expect(sent.find((m) => m.to === u.email)).toBeUndefined(); // too soon

    await ctx.prisma.inquiry.update({ where: { id: inq.body.data.id }, data: { respondedAt: new Date(Date.now() - 4 * 86_400_000) } });
    await prompts.run();
    expect(sent.filter((m) => m.to === u.email).map((m) => m.subject)).toEqual([`How was ${listing.title}?`]);
    await prompts.run();
    expect(sent.filter((m) => m.to === u.email)).toHaveLength(1); // only once

    await ctx.http.post(`${V}/internal/review-prompts`).send({}).expect(403);
    await ctx.prisma.listing.update({ where: { id: listing.id }, data: { isDemo: true } });
  });
});
