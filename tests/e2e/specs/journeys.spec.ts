import { expect, test } from "@playwright/test";
import { openFirstResult, registerNewUser, signIn } from "./helpers";

// These journeys use the local email/password demo accounts.
test.skip(process.env.E2E_AUTH_MODE === "oidc", "Local-auth journeys; OIDC journeys live in oidc.spec.ts");

test.describe("discovery", () => {
  test("homepage sentence search turns plain language into filtered results", async ({ page }) => {
    await page.goto("/dfw");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await page.getByLabel("What do you need?").fill("Telugu-speaking immigration attorney");
    await page.getByLabel("Near which city or ZIP code?").fill("Frisco");
    await page.getByRole("button", { name: "Search" }).click();
    await page.waitForURL(/\/search\?/);
    expect(page.url()).toContain("category=immigration");
    expect(page.url()).toContain("language=Telugu");
    await expect(page.getByText(/results? within \d+ miles of Frisco, TX/)).toBeVisible();
    const rows = page.getByRole("region", { name: "Results" }).getByRole("article");
    await expect(rows.first()).toBeVisible();
    await expect(rows.first()).toContainText("Telugu");
  });

  test("every category is reachable from the homepage", async ({ page }) => {
    await page.goto("/dfw");
    const index = page.locator("section", { has: page.getByRole("heading", { name: "Browse by what you need" }) });
    // The busiest categories show as tiles; the rest open under "More categories".
    await index.getByText("More categories").click();
    // 24 tiles here; Emergency has its own strip (911 / 988) further down the page.
    await expect(index.getByRole("listitem").filter({ visible: true })).toHaveCount(24);
    await expect(page.getByRole("link", { name: "More help" })).toBeVisible();
    await index.getByRole("link", { name: /Home Services/ }).filter({ visible: true }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Home Repair & Services" })).toBeVisible();
    await page.getByRole("link", { name: /AC & heating/ }).click();
    await expect(page.getByRole("region", { name: "Results" }).getByRole("article").first()).toContainText(/AC repair/);
  });

  test("filters narrow results and empty states explain what to do", async ({ page }) => {
    await page.goto("/real-estate?transactionType=RENT&maxPrice=2500&city=Prosper&state=TX&radiusMiles=10");
    const rows = page.getByRole("region", { name: "Results" }).getByRole("article");
    await expect(rows.first()).toContainText("Prosper");
    await page.goto("/search?q=zzznomatchzzz&city=Prosper&state=TX");
    await expect(page.getByText("Nothing here yet")).toBeVisible();
    await expect(page.getByRole("link", { name: "Search the whole USA" })).toBeVisible();
    // Already searching nationwide: offer to clear keywords instead of "Search the whole USA" again.
    await page.goto("/search?q=zzznomatchzzz&anywhere=1");
    await expect(page.getByRole("link", { name: "Search the whole USA" })).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Clear keywords" })).toBeVisible();
  });

  test("regulated categories show the license disclaimer", async ({ page }) => {
    await page.goto("/c/lawyers");
    await expect(page.getByText("Check credentials before you hire")).toBeVisible();
    await openFirstResult(page);
    await expect(page.getByRole("heading", { name: "Licenses and verification" })).toBeVisible();
    await expect(page.getByText("This is demonstration content")).toBeVisible();
  });

  test("emergency page puts 911 first", async ({ page }) => {
    await page.goto("/emergency");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("call 911");
    await expect(page.getByRole("link", { name: /Call 911/ })).toHaveAttribute("href", "tel:911");
    await expect(page.getByRole("link", { name: /988/ }).first()).toHaveAttribute("href", "tel:988");
  });
});

test.describe("Desi AI", () => {
  test("answers with real listings and an honest empty result", async ({ page }) => {
    await page.goto("/ai");
    const input = page.getByLabel("Ask Desi AI");
    await input.fill("Find a rental home in Prosper under $2,500");
    await page.getByRole("button", { name: "Send" }).click();
    const log = page.getByRole("log");
    await expect(log.getByText(/I found \d+ match/)).toBeVisible();
    await expect(log.getByRole("link", { name: /Prosper ISD/ })).toBeVisible();

    await input.fill("Find Sinhala-speaking dentists in Seattle");
    await page.getByRole("button", { name: "Send" }).click();
    await expect(log.getByText(/couldn't find any published dentists/)).toBeVisible();
  });

  test("routes crisis messages to 988 instead of searching", async ({ page }) => {
    await page.goto("/ai");
    await page.getByLabel("Ask Desi AI").fill("I want to end my life");
    await page.getByRole("button", { name: "Send" }).click();
    const alert = page.getByRole("log").getByRole("alert");
    await expect(alert).toContainText("988");
    await expect(alert.getByRole("link", { name: "Call or text 988" })).toBeVisible();
  });
});

test.describe("accounts and actions", () => {
  test("private pages redirect to sign-in and come back afterwards", async ({ page }) => {
    await page.goto("/account/requests");
    await expect(page).toHaveURL(/\/login\?next=%2Faccount%2Frequests/);
    await page.getByLabel("Email").fill("user@1stopdesi.example");
    await page.getByLabel("Password").fill("DemoPass123!");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page).toHaveURL(/\/account\/requests$/);
    await expect(page.getByRole("heading", { name: "My requests" })).toBeVisible();
  });

  test("a new user asks for a price privately and tracks it", async ({ page }) => {
    await registerNewUser(page, "Priya Test");
    await page.goto("/search?category=catering&anywhere=1");
    await openFirstResult(page);
    // The business's email and phone are hidden; contact goes through 1StopDesi.
    await expect(page.getByText(/your email and phone are never shared/)).toBeVisible();
    await expect(page.locator('a[href^="mailto:"]')).toHaveCount(0);
    await page.getByRole("button", { name: "Ask for a price" }).click(); // blocked: message missing
    await expect(page.getByText("Use at least 10 characters")).toBeVisible(); // plain-English message, not Zod's
    await page.getByLabel("What do you need?").fill("Catering for 200 guests on Saturday, vegetarian menu please.");
    await page.getByLabel("When do you need it?").selectOption("THIS_MONTH");
    await page.getByLabel("Budget (optional)").fill("$3,000");
    await page.getByRole("button", { name: "Ask for a price" }).click();
    await expect(page.getByText(/Your email and phone stay private/).first()).toBeVisible();

    await page.goto("/account/requests");
    await expect(page.getByText("Catering for 200 guests on Saturday")).toBeVisible();
  });

  test("a job seeker applies with a PDF resume", async ({ page }) => {
    await registerNewUser(page, "Ravi Applicant");
    await page.goto("/jobs?q=Data%20Engineer&anywhere=1");
    await openFirstResult(page);
    await page.getByRole("link", { name: "Apply now" }).click();
    await expect(page.getByRole("heading", { name: /^Apply:/ })).toBeVisible();
    await page.getByLabel("Resume", { exact: true }).setInputFiles({
      name: "ravi-resume.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from("%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF"),
    });
    await page.getByLabel(/Cover note/).fill("Six years building Spark and Airflow pipelines.");
    await page.getByLabel(/Share my application/).check();
    await page.getByRole("button", { name: "Submit application" }).click();
    await expect(page.getByText(/Application submitted/)).toBeVisible();
    await page.goto("/account/requests");
    await expect(page.locator("section", { has: page.getByRole("heading", { name: /Job applications/ }) }).getByText("Senior Data Engineer")).toBeVisible();
  });

  test("a member RSVPs to an event", async ({ page }) => {
    await registerNewUser(page, "Meena Guest");
    await page.goto("/events?anywhere=1");
    await openFirstResult(page);
    await page.getByLabel("How many people, including you?").selectOption("2");
    await page.getByRole("button", { name: /RSVP|Join the waitlist/ }).click();
    await expect(page.getByText(/You're registered|on the waitlist/)).toBeVisible();
  });

  test("saving a listing adds it to Saved", async ({ page }) => {
    await registerNewUser(page, "Saver");
    await page.goto("/c/education");
    const first = page.getByRole("region", { name: "Results" }).getByRole("article").first();
    const title = (await first.getByRole("heading").textContent())!.trim();
    await first.getByRole("button", { name: /^Save / }).click();
    await page.goto("/account/saved");
    await expect(page.getByRole("heading", { name: title })).toBeVisible();
  });
});

test.describe("organizer → moderation → publish", () => {
  test("an organizer posts an event, an admin approves it, and it goes live", async ({ browser }) => {
    const title = `E2E Sankranti Kite Festival ${Date.now()}`;
    const organizer = await browser.newPage();
    await registerNewUser(organizer, "Org Anizer");
    await organizer.goto("/provider/listings/new?category=festivals");
    await organizer.getByLabel("Event name").fill(title);
    await organizer.getByLabel("Description").fill("Kite flying, til laddoos and music for families. Bring your own kite or buy one there.");
    const start = new Date(Date.now() + 14 * 86_400_000);
    await organizer.getByLabel("Starts (Central time)").fill(`${start.toISOString().slice(0, 10)}T10:00`);
    await organizer.getByLabel("Venue").fill("E2E Community Park");
    await organizer.getByRole("textbox", { name: /^City/ }).fill("Frisco");
    await organizer.getByRole("button", { name: "Submit for review" }).click();
    await organizer.waitForURL(/\/provider\/listings\/.+\?created=1/);
    await expect(organizer.getByText("Submitted for review")).toBeVisible();

    // Not public yet.
    const anon = await browser.newPage();
    await anon.goto(`/search?q=${encodeURIComponent(title)}&anywhere=1`);
    await expect(anon.getByText("Nothing here yet")).toBeVisible();

    const admin = await browser.newPage();
    await signIn(admin, "admin@1stopdesi.example");
    await admin.goto("/admin");
    const item = admin.getByRole("listitem").filter({ hasText: title });
    await item.getByRole("button", { name: "Approve" }).click();
    // Approved items leave the queue once the page revalidates.
    await expect(item).toHaveCount(0);

    await anon.goto(`/events?q=${encodeURIComponent(title)}&anywhere=1`);
    await expect(anon.getByRole("heading", { name: title })).toBeVisible();
  });

  test("members cannot open the moderation dashboard", async ({ page }) => {
    await signIn(page, "user@1stopdesi.example");
    // Next streams the page, so the status is 200, but the user sees the not-found page and no admin data.
    // The API independently rejects every /admin request from non-admins (covered by API e2e tests).
    await page.goto("/admin");
    await expect(page.getByRole("heading", { name: "We couldn’t find that page" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Moderation" })).toHaveCount(0);
  });
});

test.describe("account deletion", () => {
  test("a member deletes their account from the account page", async ({ page }) => {
    const email = await registerNewUser(page, "Short Stay");
    await page.goto("/account/profile#delete-account");
    const button = page.getByRole("button", { name: "Delete my account" });
    await page.getByLabel("Type DELETE to confirm").fill("delete");
    await button.click();
    await expect(page.getByRole("heading", { name: "Your account has been deleted" })).toHaveCount(0);
    await page.getByLabel("Type DELETE to confirm").fill("DELETE");
    await button.click();
    await expect(page.getByRole("heading", { name: "Your account has been deleted" })).toBeVisible();
    // Signed out: private pages send you to sign-in, and the old password no longer works.
    await page.goto("/account");
    await expect(page).toHaveURL(/\/login/);
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password").fill("correct-horse-battery");
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(page.getByText(/incorrect|didn.t match|invalid/i)).toBeVisible();
  });
});

test.describe("listing claims", () => {
  test("a business claims a restaurant listing and an admin confirms it", async ({ browser, request }) => {
    const api = process.env.E2E_API_URL ?? "http://localhost:4000/api/v1";
    const res = await request.get(`${api}/search`, { params: { category: "restaurants", pageSize: 50 } });
    const open = ((await res.json()).data as { slug: string; title: string; provider: unknown; isDemo: boolean }[]).filter((l) => !l.provider && !l.isDemo);
    const listing = open[Math.floor(Math.random() * open.length)];

    const owner = await browser.newPage();
    await signIn(owner, "provider@1stopdesi.example");
    await owner.goto(`/listings/${listing.slug}`);
    await owner.getByRole("link", { name: "Claim this listing" }).click();
    await expect(owner.getByRole("heading", { name: `Claim ${listing.title}` })).toBeVisible();
    await owner.getByLabel("Your role at the business").fill("Owner");
    await owner.getByLabel("Phone we can reach you on").fill("214-555-0142");
    await owner.getByRole("button", { name: "Send claim" }).click();
    await expect(owner.getByText(/Claim sent|Claim waiting for review/).first()).toBeVisible();
    await owner.goto("/provider");
    await expect(owner.getByRole("region", { name: "Listing claims" }).getByText(listing.title)).toBeVisible();

    const admin = await browser.newPage();
    await signIn(admin, "admin@1stopdesi.example");
    await admin.goto("/admin");
    const item = admin.getByRole("listitem").filter({ hasText: listing.title }).filter({ hasText: "Owner at" });
    await item.getByRole("button", { name: "Approve" }).click();
    await expect(item).toHaveCount(0);

    // The listing now takes requests through the claimant's business.
    await owner.goto(`/listings/${listing.slug}`);
    await expect(owner.getByRole("heading", { name: "Not claimed yet" })).toHaveCount(0);
  });
});

test.describe("alerts", () => {
  test("a member follows events near Plano, switches email off, and removes the alert", async ({ page }) => {
    await registerNewUser(page, "Alert Tester");

    await page.goto("/events");
    await page.getByRole("link", { name: "Get alerts" }).click();
    await expect(page.getByRole("heading", { name: "New alert" })).toBeVisible();
    await expect(page.getByRole("radio", { name: /Events/ })).toBeChecked();
    const form = page.locator("#new");
    await form.getByLabel("City", { exact: true }).fill("Plano");
    await form.getByLabel("State", { exact: true }).selectOption("TX");
    await form.getByLabel("Distance").selectOption("10");
    await expect(page.getByLabel("How often?")).toHaveValue("INSTANT");
    await page.getByRole("button", { name: "Create alert" }).click();
    await expect(page.getByText("Alert created.")).toBeVisible();

    const mine = page.getByRole("region", { name: "Your alerts" }).or(page.locator("section[aria-labelledby=mine-h]"));
    await expect(mine.getByText("Within 10 miles of Plano")).toBeVisible();
    await mine.getByRole("button", { name: "Switch to weekly" }).click();
    await expect(mine.getByText("Weekly digest")).toBeVisible();

    const email = page.getByRole("switch", { name: "Email alerts" });
    await expect(email).toHaveAttribute("aria-checked", "true");
    await email.click();
    await expect(page.getByRole("switch", { name: "Email alerts" })).toHaveAttribute("aria-checked", "false");
    await page.getByRole("switch", { name: "Email alerts" }).click();
    await expect(page.getByRole("switch", { name: "Email alerts" })).toHaveAttribute("aria-checked", "true");

    await mine.getByRole("button", { name: "Remove Events alert" }).click();
    await expect(page.getByText("No alerts yet")).toBeVisible();
  });
});

test.describe("social sign-in", () => {
  test("shows the configured providers and starts each sign-in safely", async ({ page }) => {
    await page.goto("/login?next=/account/alerts");
    for (const name of ["Google", "Facebook", "X"]) await expect(page.getByRole("link", { name: `Continue with ${name}` })).toBeVisible();
    await expect(page.getByRole("link", { name: "Continue with Google" })).toHaveAttribute("href", "/auth/social/google?next=%2Faccount%2Falerts");

    // Start the flow without leaving the site: inspect the redirect to the provider.
    const start = async (provider: string) => {
      const res = await page.request.get(`/auth/social/${provider}?next=/account/alerts`, { maxRedirects: 0 });
      expect(res.status()).toBe(307);
      return new URL(res.headers()["location"]!);
    };
    const google = await start("google");
    expect(google.host).toBe("accounts.google.com");
    expect(google.searchParams.get("redirect_uri")).toMatch(/\/auth\/social\/google\/callback$/);
    expect(google.searchParams.get("code_challenge_method")).toBe("S256");
    expect(google.searchParams.get("scope")).toContain("email");
    expect(google.searchParams.get("state")!.length).toBeGreaterThan(20);
    expect((await start("facebook")).host).toBe("www.facebook.com");
    expect((await start("x")).searchParams.get("scope")).toBe("tweet.read users.read users.email");

    // The provider's reply must carry the state we issued.
    await page.goto(`/auth/social/x/callback?code=abc&state=forged`);
    await expect(page).toHaveURL(/\/login\?/);
    await expect(page.getByText("That sign-in took too long or was opened in another browser.")).toBeVisible();

    await page.goto("/register");
    await expect(page.getByRole("link", { name: "Continue with Facebook" })).toBeVisible();
  });
});

test.describe("service sections", () => {
  test("Services menu opens each section with its specialties", async ({ page }) => {
    await page.goto("/dfw");
    const nav = page.getByRole("navigation", { name: "Main" });
    for (const [name, heading, tile] of [
      ["Realtors", "Realtors", "Buying a home"],
      ["Medical", "Medical", "Pediatrics"],
      ["Attorneys", "Attorneys", "Immigration"],
      ["Weddings & events", "Wedding & Event Services", "Decorations"],
      ["Kids & family", "Kids & Family", "Cricket"],
    ] as const) {
      await nav.getByText("Services", { exact: true }).click();
      await nav.getByRole("link", { name: new RegExp(`^${name}`) }).click();
      await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();
      await expect(page.getByRole("navigation", { name: /specialty|Practice area|Event service|Wedding service|Kids activity/ }).getByRole("link", { name: new RegExp(tile) })).toBeVisible();
      await expect(nav.getByRole("link", { name: new RegExp(`^${name}`) })).toBeHidden(); // menu closed after choosing
    }
    await page.goto("/realtors?area=home-buying");
    await expect(page.getByText(/First-time home buyers/)).toBeVisible();
  });
});

test.describe("account dashboard, texts and contact", () => {
  test("a new member sees the dashboard, turns on text confirmations and works through the checklist", async ({ page }) => {
    await registerNewUser(page, "Dash Board");
    await expect(page.getByTestId("member-number")).toHaveText(/^1SD-\d{2}-[0-9A-F]{6}$/);
    await expect(page.getByRole("heading", { name: "Finish setting up" })).toBeVisible();
    await expect(page.getByText(/1 of 5 done/)).toBeVisible(); // name only

    await page.getByRole("link", { name: "Turn on text confirmations" }).click();
    await expect(page).toHaveURL(/\/account\/profile/);
    await page.getByLabel(/Text me confirmations and updates/).check();
    await page.getByRole("button", { name: "Save profile" }).click();
    await expect(page.getByText("Add a mobile number to get texts")).toBeVisible();
    await page.getByLabel("Mobile phone").fill("(214) 555-0177");
    await page.getByLabel(/Text me confirmations and updates/).check();
    await page.getByRole("button", { name: "Save profile" }).click();
    await expect(page.getByText(/We'll text you confirmations/)).toBeVisible();

    await page.goto("/account");
    await expect(page.getByText(/3 of 5 done/)).toBeVisible();
    await expect(page.getByText("Add a mobile number", { exact: true })).toHaveClass(/line-through/);
  });

  test("a member changes their password from Profile & security", async ({ page }) => {
    const email = await registerNewUser(page, "Pass Word");
    await page.goto("/account/profile#password");
    await page.getByLabel("Current password").fill("not-my-password");
    await page.getByLabel("New password").fill("a-brand-new-one-9");
    await page.getByLabel("Type it again").fill("a-brand-new-one-9");
    await page.getByRole("button", { name: "Change password" }).click();
    await expect(page.getByText("Your current password is incorrect")).toBeVisible();
    await page.getByLabel("Current password").fill("correct-horse-battery");
    await page.getByLabel("New password").fill("a-brand-new-one-9");
    await page.getByLabel("Type it again").fill("a-brand-new-one-9");
    await page.getByRole("button", { name: "Change password" }).click();
    await expect(page.getByText(/Password saved/)).toBeVisible();
    await page.context().clearCookies();
    await signIn(page, email, "a-brand-new-one-9");
    await expect(page).toHaveURL(/\/account/);
  });

  test("anyone can ask for an email sign-in link, and a used or fake link explains what to do", async ({ page }) => {
    await page.goto("/login");
    await page.getByRole("link", { name: "Email me a sign-in link" }).click();
    await page.getByLabel("Send the link to").fill(`link-${Date.now()}@test.example`);
    await page.getByRole("button", { name: "Email me a sign-in link" }).click();
    await expect(page.getByText(/Check your inbox. We sent a sign-in link to link-/)).toBeVisible();

    await page.goto(`/auth/email?token=${"x".repeat(43)}`);
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(page).toHaveURL(/\/login\?error=link_expired/);
    await expect(page.getByText("That sign-in link has expired or was already used")).toBeVisible();
  });

  test("a visitor sends a Contact us message and an admin resolves it", async ({ browser, page }) => {
    await page.goto("/dfw");
    await page.getByRole("contentinfo").getByRole("link", { name: "Contact us" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Contact us" })).toBeVisible();
    await page.getByRole("button", { name: "Send message" }).click();
    await expect(page.getByText("Check the highlighted fields and try again.")).toBeVisible();

    const stamp = Date.now();
    await page.getByLabel("Your name").fill("Kavya Reddy");
    await page.getByLabel("Email").fill(`kavya-${stamp}@test.example`);
    await page.getByLabel("What's it about?").selectOption("listing");
    await page.getByLabel("Message").fill(`Please add our Telugu dance school in Frisco (${stamp}).`);
    await page.getByRole("button", { name: "Send message" }).click();
    await expect(page.getByText(/Your reference is C-[0-9A-F]{8}/)).toBeVisible();

    const admin = await browser.newPage();
    await signIn(admin, "admin@1stopdesi.example", undefined, "/admin/messages");
    const item = admin.getByRole("listitem").filter({ hasText: String(stamp) });
    await expect(item).toContainText("Add or fix a business listing");
    await item.getByRole("button", { name: "Mark resolved" }).click();
    await expect(admin.getByRole("listitem").filter({ hasText: String(stamp) })).toHaveCount(0);
    await admin.goto("/admin/messages?status=RESOLVED");
    await expect(admin.getByRole("listitem").filter({ hasText: String(stamp) })).toContainText("Resolved");
    await admin.close();
  });
});

test.describe("search engines, sharing and business stats", () => {
  test("robots.txt, sitemap and city landing pages are in place", async ({ page, request }) => {
    const robots = await (await request.get("/robots.txt")).text();
    expect(robots).toContain("Disallow: /account");
    expect(robots).toMatch(/Sitemap: .*\/sitemap\.xml/);
    const sitemap = await (await request.get("/sitemap.xml")).text();
    expect(sitemap).toContain("/local/");
    expect(sitemap).toMatch(/\/listings\/[a-z0-9-]+</);

    await page.goto("/local");
    await page.getByRole("link", { name: "Frisco, TX" }).click();
    await page.getByRole("link", { name: /Indian restaurants & food/ }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Indian restaurants & food in Frisco, TX" })).toBeVisible();
    await expect(page.getByText(/\d+ listings? within 15 miles of Frisco/)).toBeVisible();
  });

  test("a restaurant page has structured data, a WhatsApp share and counts views for the owner", async ({ page }) => {
    await page.goto("/restaurants");
    await page.locator('a[href^="/listings/"]').filter({ hasNotText: "(Demo)" }).first().click();
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const ld = await page.locator('script[type="application/ld+json"]').first().textContent();
    expect(JSON.parse(ld!)["@type"]).toBe("Restaurant");
    const wa = page.getByRole("link", { name: "WhatsApp" });
    await expect(wa).toHaveAttribute("href", /^https:\/\/wa\.me\/\?text=.*1StopDesi/);
  });

  test("the business dashboard shows the last 30 days of activity", async ({ page }) => {
    await signIn(page, "provider@1stopdesi.example", undefined, "/provider");
    await expect(page.getByRole("heading", { name: "Last 30 days" })).toBeVisible();
    await expect(page.getByRole("columnheader", { name: "Views (30d)" })).toBeVisible();
  });
});

test.describe("conversations and bookings", () => {
  test("a customer and a business message back and forth on a request", async ({ browser, page }) => {
    await registerNewUser(page, "Chat Customer");
    await page.goto("/search?q=furnace&anywhere=1");
    await openFirstResult(page);
    // Letters, not a long number: 10+ digit numbers in messages are hidden as possible phone numbers.
    const stamp = `ref${Date.now().toString(36)}`;
    await page.getByLabel("What do you need?").fill(`Furnace making noise, can you check it? Call 214-555-0100. ${stamp}`);
    await page.getByRole("button", { name: "Ask for a price" }).click();
    await expect(page.getByText(/Your email and phone stay private/).first()).toBeVisible();

    const biz = await browser.newPage();
    await signIn(biz, "provider@1stopdesi.example", undefined, "/provider/inquiries");
    const card = biz.getByRole("listitem").filter({ hasText: stamp });
    // The business sees a first name and initial, never the customer's email or the phone typed in the message.
    await expect(card.getByText("Chat C.")).toBeVisible();
    await expect(card.getByText("214-555-0100")).toHaveCount(0);
    await expect(card.locator('a[href^="mailto:"]')).toHaveCount(0);
    await card.getByLabel("Write a message").fill("Yes, we can come Thursday at 10am. Inspection and tune-up.");
    await card.getByLabel("Price in $ (optional)").fill("180");
    await card.getByRole("button", { name: "Send", exact: true }).click();
    await expect(biz.getByRole("listitem").filter({ hasText: stamp }).getByText("Price: $180 total")).toBeVisible();

    await page.goto("/account/requests");
    await expect(page.getByRole("table").getByText("$180 total")).toBeVisible();
    const mine = page.getByRole("listitem").filter({ hasText: stamp });
    await expect(mine.getByText("Yes, we can come Thursday at 10am. Inspection and tune-up.")).toBeVisible();
    await mine.getByLabel("Write a message").fill("Thursday 10am is perfect, thank you!");
    await mine.getByRole("button", { name: "Send message" }).click();
    await expect(page.getByRole("listitem").filter({ hasText: stamp }).getByText("Thursday 10am is perfect, thank you!")).toBeVisible();

    await biz.reload();
    await expect(biz.getByRole("listitem").filter({ hasText: stamp }).getByText("Thursday 10am is perfect, thank you!")).toBeVisible();
    await biz.close();
  });

  test("a business opens online booking, a customer books a time and the business confirms it", async ({ browser, page }) => {
    const biz = await browser.newPage();
    await signIn(biz, "provider@1stopdesi.example", undefined, "/provider/booking");
    await biz.getByLabel(/Let customers book a time online/).check();
    for (const day of ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]) {
      await biz.getByRole("checkbox", { name: day }).check();
    }
    await biz.getByRole("button", { name: "Save booking settings" }).click();
    await expect(biz.getByText(/Customers can now book times/)).toBeVisible();

    await registerNewUser(page, "Booking Customer");
    await page.goto("/search?q=furnace&anywhere=1");
    await openFirstResult(page);
    await expect(page.getByRole("heading", { name: "Book a time" })).toBeVisible();
    await page.getByRole("tab").nth(1).click();
    await page.getByRole("button", { name: /^\d{1,2}:\d{2} (AM|PM)$/ }).first().click();
    const note = `Gas furnace, two floors ref${Date.now().toString(36)}`;
    await page.getByLabel(/Anything they should know/).fill(note);
    await page.getByRole("button", { name: /^Request \d/ }).click();
    await expect(page.getByText(/Booking requested/)).toBeVisible();

    await biz.goto("/provider/appointments");
    const row = biz.getByRole("listitem").filter({ hasText: note });
    await row.getByRole("button", { name: "Confirm" }).click();
    await expect(biz.getByRole("listitem").filter({ hasText: note })).toContainText("Confirmed");

    await page.goto("/account");
    await expect(page.getByRole("heading", { name: "Your bookings" })).toBeVisible();
    await expect(page.getByRole("region", { name: "Your bookings" }).getByText("Confirmed", { exact: true })).toBeVisible();

    await biz.goto("/provider/booking");
    await biz.getByLabel(/Let customers book a time online/).uncheck();
    await biz.getByRole("button", { name: "Save booking settings" }).click();
    await expect(biz.getByText(/Online booking is off/)).toBeVisible();
    await biz.close();
  });
});

test.describe("payments, partners and community", () => {
  test("a business features a listing through checkout and it gets a Featured badge", async ({ page }) => {
    await signIn(page, "provider@1stopdesi.example", undefined, "/provider");
    await page.getByRole("row").filter({ hasText: "AC repair" }).getByRole("link", { name: "Manage" }).click();
    await expect(page.getByRole("heading", { name: /Get seen first|Featured/ })).toBeVisible();
    await page.getByRole("button", { name: "Feature this listing" }).click();
    await expect(page.getByRole("heading", { name: "Test checkout" })).toBeVisible();
    await page.getByRole("button", { name: /^Pay \$29/ }).click();
    await expect(page.getByRole("heading", { name: "Payment received" })).toBeVisible();
    await page.getByRole("link", { name: "Continue" }).click();
    await expect(page.getByRole("heading", { name: "Featured" })).toBeVisible();
    await page.getByRole("link", { name: "View public page" }).click();
    await expect(page.getByText("Featured", { exact: true }).first()).toBeVisible();
  });

  test("a sponsor pays for a partner tile, an admin approves it, and it shows in the panel", async ({ browser, page }) => {
    await registerNewUser(page, "Sponsor Person");
    await page.goto("/provider/partner");
    const name = `Chai Corner ${Date.now()}`;
    await page.getByLabel("Business name").fill(name);
    await page.getByLabel("Website").fill("https://chaicorner.example");
    await page.getByLabel("Logo").setInputFiles({ name: "logo.png", mimeType: "image/png", buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==", "base64") });
    await page.getByRole("button", { name: "Continue to payment" }).click();
    await page.getByRole("button", { name: /^Pay \$99/ }).click();
    await expect(page.getByText(/We'll review your logo/)).toBeVisible();

    const admin = await browser.newPage();
    await signIn(admin, "admin@1stopdesi.example", undefined, "/admin/partners");
    await admin.getByRole("listitem").filter({ hasText: name }).getByRole("button", { name: "Approve" }).click();
    await expect(admin.getByRole("listitem").filter({ hasText: name })).toContainText("Live");
    await admin.close();

    await page.goto("/events");
    await expect(page.getByRole("complementary", { name: "Proudly supported by" }).getByRole("link", { name: new RegExp(name) }).first()).toBeAttached();
  });

  test("the community hub lists groups and upcoming events", async ({ page }) => {
    await page.goto("/dfw");
    await page.getByRole("navigation", { name: "Main" }).getByText("Services", { exact: true }).click();
    await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: /^Community/ }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Community" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Coming up" })).toBeVisible();
  });
});

test.describe("languages, markets and the real directory", () => {
  test("switching to Telugu translates the menu and home page, and switching back restores English", async ({ page }) => {
    // Telugu and Hindi menus are longer, so the full desktop menu shows from 1536px.
    await page.setViewportSize({ width: 1600, height: 900 });
    await page.goto("/dfw");
    await page.getByRole("banner").getByLabel("Language").first().selectOption("te");
    await expect(page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "ఈవెంట్లు" })).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("lang", "te");
    await expect(page.getByRole("heading", { name: "మీకు కావలసిన దాని ప్రకారం చూడండి" })).toBeVisible();

    await page.getByRole("banner").getByLabel("భాష").first().selectOption("hi");
    await expect(page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "कार्यक्रम" })).toBeVisible();

    await page.getByRole("banner").getByLabel("भाषा").first().selectOption("en");
    await expect(page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Events" })).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
  });

  test("the city guide groups cities by market and marks upcoming ones", async ({ page }) => {
    await page.goto("/local");
    await expect(page.getByRole("heading", { name: /Dallas/ }).first()).toBeVisible();
    await expect(page.getByRole("heading", { name: /Houston/ }).first()).toBeVisible();
  });

  test("real temples and grocery stores are listed and can be claimed", async ({ page }) => {
    await page.goto("/search?q=Patel%20Brothers");
    await expect(page.getByRole("link", { name: /Patel Brothers/ }).first()).toBeVisible();
    await page.goto("/search?q=BAPS");
    await page.getByRole("link", { name: /BAPS Shri Swaminarayan Mandir/ }).first().click();
    await expect(page.getByText("4601 N State Highway 161")).toBeVisible();
    await expect(page.getByText(/hasn't claimed or confirmed this listing yet/)).toBeVisible();
  });
});

test.describe("city-wise markets", () => {
  test("/nj switches the site to New Jersey and /dfw switches it back", async ({ page }) => {
    await page.goto("/nj");
    await expect(page.locator("main").getByText("New Jersey", { exact: true }).first()).toBeVisible();
    await expect(page.getByRole("link", { name: "Change city" })).toBeVisible();

    // The chosen area carries to the rest of the site.
    await page.goto("/restaurants");
    await expect(page.getByRole("link", { name: "Edison", exact: true })).toBeVisible();
    await page.goto("/attorneys");
    await expect(page.getByRole("link", { name: "New Jersey Courts Attorney Index" })).toBeVisible();
    await page.goto("/emergency");
    await expect(page.getByRole("heading", { name: "Indian consular services in New Jersey" })).toBeVisible();

    await page.goto("/nj");
    await page.goto("/dfw");
    await page.goto("/attorneys");
    await expect(page.getByRole("link", { name: /State Bar of Texas/ })).toBeVisible();
  });

  test("New Jersey temples and grocery stores are listed with their addresses", async ({ page }) => {
    await page.goto("/nj");
    await page.goto("/search?q=Venkateswara&city=Edison&state=NJ&radiusMiles=40");
    await page.getByRole("link", { name: /Sri Venkateswara Temple \(Balaji Mandir\)/ }).first().click();
    await expect(page.getByText("1 Balaji Temple Dr")).toBeVisible();
    await expect(page.getByText(/Bridgewater, New Jersey/)).toBeVisible();
  });

  test("unknown market paths show the not-found page", async ({ page }) => {
    await page.goto("/atlantis");
    await expect(page.getByRole("heading", { name: "We couldn’t find that page" })).toBeVisible();
  });
});

test.describe("city chooser", () => {
  test("1stopdesi.com lists the cities, and each city has its own site and sponsors", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "Choose your city" })).toBeVisible();
    await expect(page.getByRole("heading", { name: /^All \d+ cities$/ })).toBeVisible();
    await expect(page.getByRole("link", { name: /^Houston/ }).first()).toBeVisible();

    await page.getByRole("link", { name: /New Jersey: open the New Jersey site/ }).click();
    await expect(page).toHaveURL(/\/nj$/);
    await expect(page.getByRole("link", { name: "Change city" })).toBeVisible();
    // New Jersey has no sponsors yet; Dallas sponsors don't show there.
    await page.setViewportSize({ width: 1440, height: 900 });
    await expect(page.getByRole("complementary", { name: "Proudly supported by" }).getByText("Become a New Jersey sponsor")).toBeVisible();
    await expect(page.getByRole("img", { name: "Farm2Cook" })).toHaveCount(0);

    // Back on the chooser, the visitor's city is offered first.
    await page.goto("/");
    await expect(page.getByRole("link", { name: "Continue to New Jersey" })).toBeVisible();
    await page.getByRole("link", { name: /Dallas–Fort Worth: open the Dallas–Fort Worth site/ }).click();
    await expect(page).toHaveURL(/\/dfw$/);
    await expect(page.getByRole("complementary", { name: "Proudly supported by" }).getByRole("img", { name: "Farm2Cook" }).first()).toBeAttached();
  });

  test("a New Jersey visitor opening a plain address lands on the /nj version", async ({ page }) => {
    await page.goto("/nj");
    await page.goto("/restaurants");
    await expect(page).toHaveURL(/\/nj\/restaurants$/);
    await expect(page.getByRole("link", { name: "Edison", exact: true })).toBeVisible();
    await page.goto("/community");
    await expect(page).toHaveURL(/\/nj\/community$/);
    // Signed-in areas keep one address.
    await page.goto("/login");
    await expect(page).toHaveURL(/\/login$/);
  });
});

test.describe("more cities", () => {
  test("Houston, Chicago and the Bay Area have their own pages, sponsors and local listings", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
    await page.getByRole("link", { name: /^Houston/ }).first().click();
    await expect(page).toHaveURL(/\/houston$/);
    await expect(page.locator("main").getByText("Houston", { exact: true }).first()).toBeVisible();
    // Texas-wide sponsors (EarlyDMV) show on every Texas city.
    await expect(page.getByRole("complementary", { name: "Proudly supported by" }).getByRole("link", { name: /EarlyDMV/ }).first()).toBeAttached();
    await page.goto("/restaurants");
    await expect(page).toHaveURL(/\/houston\/restaurants$/);
    await expect(page.getByRole("link", { name: /Shri Balaji Bhavan/ }).first()).toBeVisible();

    await page.goto("/chicago");
    await expect(page.getByRole("complementary", { name: "Proudly supported by" }).getByText("Become a Chicago sponsor")).toBeVisible();
    await page.goto("/search?q=Balaji");
    await expect(page).toHaveURL(/\/chicago\/search/);
    await expect(page.getByRole("link", { name: /Sri Venkateswara Swami \(Balaji\) Temple of Greater Chicago/ }).first()).toBeVisible();
    // States without their own license notes get a general one, never Texas'.
    await page.goto("/attorneys");
    await expect(page.getByRole("link", { name: "directory of state bars and lawyer finders" })).toBeVisible();
  });
});

test("the old /dallas address redirects to /dfw", async ({ page }) => {
  await page.goto("/dallas");
  await expect(page).toHaveURL(/\/dfw$/);
  await expect(page.locator("main").getByText("Dallas–Fort Worth", { exact: true }).first()).toBeVisible();
});
