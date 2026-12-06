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

/**
 * Metro areas, each with its own home page (/dfw, /nj, /houston...), city pages and location picker group.
 * A town outside the market's main state is written with its state, e.g. "Rockville, MD".
 */
const m = (slug: string, path: string, name: string, shortName: string, state: StateCode, stateName: string, lat: number, lng: number, radiusMiles: number, cities: string[], live = true): Market => ({
  slug, path, name, shortName, state, stateName, live, center: { city: cities[0]!.split(", ")[0]!, latitude: lat, longitude: lng }, radiusMiles, timeZone: timeZoneForState(state), cities,
});

export const MARKETS: Market[] = [
  { ...m("dfw", "dfw", "Dallas–Fort Worth", "DFW", "TX", "Texas", 32.9, -96.9, 60, [...PILOT_MARKET.cities]), center: { city: "Dallas", latitude: 32.9, longitude: -96.9 } },
  m("nj", "nj", "New Jersey", "NJ", "NJ", "New Jersey", 40.5187, -74.4121, 40, [
    "Edison", "Iselin", "Jersey City", "Hoboken", "Parsippany", "Princeton", "Plainsboro", "Piscataway", "New Brunswick",
    "East Brunswick", "North Brunswick", "Monmouth Junction", "Woodbridge", "Metuchen", "Somerset", "Bridgewater",
    "Hillsborough", "Old Bridge", "Sayreville", "Secaucus", "Hackensack", "Paramus", "Morristown", "Robbinsville",
  ]),
  m("nyc", "nyc", "New York City", "NYC", "NY", "New York", 40.7282, -73.7949, 30, ["New York", "Jackson Heights", "Flushing", "Jamaica", "Richmond Hill", "Floral Park", "Hicksville", "Yonkers"]),
  m("bay-area", "bay-area", "San Francisco Bay Area", "Bay Area", "CA", "California", 37.45, -121.98, 45, ["San Jose", "Fremont", "Sunnyvale", "Santa Clara", "Milpitas", "Cupertino", "San Francisco", "Dublin", "Pleasanton", "San Ramon"]),
  m("houston", "houston", "Houston", "Houston", "TX", "Texas", 29.7604, -95.3698, 50, ["Houston", "Sugar Land", "Katy", "Pearland", "Missouri City", "Cypress", "Spring"]),
  m("chicago", "chicago", "Chicago", "Chicago", "IL", "Illinois", 41.93, -87.95, 45, ["Chicago", "Schaumburg", "Naperville", "Aurora", "Skokie", "Hoffman Estates", "Bolingbrook", "Lombard"]),
  m("dc", "dc", "Washington DC area", "DC area", "VA", "DC · Maryland · Virginia", 38.95, -77.3, 40, ["Washington, DC", "Fairfax", "Ashburn", "Herndon", "Chantilly", "Centreville", "Germantown, MD", "Rockville, MD"]),
  m("los-angeles", "los-angeles", "Los Angeles", "LA", "CA", "California", 33.95, -118.1, 40, ["Los Angeles", "Artesia", "Cerritos", "Irvine", "Torrance", "Anaheim", "Glendale"]),
  m("atlanta", "atlanta", "Atlanta", "Atlanta", "GA", "Georgia", 33.95, -84.25, 40, ["Atlanta", "Alpharetta", "Duluth", "Johns Creek", "Cumming", "Norcross", "Decatur"]),
  m("seattle", "seattle", "Seattle", "Seattle", "WA", "Washington", 47.65, -122.2, 35, ["Seattle", "Bellevue", "Redmond", "Bothell", "Sammamish", "Kirkland", "Issaquah"]),
  m("boston", "boston", "Boston", "Boston", "MA", "Massachusetts", 42.38, -71.25, 35, ["Boston", "Burlington", "Waltham", "Framingham", "Shrewsbury", "Quincy", "Cambridge"]),
  m("philadelphia", "philadelphia", "Philadelphia", "Philly", "PA", "Pennsylvania", 40.0, -75.25, 35, ["Philadelphia", "King of Prussia", "Exton", "Bensalem", "Cherry Hill, NJ"]),
  m("detroit", "detroit", "Detroit", "Detroit", "MI", "Michigan", 42.5, -83.3, 40, ["Detroit", "Troy", "Novi", "Canton", "Farmington Hills", "Ann Arbor", "Sterling Heights"]),
  m("austin", "austin", "Austin", "Austin", "TX", "Texas", 30.35, -97.72, 40, ["Austin", "Round Rock", "Cedar Park", "Pflugerville"]),
  m("san-antonio", "san-antonio", "San Antonio", "San Antonio", "TX", "Texas", 29.4241, -98.4936, 40, ["San Antonio"]),
  m("phoenix", "phoenix", "Phoenix", "Phoenix", "AZ", "Arizona", 33.45, -111.95, 35, ["Phoenix", "Chandler", "Tempe", "Scottsdale", "Gilbert"]),
  m("charlotte", "charlotte", "Charlotte", "Charlotte", "NC", "North Carolina", 35.2, -80.85, 35, ["Charlotte", "Matthews", "Huntersville", "Fort Mill, SC"]),
  m("raleigh-durham", "raleigh-durham", "Raleigh–Durham", "Triangle", "NC", "North Carolina", 35.85, -78.8, 35, ["Raleigh", "Cary", "Morrisville", "Durham", "Apex", "Chapel Hill"]),
  m("minneapolis", "minneapolis", "Minneapolis–St. Paul", "Twin Cities", "MN", "Minnesota", 44.97, -93.3, 30, ["Minneapolis", "Saint Paul", "Plymouth", "Eden Prairie", "Maple Grove"]),
  m("columbus", "columbus", "Columbus", "Columbus", "OH", "Ohio", 40.0, -83.0, 30, ["Columbus", "Hilliard", "Westerville", "Powell"]),
  m("tampa-orlando", "tampa-orlando", "Tampa & Orlando", "Tampa–Orlando", "FL", "Florida", 28.2, -81.9, 70, ["Tampa", "Orlando", "Brandon", "Lakeland", "Kissimmee", "Wesley Chapel"]),
  m("sacramento", "sacramento", "Sacramento", "Sacramento", "CA", "California", 38.6, -121.3, 30, ["Sacramento", "Folsom", "Elk Grove", "Roseville", "Rancho Cordova"]),
  m("san-diego", "san-diego", "San Diego", "San Diego", "CA", "California", 32.85, -117.15, 30, ["San Diego", "Carlsbad", "Poway", "Chula Vista"]),
  m("denver", "denver", "Denver", "Denver", "CO", "Colorado", 39.7, -104.95, 30, ["Denver", "Englewood", "Centennial", "Littleton", "Lakewood"]),
];

/** A market's towns with their states ("Rockville, MD" is in Maryland even in the DC-area market). */
export function marketTowns(mk: Market): { city: string; state: string }[] {
  return mk.cities.map((c) => {
    const [city, st] = c.split(", ");
    return { city: city!, state: st ?? mk.state };
  });
}

export const LIVE_MARKETS = MARKETS.filter((m) => m.live);
export const DEFAULT_MARKET = MARKETS[0]!;

export function marketBySlug(slug: string | null | undefined): Market | undefined {
  return slug ? MARKETS.find((m) => m.slug === slug) : undefined;
}

/** Old market addresses that now redirect (1stopdesi.com/dallas -> /dfw). */
export const LEGACY_MARKET_PATHS: Record<string, string> = { dallas: "dfw" };

export function marketByPath(path: string | null | undefined): Market | undefined {
  return path ? LIVE_MARKETS.find((m) => m.path === path.toLowerCase()) : undefined;
}

/** The market a city belongs to, by name and state; falls back to the nearest same-state market, then DFW. */
export function marketForLocation(city?: string | null, state?: string | null): Market {
  const c = city?.trim().toLowerCase();
  const byCity = c ? MARKETS.find((mk) => marketTowns(mk).some((t) => t.city.toLowerCase() === c && (!state || t.state === state))) : undefined;
  if (byCity) return byCity;
  return (state && LIVE_MARKETS.find((m) => m.state === state)) || DEFAULT_MARKET;
}

/** Short label for a time zone, e.g. "Eastern" or "Central". */
export function timeZoneLabel(tz: string): string {
  return ({ "America/New_York": "Eastern", "America/Chicago": "Central", "America/Denver": "Mountain", "America/Phoenix": "Arizona", "America/Los_Angeles": "Pacific", "America/Anchorage": "Alaska", "Pacific/Honolulu": "Hawaii" } as Record<string, string>)[tz] ?? tz;
}
