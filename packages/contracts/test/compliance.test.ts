import { describe, expect, it } from "vitest";
import { findDiscriminatoryPhrases } from "../src/compliance";

describe("fair housing and equal employment screening", () => {
  it.each([
    ["2BHK in Frisco, Indians only", "rental"],
    ["Looking for Telugu families only. Vegetarian kitchen.", "rental"],
    ["Preferred tenants: south indian working professionals", "rental"],
    ["Bachelors only, no kids", "rental"],
    ["No Muslims please", "rental"],
    ["Hindu families preferred for this home", "sale"],
  ] as const)("flags housing ad %s", (text, kind) => expect(findDiscriminatoryPhrases(text, kind).length).toBeGreaterThan(0));

  it.each([
    "Java developer, H1B only",
    "Front desk role, female candidates preferred",
    "Only Gujaratis need apply",
    "US citizens only",
  ])("flags job ad %s", (text) => expect(findDiscriminatoryPhrases(text, "job").length).toBeGreaterThan(0));

  it.each([
    ["Vegetarian kitchen, no smoking, no pets. Telugu and Hindi spoken.", "rental"],
    ["3 bed house near Indian grocery stores and the temple", "rental"],
    ["Must be authorized to work in the U.S. Hindi speaking a plus.", "job"],
    ["Serving Indian families across DFW since 2010", "job"],
    ["Room in shared house, female only", "roommate"],
    ["Adults only shift, overnight warehouse", "job"],
  ] as const)("allows %s", (text, kind) => expect(findDiscriminatoryPhrases(text, kind)).toEqual([]));
});
