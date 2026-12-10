// Online services that serve all of Texas, listed in each Texas city so people find them close to home.
// From the business's own website (checked 2026-12-10).
import type { DirectorySeed } from "./directory";

const EARLY_DMV_ABOUT =
  "An online service that watches the Texas DPS booking system and rebooks you into an earlier driver's license appointment when one opens up, for a one-time fee with a refund if it can't find an earlier slot. It also has free practice tests for the Texas written driving test. Not affiliated with the Texas Department of Public Safety.";

export const TEXAS_SERVICES: DirectorySeed[] = ["Dallas", "Houston", "Austin", "San Antonio"].map((city) => ({
  name: "EarlyDMV",
  category: "drivers-license",
  city,
  state: "TX",
  website: "https://earlydmv.com/",
  about: EARLY_DMV_ABOUT,
  tags: ["Driver's license", "Texas DPS", "Online"],
  source: "https://earlydmv.com/",
}));
