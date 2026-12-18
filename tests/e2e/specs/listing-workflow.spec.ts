import { expect, test } from "@playwright/test";
import { registerNewUser, signIn } from "./helpers";

// A new business signs up, lists a service, an admin approves it, and the public sees it on the portal.
const SHOTS = process.env.WORKFLOW_SHOTS;
const shot = async (page: import("@playwright/test").Page, name: string) => {
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: false });
};

test("a business creates a listing, an admin approves it, and it appears on the portal", async ({ browser }) => {
  test.setTimeout(180_000);
  const stamp = Date.now();
  const business = `Prosper Cricket Academy ${stamp}`;
  const title = `Weekend youth cricket coaching ${stamp}`;

  // 1. Sign up and create a business profile.
  const owner = await browser.newPage();
  await registerNewUser(owner, "Ravi Owner");
  await owner.goto("/provider/onboarding");
  await owner.getByLabel("Business name").fill(business);
  await owner.getByLabel("What you do").fill("Youth cricket coaching for ages 6 to 16 in Prosper and Frisco, with weekend batches.");
  await owner.locator('input[name="categorySlugs"][value="kids"]').check();
  await owner.getByLabel("Business phone").fill("(469) 555-0142");
  await owner.locator("#ob-city").fill("Prosper");
  await owner.locator("#ob-zip").fill("75078");
  await shot(owner, "01-business-profile-form");
  await owner.getByRole("button", { name: "Create business profile" }).click();
  await owner.waitForURL(/\/provider(\?|$)/);
  await shot(owner, "02-provider-dashboard");

  // 2. Create the listing.
  await owner.goto("/provider/listings/new?category=cricket-academies");
  await owner.getByLabel("Title").fill(title);
  await owner.getByLabel("Description").fill("Batting, bowling and fielding drills every Saturday and Sunday morning, grouped by age and skill.");
  const city = owner.getByRole("textbox", { name: /^City/ });
  if (await city.count()) await city.fill("Prosper");
  await shot(owner, "03-new-listing-form");
  await owner.getByRole("button", { name: "Submit for review" }).click();
  await owner.waitForURL(/\/provider\/listings\/.+\?created=1/);
  await expect(owner.getByText("Submitted for review")).toBeVisible();
  await shot(owner, "04-submitted-for-review");

  // 3. Not public before approval.
  const visitor = await browser.newPage();
  await visitor.goto(`/search?q=${encodeURIComponent(title)}&anywhere=1`);
  await expect(visitor.getByText("Nothing here yet")).toBeVisible();
  await shot(visitor, "05-not-public-yet");

  // 4. Admin approves the business and the listing.
  const admin = await browser.newPage();
  await signIn(admin, "admin@1stopdesi.example");
  await admin.goto("/admin");
  await shot(admin, "06-admin-queue");
  const listingItem = admin.getByRole("listitem").filter({ hasText: title });
  await expect(listingItem).toBeVisible();
  await listingItem.getByRole("button", { name: "Approve" }).click();
  await expect(listingItem).toHaveCount(0);
  // Also verify the business profile (its card in "Provider profiles").
  const providerItem = admin.getByRole("listitem").filter({ hasText: business }).filter({ hasNotText: title });
  await providerItem.getByRole("button", { name: "Approve" }).click();
  await expect(providerItem).toHaveCount(0);
  await shot(admin, "07-admin-approved");

  // 5. The public finds it: search, the category page, and the listing page.
  await visitor.goto(`/search?q=${encodeURIComponent(title)}&anywhere=1`);
  await expect(visitor.getByRole("heading", { name: title }).first()).toBeVisible();
  await shot(visitor, "08-in-search");
  await visitor.goto(`/c/kids?category=cricket-academies&q=${encodeURIComponent(title)}&anywhere=1`);
  await expect(visitor.getByRole("heading", { name: title }).first()).toBeVisible();
  await shot(visitor, "09-in-category");
  await visitor.getByRole("region", { name: "Results" }).getByRole("heading", { name: title }).first().click();
  await expect(visitor.getByRole("heading", { level: 1, name: title })).toBeVisible();
  await shot(visitor, "10-listing-page");

  // 6. The owner turns on WhatsApp and the button shows on the listing.
  await owner.goto("/provider/whatsapp");
  await owner.getByRole("textbox").first().fill("(469) 555-0142");
  const toggle = owner.getByRole("checkbox");
  if (await toggle.count()) await toggle.first().check();
  await owner.getByRole("button", { name: /Save/ }).click();
  await expect(owner.getByText(/saved|on/i).first()).toBeVisible();
  await visitor.reload();
  await expect(visitor.getByRole("link", { name: /Chat on WhatsApp/ })).toBeVisible();
  await shot(visitor, "11-whatsapp-button");
});
