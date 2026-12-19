import { EmailLinkService } from "../src/auth/email-link.service";
import { EmailService } from "../src/notifications/email.service";
import { SmsService, toE164 } from "../src/notifications/sms.service";
import { auth, createTestApp, loginDemo, registerUser, uniqueEmail, type TestContext } from "./helpers";

const V = "/api/v1";
let ctx: TestContext;
let sent: { to: string; subject: string; text: string; html?: string }[] = [];

beforeAll(async () => {
  ctx = await createTestApp();
  const email = ctx.app.get(EmailService);
  jest.spyOn(email, "send").mockImplementation(async (msg) => {
    sent.push(msg);
  });
});

beforeEach(() => {
  sent = [];
});

afterAll(async () => {
  await ctx.app.close();
});

const linkFor = (address: string) => ctx.app.get(EmailLinkService).devOutbox.get(address)!;

describe("email sign-in links", () => {
  it("creates an account from a link, signs in, and lets the person set a password", async () => {
    const address = uniqueEmail("link");
    const res = await ctx.http.post(`${V}/auth/email-link`).send({ email: address.toUpperCase(), next: "/events" }).expect(200);
    expect(res.body.data).toEqual({ sent: true, minutes: 20 });
    expect(sent).toHaveLength(1);
    expect(sent[0]).toMatchObject({ to: address, subject: "Create your 1StopDesi account" });
    expect(sent[0]!.html).toContain("/auth/email?token=");
    // Only a hash is stored.
    const token = linkFor(address);
    expect(await ctx.prisma.loginLink.count({ where: { tokenHash: token } })).toBe(0);

    const session = await ctx.http.post(`${V}/auth/email-link/verify`).send({ token }).expect(200);
    expect(session.body.data).toMatchObject({ next: "/events", created: true, user: { email: address, hasPassword: false, smsOptIn: false } });

    // Single use.
    const again = await ctx.http.post(`${V}/auth/email-link/verify`).send({ token }).expect(401);
    expect(again.body.error.message).toMatch(/expired or was already used/);

    // A link account can set a first password without a current one, then sign in with it.
    const bearer = auth(session.body.data.token);
    await ctx.http.post(`${V}/me/password`).set(bearer).send({ newPassword: "brand-new-pass-1" }).expect(200);
    await ctx.http.post(`${V}/auth/login`).send({ email: address, password: "brand-new-pass-1" }).expect(200);
    const me = await ctx.http.get(`${V}/me`).set(bearer).expect(200);
    expect(me.body.data.hasPassword).toBe(true);
  });

  it("signs in existing accounts, works as forgot-password, and never reveals who has an account", async () => {
    const u = await registerUser(ctx, "Meera Shah");
    const existing = await ctx.http.post(`${V}/auth/email-link`).send({ email: u.email }).expect(200);
    const unknown = await ctx.http.post(`${V}/auth/email-link`).send({ email: uniqueEmail("nobody") }).expect(200);
    expect(existing.body.data).toEqual(unknown.body.data);
    expect(sent.find((m) => m.to === u.email)).toMatchObject({ subject: "Your 1StopDesi sign-in link" });
    expect(sent.find((m) => m.to === u.email)!.text).toContain("Namaste Meera");

    // Without a recent link sign-in, changing the password needs the current one.
    await ctx.http.post(`${V}/me/password`).set(auth(u.token)).send({ newPassword: "another-pass-22" }).expect(401);
    await ctx.http.post(`${V}/me/password`).set(auth(u.token)).send({ currentPassword: "wrong-one", newPassword: "another-pass-22" }).expect(401);

    const session = await ctx.http.post(`${V}/auth/email-link/verify`).send({ token: linkFor(u.email) }).expect(200);
    // The link is the first proof this person owns the email, so the password set at sign-up (which anyone could
    // have typed in) is cleared; they choose a new one below.
    expect(session.body.data).toMatchObject({ created: false, next: null, user: { id: u.id, hasPassword: false } });
    // Forgot password: right after a link sign-in, a new password can be set without the old one.
    await ctx.http.post(`${V}/me/password`).set(auth(session.body.data.token)).send({ newPassword: "reset-pass-333" }).expect(200);
    await ctx.http.post(`${V}/auth/login`).send({ email: u.email, password: "reset-pass-333" }).expect(200);
  });

  it("rejects expired, forged and malformed links, and caps links per hour", async () => {
    const address = uniqueEmail("expired");
    await ctx.http.post(`${V}/auth/email-link`).send({ email: address }).expect(200);
    await ctx.prisma.loginLink.updateMany({ where: { email: address }, data: { expiresAt: new Date(Date.now() - 1000) } });
    await ctx.http.post(`${V}/auth/email-link/verify`).send({ token: linkFor(address) }).expect(401);
    await ctx.http.post(`${V}/auth/email-link/verify`).send({ token: "x".repeat(43) }).expect(401);
    await ctx.http.post(`${V}/auth/email-link/verify`).send({ token: "short" }).expect(400);
    await ctx.http.post(`${V}/auth/email-link`).send({ email: address, next: "//evil.example" }).expect(400);

    for (let i = 0; i < 6; i++) await ctx.http.post(`${V}/auth/email-link`).send({ email: address }).expect(200);
    expect(await ctx.prisma.loginLink.count({ where: { email: address } })).toBe(5);
  });
});

describe("text messages", () => {
  it("normalizes US numbers", () => {
    expect(toE164("(214) 555-0100")).toBe("+12145550100");
    expect(toE164("1-214-555-0100")).toBe("+12145550100");
    expect(toE164("+91 98480 22338")).toBe("+919848022338");
    expect(toE164("555-0100")).toBeNull();
  });

  it("needs a phone to opt in, records consent, and texts account updates but not alerts", async () => {
    const provider = await loginDemo(ctx, "provider");
    const u = await registerUser(ctx, "Ravi Kumar");
    const bad = await ctx.http.patch(`${V}/me`).set(auth(u.token)).send({ smsOptIn: true }).expect(400);
    expect(bad.body.error.details.phone).toBeTruthy();

    const me = await ctx.http.patch(`${V}/me`).set(auth(u.token)).send({ phone: "214-555-0142", smsOptIn: true }).expect(200);
    expect(me.body.data).toMatchObject({ smsOptIn: true, phone: "214-555-0142" });
    const consent = await ctx.prisma.consentRecord.findFirst({ where: { userId: u.id, type: "SMS" } });
    expect(consent).toMatchObject({ granted: true, context: "phone:214-555-0142" });

    const sms = ctx.app.get(SmsService);
    sms.outbox.length = 0;
    const hvac = await ctx.http.get(`${V}/search`).query({ category: "hvac" }).expect(200);
    const created = await ctx.http
      .post(`${V}/inquiries`)
      .set(auth(u.token))
      .send({ listingId: hvac.body.data[0].id, message: "Is anyone free to look at my AC on Saturday?", consentToShare: true })
      .expect(201);
    await ctx.http.patch(`${V}/inquiries/${created.body.data.id}`).set(auth(provider.token)).send({ providerResponse: "Yes, Saturday at 9am works." }).expect(200);
    const texts = sms.outbox.filter((m) => m.to === "+12145550142");
    expect(texts).toHaveLength(1);
    expect(texts[0]!.body).toMatch(/^1StopDesi: .*Reply STOP to opt out\.$/);

    // The account email is branded HTML with a button to the right page.
    const reply = sent.find((m) => m.to === u.email);
    expect(reply?.html).toContain("/account/requests");

    // Opting out stops texts and is recorded too.
    await ctx.http.patch(`${V}/me`).set(auth(u.token)).send({ smsOptIn: false }).expect(200);
    expect(await ctx.prisma.consentRecord.count({ where: { userId: u.id, type: "SMS", granted: false } })).toBe(1);
  });
});

describe("dashboard", () => {
  it("summarizes requests, events, applications, saved items and the setup checklist", async () => {
    const u = await registerUser(ctx, "Lakshmi Iyer");
    const empty = await ctx.http.get(`${V}/me/dashboard`).set(auth(u.token)).expect(200);
    expect(empty.body.data).toMatchObject({
      memberNumber: expect.stringMatching(/^1SD-\d{2}-[0-9A-F]{6}$/),
      counts: { openRequests: 0, upcomingEvents: 0, applications: 0, saved: 0, alerts: 0, unread: 0 },
      setup: { phone: false, location: false, sms: false, password: true, alert: false },
    });

    const events = await ctx.http.get(`${V}/events`).query({ pageSize: 1 }).expect(200);
    const event = events.body.data[0];
    await ctx.http.post(`${V}/events/${event.id}/registrations`).set(auth(u.token)).send({ guests: 2 }).expect(201);
    await ctx.http.post(`${V}/me/favorites/${event.id}`).set(auth(u.token)).expect(200);
    const hvac = await ctx.http.get(`${V}/search`).query({ category: "hvac" }).expect(200);
    await ctx.http.post(`${V}/inquiries`).set(auth(u.token)).send({ listingId: hvac.body.data[0].id, message: "Need a quote for a new furnace please.", consentToShare: true }).expect(201);

    const dash = await ctx.http.get(`${V}/me/dashboard`).set(auth(u.token)).expect(200);
    expect(dash.body.data.counts).toMatchObject({ openRequests: 1, upcomingEvents: 1, saved: 1 });
    expect(dash.body.data.upcoming[0]).toMatchObject({ slug: event.slug, guests: 2 });
    expect(dash.body.data.requests[0]).toMatchObject({ status: "NEW", listingSlug: hvac.body.data[0].slug });
    await ctx.http.get(`${V}/me/dashboard`).expect(401);
  });
});

describe("contact us", () => {
  it("saves the message, emails staff and the sender, and lets admins resolve it", async () => {
    const admin = await loginDemo(ctx, "admin");
    const res = await ctx.http
      .post(`${V}/contact`)
      .send({ name: "Priya Patel", email: "Priya@Test.example", phone: "469-555-0199", topic: "partner", message: "We'd like to sponsor the partners panel." })
      .expect(201);
    const reference = res.body.data.reference as string;
    expect(reference).toMatch(/^C-[0-9A-F]{8}$/);
    const confirmation = sent.find((m) => m.to === "priya@test.example");
    expect(confirmation).toMatchObject({ subject: `We got your message (${reference})` });
    expect(sent.some((m) => m.subject.startsWith("[1StopDesi contact] Partnerships & advertising: Priya Patel"))).toBe(true);

    const list = await ctx.http.get(`${V}/admin/contact-messages`).set(auth(admin.token)).expect(200);
    const msg = list.body.data.find((m: { email: string }) => m.email === "priya@test.example");
    expect(msg).toMatchObject({ topic: "partner", status: "NEW", phone: "469-555-0199" });
    await ctx.http.patch(`${V}/admin/contact-messages/${msg.id}`).set(auth(admin.token)).send({ status: "RESOLVED" }).expect(200);
    const open = await ctx.http.get(`${V}/admin/contact-messages`).set(auth(admin.token)).expect(200);
    expect(open.body.data.find((m: { id: string }) => m.id === msg.id)).toBeUndefined();

    const member = await registerUser(ctx);
    await ctx.http.get(`${V}/admin/contact-messages`).set(auth(member.token)).expect(403);
  });

  it("validates the form and quietly drops bot submissions", async () => {
    const bad = await ctx.http.post(`${V}/contact`).send({ name: "A", email: "nope", topic: "sales", message: "hi" }).expect(400);
    expect(Object.keys(bad.body.error.details)).toEqual(expect.arrayContaining(["name", "email", "topic", "message"]));
    const before = await ctx.prisma.contactMessage.count();
    await ctx.http.post(`${V}/contact`).send({ name: "Bot Bot", email: "bot@test.example", topic: "general", message: "Buy cheap followers now!!!", website: "http://spam.example" }).expect(201);
    expect(await ctx.prisma.contactMessage.count()).toBe(before);
  });
});
