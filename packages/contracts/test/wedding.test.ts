import { describe, expect, it } from "vitest";
import { getCategory } from "../src/categories";
import { WEDDING_CATEGORIES, WEDDING_EVENT_TYPES, WEDDING_NAV, WEDDING_SERVICE_SLUGS } from "../src/wedding";

describe("wedding services", () => {
  it("has 30 categories, each pointing at real directory categories", () => {
    expect(WEDDING_CATEGORIES).toHaveLength(30);
    for (const slug of WEDDING_SERVICE_SLUGS) expect(getCategory(slug), slug).toBeTruthy();
    expect(new Set(WEDDING_CATEGORIES.map((w) => w.key)).size).toBe(30);
  });
  it("main navigation and tags stay within limits", () => {
    for (const k of WEDDING_NAV) expect(WEDDING_CATEGORIES.some((w) => w.key === k)).toBe(true);
    for (const t of [...WEDDING_EVENT_TYPES, ...WEDDING_CATEGORIES.flatMap((w) => w.services)]) expect(t.length).toBeLessThanOrEqual(40);
  });
});
