import { CATEGORIES, MARKETS, marketTowns } from "@desiconnect/contracts";

export const siteUrl = () => (process.env.APP_URL || "http://localhost:3000").replace(/\/$/, "");

export const citySlug = (city: string) => city.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** Cities that get their own landing pages, across every market. */
export const LOCAL_CITIES = MARKETS.flatMap((m) => marketTowns(m).map(({ city: name, state }) => ({ name, state, slug: citySlug(name), market: m.slug, marketName: m.name })));

export const findCity = (slug: string) => LOCAL_CITIES.find((c) => c.slug === slug);

/** How each category reads in a page title, e.g. "Indian restaurants & food in Frisco, TX". */
const LOCAL_LABEL: Record<string, string> = {
  food: "Indian restaurants & food",
  events: "Desi events",
  "event-services": "Indian wedding & event services",
  jobs: "Jobs in the Desi community",
  "real-estate": "Homes, rentals & roommates",
  realtors: "Indian realtors",
  insurance: "Insurance agents",
  lawyers: "Indian attorneys",
  immigration: "Immigration help",
  shopping: "Indian grocery & shopping",
  healthcare: "Indian doctors & clinics",
  travel: "Travel agents for India trips",
  education: "Tutoring & classes",
  kids: "Kids classes & activities",
  "home-services": "Home repair & services",
  auto: "Auto repair & car services",
  beauty: "Salons, spas & tailoring",
  "tech-services": "Computer, phone & IT help",
  pets: "Vets, groomers & pet sitting",
  "nri-services": "OCI, passport & NRI services",
  "parents-seniors": "Help for visiting parents & seniors",
  "business-services": "Bookkeeping & business services",
  "finance-taxes": "Tax preparers & CPAs",
  community: "Temples & community groups",
  emergency: "Emergency help",
};

export const LOCAL_CATEGORIES = CATEGORIES.filter((c) => c.slug !== "emergency").map((c) => ({ slug: c.slug, name: c.name, label: LOCAL_LABEL[c.slug] ?? c.name, tagline: c.tagline }));

export const findLocalCategory = (slug: string) => LOCAL_CATEGORIES.find((c) => c.slug === slug);
