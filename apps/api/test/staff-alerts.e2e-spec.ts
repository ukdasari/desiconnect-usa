import { EmailService } from "../src/notifications/email.service";
import { auth, createTestApp, loginDemo, registerUser, type TestContext } from "./helpers";

const V = "/api/v1";
let ctx: TestContext;
const sent: { to: string; subject: string; text: string }[] = [];

beforeAll(async () => {
  ctx = await createTestApp();
  jest.spyOn(ctx.app.get(EmailService), "send").mockImplementation(async (m) => void sent.push(m as never));
});

afterAll(async () => {
  await ctx.app.close();
});

const settle = () => new Promise((r) => setTimeout(r, 300));

describe("Review-queue alerts to the team", () => {
  it("emails the team for a new business, a new listing and an edited live listing", async () => {
    const u = await registerUser(ctx, "Queue Owner");
    const admin = await loginDemo(ctx, "admin");
    const stamp = Date.now();

    sent.length = 0;
    const p = await ctx.http
      .post(`${V}/providers`)
      .set(auth(u.token))
      .send({ businessName: `Allen Tabla School ${stamp}`, description: "Tabla lessons for kids and adults in Allen and McKinney.", email: "tabla@test.example", phone: "(214) 555-0177", categorySlugs: ["kids"], languages: ["English", "Hindi"], city: "Allen", state: "TX" })
      .expect(201);
    await settle();
    const bizMail = sent.find((m) => m.subject.includes(`New business to verify: Allen Tabla School ${stamp}`));
    expect(bizMail).toBeTruthy();
    expect(bizMail!.text).toContain("/admin");

    sent.length = 0;
    const l = await ctx.http
      .post(`${V}/listings`)
      .set(auth(u.token))
      .send({ categorySlug: "art-classes", title: `Tabla classes ${stamp}`, description: "Beginner and intermediate tabla classes on weekends.", city: "Allen", state: "TX" })
      .expect(201);
    await settle();
    const newMail = sent.find((m) => m.subject === `[1StopDesi] New listing to review: Tabla classes ${stamp}`);
    expect(newMail).toBeTruthy();
    expect(newMail!.text).toContain(`Allen Tabla School ${stamp}`);

    // Drafts don't alert.
    sent.length = 0;
    await ctx.http.post(`${V}/listings`).set(auth(u.token)).send({ categorySlug: "art-classes", title: `Draft ${stamp}`, description: "Not ready yet, still writing this one.", city: "Allen", state: "TX", saveAsDraft: true }).expect(201);
    await settle();
    expect(sent.filter((m) => m.subject.includes(`Draft ${stamp}`))).toHaveLength(0);

    // Editing a live listing sends it back to review and alerts again.
    await ctx.http.post(`${V}/admin/providers/${p.body.data.id}/decision`).set(auth(admin.token)).send({ decision: "APPROVE" }).expect(200);
    await ctx.http.post(`${V}/admin/listings/${l.body.data.id}/approve`).set(auth(admin.token)).send({}).expect(200);
    sent.length = 0;
    await ctx.http.patch(`${V}/listings/${l.body.data.id}`).set(auth(u.token)).send({ description: "Beginner and intermediate tabla classes on weekends, now also on Wednesday evenings." }).expect(200);
    await settle();
    expect(sent.find((m) => m.subject === `[1StopDesi] Edited listing to review: Tabla classes ${stamp}`)).toBeTruthy();
  });
});
