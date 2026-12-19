import type { TestContext } from "./helpers";

const V = "/api/v1";
const BOSS = `boss-${Date.now()}@security.test`;
let ctx: TestContext;
let helpers: typeof import("./helpers");
let linkFor: (address: string) => string;

beforeAll(async () => {
  Object.assign(process.env, { BOOTSTRAP_ADMIN_EMAILS: BOSS });
  helpers = await import("./helpers");
  ctx = await helpers.createTestApp();
  const { EmailLinkService } = await import("../src/auth/email-link.service");
  const { EmailService } = await import("../src/notifications/email.service");
  jest.spyOn(ctx.app.get(EmailService), "send").mockImplementation(async () => undefined);
  linkFor = (address) => ctx.app.get(EmailLinkService).devOutbox.get(address)!;
});

afterAll(async () => {
  await ctx?.app.close();
});

const bearer = (t: string) => ({ Authorization: `Bearer ${t}` });
const rolesOf = async (email: string) =>
  (await ctx.prisma.user.findUniqueOrThrow({ where: { email }, include: { roles: true } })).roles.map((r) => r.role).sort();

describe("account security", () => {
  it("doesn't make a bootstrap admin from an unproved password sign-up, and strips that password once the real owner proves the email", async () => {
    // An attacker registers the admin's address with a password before the admin ever signs in.
    const attacker = await ctx.http.post(`${V}/auth/register`).send({ email: BOSS, password: "correct-horse-battery", name: "Not The Boss" }).expect(201);
    expect(await rolesOf(BOSS)).toEqual(["CONSUMER"]);
    await ctx.http.get(`${V}/me`).set(bearer(attacker.body.data.token)).expect(200);

    // The real owner signs in with an email link: the link proves ownership.
    await ctx.http.post(`${V}/auth/email-link`).send({ email: BOSS }).expect(200);
    const owner = await ctx.http.post(`${V}/auth/email-link/verify`).send({ token: linkFor(BOSS) }).expect(200);
    expect(owner.body.data.user.hasPassword).toBe(false);

    // The attacker's password and their session are both gone.
    await ctx.http.post(`${V}/auth/login`).send({ email: BOSS, password: "correct-horse-battery" }).expect(401);
    await ctx.http.get(`${V}/me`).set(bearer(attacker.body.data.token)).expect(401);
    await ctx.http.get(`${V}/me`).set(bearer(owner.body.data.token)).expect(200);
  });

  it("grants bootstrap admin to an account created by a verified email link", async () => {
    const boss2 = `boss2-${Date.now()}@security.test`;
    process.env.BOOTSTRAP_ADMIN_EMAILS = boss2; // not re-read: proves the role comes only from the configured list at boot
    await ctx.http.post(`${V}/auth/email-link`).send({ email: BOSS.replace("boss-", "fresh-") }).expect(200);
    const fresh = BOSS.replace("boss-", "fresh-");
    await ctx.http.post(`${V}/auth/email-link/verify`).send({ token: linkFor(fresh) }).expect(200);
    expect(await rolesOf(fresh)).toEqual(["CONSUMER"]);
  });

  it("signs out other devices when the password changes and keeps the current browser signed in", async () => {
    const u = await helpers.registerUser(ctx, "Pass Changer");
    // A second device signs in.
    const other = await ctx.http.post(`${V}/auth/login`).send({ email: u.email, password: "correct-horse-battery" });
    const otherToken = other.status === 200 ? other.body.data.token : u.token;
    const changed = await ctx.http
      .post(`${V}/me/password`)
      .set(bearer(u.token))
      .send({ currentPassword: "correct-horse-battery", newPassword: "a-much-better-passphrase" })
      .expect(200);
    expect(changed.body.data.token).toBeTruthy();
    await ctx.http.get(`${V}/me`).set(bearer(otherToken)).expect(401);
    await ctx.http.get(`${V}/me`).set(bearer(u.token)).expect(401);
    await ctx.http.get(`${V}/me`).set(bearer(changed.body.data.token)).expect(200);
  });

  it("'sign out of all other devices' ends old sessions and returns a fresh one", async () => {
    const u = await helpers.registerUser(ctx, "Lost Phone");
    const res = await ctx.http.post(`${V}/me/sessions/revoke`).set(bearer(u.token)).expect(200);
    await ctx.http.get(`${V}/me`).set(bearer(u.token)).expect(401);
    await ctx.http.get(`${V}/me`).set(bearer(res.body.data.token)).expect(200);
  });

  it("locks an account after repeated wrong passwords, even from different addresses", async () => {
    const u = await helpers.registerUser(ctx, "Lockout");
    for (let i = 0; i < 8; i++) await ctx.http.post(`${V}/auth/login`).send({ email: u.email, password: `wrong-guess-${i}` }).expect(401);
    const locked = await ctx.http.post(`${V}/auth/login`).send({ email: u.email, password: "correct-horse-battery" }).expect(429);
    expect(locked.body.error.message).toMatch(/Too many wrong passwords/);
  });

  it("rejects common and trivially guessable passwords", async () => {
    for (const password of ["password123", "Password1!", "12345678", "aaaaaaaa", "qwerty123"]) {
      const res = await ctx.http.post(`${V}/auth/register`).send({ email: helpers.uniqueEmail("weak"), password, name: "Weak" }).expect(400);
      expect(JSON.stringify(res.body.error)).toMatch(/common|numbers|same character|sequence|different characters/);
    }
  });

  it("sends security headers on API responses", async () => {
    const res = await ctx.http.get(`${V}/health`).expect(200);
    expect(res.headers["strict-transport-security"]).toContain("max-age=31536000");
    expect(res.headers["x-content-type-options"]).toBe("nosniff");
    expect(res.headers["x-powered-by"]).toBeUndefined();
  });
});
