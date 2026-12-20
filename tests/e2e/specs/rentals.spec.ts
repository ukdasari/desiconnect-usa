import { expect, test } from "@playwright/test";
import { registerNewUser, signIn } from "./helpers";

const day = (n: number) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.toLocaleDateString("en-CA");
};

test("party rentals: seller lists an item, customer requests it, seller confirms", async ({ browser }) => {
  const itemName = `Gold charger plate ${Date.now()}`;

  // Seller adds an item and opens the shop.
  const seller = await (await browser.newContext()).newPage();
  await signIn(seller, "provider@1stopdesi.example", undefined, "/provider/rentals");
  await expect(seller.getByRole("heading", { name: "My rental shop" })).toBeVisible();
  await seller.getByLabel(/Shop is open/).check();
  await seller.getByLabel("Customers can pick up").check();
  await seller.getByRole("button", { name: "Save shop settings" }).click();
  await expect(seller.getByText(/Saved\. Your shop is open/)).toBeVisible();

  const add = seller.locator("div", { has: seller.getByRole("heading", { name: "Add an item" }) }).last();
  await add.getByLabel("Item name").fill(itemName);
  await add.getByLabel("Category").selectOption("decor");
  await add.getByLabel("Price per day ($)").fill("2");
  await add.getByLabel("How many you have").fill("30");
  await add.getByRole("button", { name: "Add item" }).click();
  await expect(seller.getByText("Item added.")).toBeVisible();
  const providerUrl = await seller.getByRole("link", { name: "View my shop" }).getAttribute("href");
  expect(providerUrl).toMatch(/\/rentals\/shops\//);

  // Customer finds it, picks dates and sends a request.
  const customer = await (await browser.newContext()).newPage();
  await registerNewUser(customer, "Rental Customer");
  await customer.goto(`/rentals?q=${encodeURIComponent("Gold charger")}`);
  await expect(customer.getByRole("heading", { name: /Chairs, tables, decor/ })).toBeVisible();
  await customer.goto(`${providerUrl}?start=${day(10)}&end=${day(11)}`);
  const row = customer.getByRole("listitem").filter({ hasText: itemName });
  await expect(row.getByText("30 free on your dates")).toBeVisible();
  await row.getByLabel(`How many ${itemName}`).fill("25");
  await expect(customer.getByText(`25 × ${itemName}`)).toBeVisible();
  await customer.getByRole("radio", { name: /^Pickup/ }).check();
  await customer.getByRole("textbox", { name: "Phone" }).fill("214-555-0142");
  await customer.getByRole("textbox", { name: "Event" }).fill("Birthday");
  await customer.getByRole("button", { name: "Send request" }).click();
  await customer.waitForURL(/\/account\/rentals\?sent=1/);
  await expect(customer.getByText("Request sent")).toBeVisible();
  await expect(customer.getByText("Waiting for the shop").first()).toBeVisible();

  // Seller confirms with a note.
  await seller.goto("/provider/rentals/requests");
  const req = seller.getByRole("listitem").filter({ hasText: itemName }).first();
  await req.getByLabel(/Note to customer/).fill("Pickup from 10am, Zelle on pickup");
  await req.getByRole("button", { name: "Confirm" }).click();
  await expect(seller.getByText("Confirmed. The customer has been notified.")).toBeVisible();

  // Customer sees the confirmation; the confirmed 25 are no longer free on those dates.
  await customer.goto("/account/rentals");
  const mine = customer.getByRole("listitem").filter({ hasText: itemName }).first();
  await expect(mine.getByText("Confirmed")).toBeVisible();
  await expect(mine.getByText(/Zelle on pickup/)).toBeVisible();
  await customer.goto(`${providerUrl}?start=${day(11)}&end=${day(11)}`);
  await expect(customer.getByRole("listitem").filter({ hasText: itemName }).getByText("5 free on your dates")).toBeVisible();
});
