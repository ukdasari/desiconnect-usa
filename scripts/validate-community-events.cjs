#!/usr/bin/env node
// Checks packages/database/prisma/seed/community-events.json before it is pushed.
// Usage: pnpm --filter @desiconnect/contracts build && node scripts/validate-community-events.cjs
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { communityEventSchema } = require("../packages/contracts/dist");

const file = join(__dirname, "..", "packages/database/prisma/seed/community-events.json");
const events = JSON.parse(readFileSync(file, "utf8"));
if (!Array.isArray(events)) throw new Error("community-events.json must be an array");
let bad = 0;
const seen = new Set();
const now = Date.now();
events.forEach((e, i) => {
  const r = communityEventSchema.safeParse(e);
  if (!r.success) {
    bad++;
    console.error(`#${i} ${e && e.title}: ${r.error.issues.map((x) => `${x.path.join(".")} ${x.message}`).join("; ")}`);
    return;
  }
  const key = `${e.title.toLowerCase()}|${e.startAt}|${e.city.toLowerCase()}`;
  if (seen.has(key)) { bad++; console.error(`#${i} duplicate: ${e.title}`); }
  seen.add(key);
  const ends = Date.parse(e.endAt || e.startAt);
  if (ends < now - 86_400_000) console.warn(`#${i} already over (remove it): ${e.title}`);
});
if (events.length > 300) { bad++; console.error("More than 300 events"); }
if (bad) { console.error(`${bad} problem(s)`); process.exit(1); }
console.log(`OK: ${events.length} events`);
