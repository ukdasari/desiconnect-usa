import { expect, test } from "@playwright/test";
import path from "node:path";
import fs from "node:fs";
import os from "node:os";
import { registerNewUser } from "./helpers";

const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==", "base64");

test("buy, sell & free: post with a photo, a buyer messages, the seller replies and marks it sold", async ({ browser }) => {
  const title = `Wooden study desk ${Date.now()}`;
  const photo = path.join(os.tmpdir(), "desk.png");
  fs.writeFileSync(photo, PNG);

  const seller = await (await browser.newContext()).newPage();
  await registerNewUser(seller, "Desk Seller");
  await seller.goto("/marketplace/new");
  await seller.getByLabel("What are you selling or giving away?").fill(title);
  await seller.locator("#category").selectOption("furniture");
  await seller.getByLabel("Price ($)").fill("60");
  await seller.getByLabel("Open to offers").check();
  await seller.locator("#description").fill("Solid wood desk with two drawers, great for a student. Pickup only.");
  await seller.locator("#market").selectOption("dfw");
  await seller.getByLabel("Pickup area").fill("Plano");
  await seller.getByLabel("Add photos").setInputFiles(photo);
  await seller.getByRole("button", { name: "Post it" }).click();
  await expect(seller.getByText("Your item is up")).toBeVisible();
  await expect(seller.getByRole("heading", { name: title })).toBeVisible();
  const postUrl = seller.url().split("?")[0]!;

  const buyer = await (await browser.newContext()).newPage();
  await registerNewUser(buyer, "Desk Buyer");
  await buyer.goto(`/marketplace?q=${encodeURIComponent(title)}`);
  await buyer.getByRole("link", { name: new RegExp(title) }).click();
  await expect(buyer.getByText("or best offer").first()).toBeVisible();
  await buyer.getByLabel("Message the seller").fill("Hi! Would you take $50? I can pick up Saturday.");
  await buyer.getByRole("button", { name: "Send message" }).click();
  await buyer.waitForURL(/\/account\/messages\//);
  await expect(buyer.getByText("Would you take $50?")).toBeVisible();

  await seller.goto("/account/messages");
  await expect(seller.getByRole("link", { name: /Desk B\./ }).getByText("New", { exact: true })).toBeVisible();
  await seller.getByRole("link", { name: /Desk B\./ }).click();
  await seller.getByLabel("Your reply").fill("Deal, see you Saturday at 10.");
  await seller.getByRole("button", { name: "Send" }).click();
  await expect(seller.getByText("Deal, see you Saturday at 10.")).toBeVisible();

  await seller.goto(postUrl);
  await seller.getByRole("button", { name: "Mark as sold" }).click();
  await expect(seller.getByText("Sold").first()).toBeVisible();
  await buyer.goto(`/marketplace?q=${encodeURIComponent(title)}`);
  await expect(buyer.getByRole("link", { name: new RegExp(title) })).toHaveCount(0);
  await buyer.goto("/account/messages");
  await expect(buyer.getByText("Deal, see you Saturday")).toBeVisible();
});
