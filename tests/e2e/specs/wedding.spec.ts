import { expect, test } from "@playwright/test";
import { signIn } from "./helpers";

test("wedding services page: 12 main categories, all 30 in the list, service and event filters", async ({ page }) => {
  await page.goto("/weddings");
  await expect(page.getByRole("heading", { name: "Wedding & Event Services" })).toBeVisible();
  const nav = page.getByRole("navigation", { name: "Wedding service" });
  for (const name of ["Venues", "Catering", "Decorations", "Photography", "Makeup & Beauty", "Mehendi", "Religious Services", "DJ & Music", "Bridal & Groom Fashion", "Jewelry & Accessories", "Event Rentals", "Transportation"]) {
    await expect(nav.getByRole("link", { name: new RegExp(`^${name.replace(/[&]/g, "\\&")}`) })).toBeVisible();
  }
  await page.getByText("All 30 wedding categories").click();
  await page.getByRole("link", { name: "Baraat Services" }).click();
  await expect(page).toHaveURL(/area=baraat/);
  await expect(page.getByText("Baraat Services: services")).toBeVisible();
  await expect(page.getByRole("link", { name: "Baraat Horses" })).toBeVisible();
  await page.getByRole("link", { name: "Sangeet" }).click();
  await expect(page).toHaveURL(/tag=Sangeet/);
  await expect(page.getByRole("link", { name: "Sangeet" })).toHaveAttribute("aria-current", "true");
});

test("a vendor ticks wedding services on their profile and listing", async ({ page }) => {
  await signIn(page, "provider@1stopdesi.example", undefined, "/provider/services");
  await page.getByLabel("Decorations").check();
  await page.getByLabel("Photo Booths").check();
  await page.getByRole("button", { name: "Save services" }).click();
  await expect(page.getByText(/now shows under \d+ wedding/)).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Photo Booths")).toBeChecked();

  await page.goto("/provider/listings/new");
  await page.getByLabel("Category").selectOption("decor");
  await expect(page.getByText("Decorations: what you offer")).toBeVisible();
  await expect(page.getByLabel("Mandap Decorators")).toBeVisible();
  await expect(page.getByLabel("Pellikuthuru")).toBeVisible();
});
