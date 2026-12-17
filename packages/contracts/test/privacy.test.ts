import { describe, expect, it } from "vitest";
import { CONTACT_HIDDEN, formatPrice, maskContactInfo, maskedName } from "../src/privacy";

describe("contact masking", () => {
  it.each([
    ["Email me at priya.s@gmail.com", `Email me at ${CONTACT_HIDDEN}`],
    ["write to priya (at) gmail (dot) com", `write to ${CONTACT_HIDDEN}`],
    ["Call (214) 555-0123 after 6", `Call ${CONTACT_HIDDEN} after 6`],
    ["WhatsApp +91 98480 22338", `WhatsApp ${CONTACT_HIDDEN}`],
    ["wa.me/12145550123 works", `${CONTACT_HIDDEN} works`],
  ])("masks %s", (input, out) => expect(maskContactInfo(input)).toBe(out));

  it.each([
    "Roof is 2,500 sq ft, budget around $8,000",
    "I will be at home. Thanks",
    "Need it between 12/14/2026 and 12/20/2026",
    "Zip 75078, 3 bedrooms",
  ])("leaves %s alone", (input) => expect(maskContactInfo(input)).toBe(input));

  it("shortens names", () => {
    expect(maskedName("Priya Sharma")).toBe("Priya S.");
    expect(maskedName("Uday Kiran Dasari")).toBe("Uday D.");
    expect(maskedName(null)).toBe("Customer");
  });

  it("formats prices", () => {
    expect(formatPrice(45000, "TOTAL")).toBe("$450 total");
    expect(formatPrice(8999, "HOUR")).toBe("$89.99 per hour");
  });
});

describe("whatsappHref", () => {
  it("adds the US country code to 10-digit numbers and keeps international ones", async () => {
    const { whatsappHref } = await import("../src/privacy");
    expect(whatsappHref("(214) 555-0199")).toBe("https://wa.me/12145550199");
    expect(whatsappHref("+91 98765 43210", "Hi")).toBe("https://wa.me/919876543210?text=Hi");
    expect(whatsappHref("123")).toBeNull();
  });
});
