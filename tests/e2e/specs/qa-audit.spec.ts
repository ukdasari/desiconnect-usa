import { expect, test } from "@playwright/test";

// Regression tests for the Dec 26, 2026 production QA audit (BUG-001 to BUG-010).

test.describe("QA audit regressions", () => {
  test("BUG-002: homepage dish search keeps the keyword", async ({ page }) => {
    await page.goto("/dfw");
    await page.getByLabel("What do you need?").fill("biryani");
    await page.getByLabel("Near which city or ZIP code?").fill("75078");
    await page.getByRole("button", { name: "Search" }).click();
    await page.waitForURL(/\/search\?/);
    const url = new URL(page.url());
    expect(url.searchParams.get("q")?.toLowerCase()).toBe("biryani");
    expect(url.searchParams.get("category")).toBe("restaurants");
    expect(url.searchParams.get("zip")).toBe("75078");
  });

  test("BUG-001: refining keywords keeps ZIP, category and radius", async ({ page }) => {
    await page.goto("/search?category=restaurants&zip=75078&radiusMiles=40");
    await page.getByLabel("Keywords").fill("biryani");
    await page.getByRole("button", { name: "Show results" }).click();
    await page.waitForURL(/q=biryani/);
    const url = new URL(page.url());
    expect(url.searchParams.get("zip")).toBe("75078");
    expect(url.searchParams.get("category")).toBe("restaurants");
    expect(url.searchParams.get("radiusMiles")).toBe("40");
  });

  test("BUG-003: event category link keeps its filter", async ({ page }) => {
    await page.goto("/c/events?category=religious");
    await page.waitForURL(/\/events\?category=religious/);
    await expect(page.getByRole("navigation", { name: "Event types" }).getByRole("link", { name: "Religious & Spiritual" })).toHaveAttribute("aria-current", "page");
  });

  test("BUG-004: rental search rejects a return date before the start", async ({ page }) => {
    await page.goto("/rentals?start=2099-01-10&end=2099-01-05");
    await expect(page.getByRole("alert").filter({ hasText: "Check your dates" })).toContainText("return date is before the start date");
  });

  test("BUG-007: a nationwide empty search doesn't offer 'Search the whole USA'", async ({ page }) => {
    await page.goto("/jobs?anywhere=1&q=zzzqxnomatch");
    await expect(page.getByText("Nothing matches anywhere in the USA yet", { exact: false })).toBeVisible();
    await expect(page.getByRole("link", { name: "Search the whole USA" })).toHaveCount(0);
  });

  test("BUG-008: regional pages link within the region", async ({ page }) => {
    await page.goto("/nj/restaurants");
    const hrefs = await page.locator('a[href*="restaurants?"]').evaluateAll((as) => as.map((a) => a.getAttribute("href")));
    expect(hrefs.length).toBeGreaterThan(0);
    for (const h of hrefs) expect(h).toMatch(/^\/nj\/restaurants\?/);
  });

  test("BUG-005/006: Telugu and Hindi translate category names and homepage buttons", async ({ page, context }) => {
    await context.addCookies([{ name: "lang", value: "te", url: "http://localhost:3000" }]);
    await page.goto("/dfw");
    await expect(page.getByText("మరిన్ని వర్గాలు")).toBeVisible();
    await expect(page.getByRole("link", { name: "మీ వ్యాపారాన్ని జోడించండి" })).toBeVisible();
    await context.addCookies([{ name: "lang", value: "hi", url: "http://localhost:3000" }]);
    await page.goto("/dfw");
    await expect(page.getByText("और श्रेणियाँ")).toBeVisible();
  });
});
