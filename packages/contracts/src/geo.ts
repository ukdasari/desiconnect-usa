export const US_STATES = [
  ["AL", "Alabama"], ["AK", "Alaska"], ["AZ", "Arizona"], ["AR", "Arkansas"], ["CA", "California"],
  ["CO", "Colorado"], ["CT", "Connecticut"], ["DE", "Delaware"], ["DC", "District of Columbia"],
  ["FL", "Florida"], ["GA", "Georgia"], ["HI", "Hawaii"], ["ID", "Idaho"], ["IL", "Illinois"],
  ["IN", "Indiana"], ["IA", "Iowa"], ["KS", "Kansas"], ["KY", "Kentucky"], ["LA", "Louisiana"],
  ["ME", "Maine"], ["MD", "Maryland"], ["MA", "Massachusetts"], ["MI", "Michigan"], ["MN", "Minnesota"],
  ["MS", "Mississippi"], ["MO", "Missouri"], ["MT", "Montana"], ["NE", "Nebraska"], ["NV", "Nevada"],
  ["NH", "New Hampshire"], ["NJ", "New Jersey"], ["NM", "New Mexico"], ["NY", "New York"],
  ["NC", "North Carolina"], ["ND", "North Dakota"], ["OH", "Ohio"], ["OK", "Oklahoma"], ["OR", "Oregon"],
  ["PA", "Pennsylvania"], ["RI", "Rhode Island"], ["SC", "South Carolina"], ["SD", "South Dakota"],
  ["TN", "Tennessee"], ["TX", "Texas"], ["UT", "Utah"], ["VT", "Vermont"], ["VA", "Virginia"],
  ["WA", "Washington"], ["WV", "West Virginia"], ["WI", "Wisconsin"], ["WY", "Wyoming"],
] as const;

export type StateCode = (typeof US_STATES)[number][0];
export const STATE_CODES = US_STATES.map(([code]) => code) as unknown as [StateCode, ...StateCode[]];

export function stateName(code: string): string {
  return US_STATES.find(([c]) => c === code)?.[1] ?? code;
}

/** Languages providers can list and users can filter by. */
export const LANGUAGES = [
  "English", "Hindi", "Telugu", "Tamil", "Kannada", "Malayalam", "Marathi", "Gujarati",
  "Punjabi", "Bengali", "Urdu", "Odia", "Nepali", "Sinhala",
] as const;
export type Language = (typeof LANGUAGES)[number];

/** Pilot market. The platform is nationwide; DFW is the default location until the user picks another. */
export const PILOT_MARKET = {
  name: "Dallas–Fort Worth",
  city: "Dallas",
  state: "TX" as StateCode,
  latitude: 32.7767,
  longitude: -96.797,
  cities: [
    "Dallas", "Fort Worth", "Plano", "Frisco", "Irving", "Arlington", "Allen", "McKinney",
    "Prosper", "Richardson", "Carrollton", "Coppell", "Lewisville", "Garland", "Denton", "Little Elm",
  ],
} as const;

export interface Market {
  /** Stable id, also used in API queries (?market=nj). */
  slug: string;
  /** URL section for a live market's home page, e.g. 1stopdesi.com/nj. */
  path: string;
  name: string;
  /** Short name for tight spaces ("DFW", "NJ"). */
  shortName: string;
  state: StateCode;
  stateName: string;
  live: boolean;
  /** Where "near me" searches center for this market, and how far they reach. */
  center: { city: string; latitude: number; longitude: number };
  radiusMiles: number;
  timeZone: string;
  cities: string[];
}

/**
 * Metro areas, each with its own home page (/dallas, /nj), city pages and location picker group. Live markets
 * have listings; the others work for search today (any US city does) and get listings as businesses join.
 */
export const MARKETS: Market[] = [
  {
    slug: "dfw", path: "dallas", name: "Dallas–Fort Worth", shortName: "DFW", state: "TX", stateName: "Texas", live: true,
    center: { city: "Dallas", latitude: 32.9, longitude: -96.9 }, radiusMiles: 60, timeZone: "America/Chicago",
    cities: [...PILOT_MARKET.cities],
  },
  {
    slug: "nj", path: "nj", name: "New Jersey", shortName: "NJ", state: "NJ", stateName: "New Jersey", live: true,
    center: { city: "Edison", latitude: 40.5187, longitude: -74.4121 }, radiusMiles: 40, timeZone: "America/New_York",
    cities: [
      "Edison", "Iselin", "Jersey City", "Hoboken", "Parsippany", "Princeton", "Plainsboro", "Piscataway", "New Brunswick",
      "East Brunswick", "North Brunswick", "Monmouth Junction", "Woodbridge", "Metuchen", "Somerset", "Bridgewater",
      "Hillsborough", "Old Bridge", "Sayreville", "Secaucus", "Hackensack", "Paramus", "Morristown", "Robbinsville",
    ],
  },
  {
    slug: "houston", path: "houston", name: "Houston", shortName: "Houston", state: "TX", stateName: "Texas", live: false,
    center: { city: "Houston", latitude: 29.7604, longitude: -95.3698 }, radiusMiles: 50, timeZone: "America/Chicago",
    cities: ["Houston", "Sugar Land", "Katy", "Pearland", "Missouri City", "Cypress"],
  },
  {
    slug: "austin", path: "austin", name: "Austin", shortName: "Austin", state: "TX", stateName: "Texas", live: false,
    center: { city: "Austin", latitude: 30.35, longitude: -97.72 }, radiusMiles: 40, timeZone: "America/Chicago",
    cities: ["Austin", "Round Rock", "Cedar Park", "Pflugerville"],
  },
  {
    slug: "san-antonio", path: "san-antonio", name: "San Antonio", shortName: "San Antonio", state: "TX", stateName: "Texas", live: false,
    center: { city: "San Antonio", latitude: 29.4241, longitude: -98.4936 }, radiusMiles: 40, timeZone: "America/Chicago",
    cities: ["San Antonio"],
  },
];

export const LIVE_MARKETS = MARKETS.filter((m) => m.live);
export const DEFAULT_MARKET = MARKETS[0]!;

export function marketBySlug(slug: string | null | undefined): Market | undefined {
  return slug ? MARKETS.find((m) => m.slug === slug) : undefined;
}

export function marketByPath(path: string | null | undefined): Market | undefined {
  return path ? LIVE_MARKETS.find((m) => m.path === path.toLowerCase()) : undefined;
}

/** The market a city belongs to, by name and state; falls back to the nearest same-state market, then DFW. */
export function marketForLocation(city?: string | null, state?: string | null): Market {
  const c = city?.trim().toLowerCase();
  const byCity = c ? MARKETS.find((m) => m.cities.some((x) => x.toLowerCase() === c) && (!state || m.state === state)) : undefined;
  if (byCity) return byCity;
  return (state && LIVE_MARKETS.find((m) => m.state === state)) || DEFAULT_MARKET;
}

const TZ_BY_STATE: Record<string, string> = {
  ...Object.fromEntries(["CT", "DE", "DC", "FL", "GA", "IN", "ME", "MD", "MA", "MI", "NH", "NJ", "NY", "NC", "OH", "PA", "RI", "SC", "VT", "VA", "WV"].map((s) => [s, "America/New_York"])),
  ...Object.fromEntries(["AL", "AR", "IL", "IA", "KS", "KY", "LA", "MN", "MS", "MO", "NE", "ND", "OK", "SD", "TN", "TX", "WI"].map((s) => [s, "America/Chicago"])),
  ...Object.fromEntries(["CO", "ID", "MT", "NM", "UT", "WY"].map((s) => [s, "America/Denver"])),
  AZ: "America/Phoenix",
  ...Object.fromEntries(["CA", "NV", "OR", "WA"].map((s) => [s, "America/Los_Angeles"])),
  AK: "America/Anchorage",
  HI: "Pacific/Honolulu",
};

/** The main time zone of a US state (Central when unknown). Used for event times and booking hours. */
export function timeZoneForState(state: string | null | undefined): string {
  return (state && TZ_BY_STATE[state]) || "America/Chicago";
}

/** Short label for a time zone, e.g. "Eastern" or "Central". */
export function timeZoneLabel(tz: string): string {
  return ({ "America/New_York": "Eastern", "America/Chicago": "Central", "America/Denver": "Mountain", "America/Phoenix": "Arizona", "America/Los_Angeles": "Pacific", "America/Anchorage": "Alaska", "Pacific/Honolulu": "Hawaii" } as Record<string, string>)[tz] ?? tz;
}
