// Indian grocery stores, Hindu temples and community organizations in Dallas–Fort Worth, compiled on
// 2026-12-02 from public listings (temple guides, Texas TDLR project records, store guides, MapQuest,
// nonprofit registries and local press).
//
// Rules for this file (same as restaurants.ts):
// - A street address, phone number or website is included only when a source stated it.
// - Organizations that serve the whole metro are filed under the city they're known for; their street
//   address is left out unless a source gave one, so the listing shows only the city.
// - Places a source described as "coming soon" were left out.
// - Nobody has claimed these listings yet. Owners can claim and correct them.
// Re-check periodically: stores move and contact details change.

export type DirectoryCategory =
  | "temples" | "grocery" | "organizations" | "restaurants" | "drivers-license"
  | "clothing" | "jewelry" | "sweets-bakery" | "catering" | "music-dance" | "languages"
  | "priests" | "decor" | "venues" | "travel-agents"
  | "cricket-academies" | "bal-vihar" | "abacus" | "chess-stem" | "mehndi" | "photo-video" | "djs-music"
  | "bridal-makeup" | "event-planners" | "puja-items" | "hall-rentals" | "senior-centers" | "adult-day-care";

export interface DirectorySeed {
  name: string;
  category: DirectoryCategory;
  city: string;
  /** Two-letter state; Texas when omitted. */
  state?: string;
  address?: string;
  phone?: string;
  website?: string;
  /** Short plain description of what the place is, from the source. */
  about: string;
  tags?: string[];
  source: string;
}

const TEMPLE_GUIDE = "https://travell-xyz.pages.dev/travel-guides/temples-in-dallas";
const NTHM_WIKI = "https://en.wikipedia.org/wiki/North_Texas_Hindu_Mandir";
const TDLR_FW = "https://www.tdlr.texas.gov/TABS/Projects/TABS2025019073";
const NAVRATRI_GUIDE = "https://nriglobe.com/festivals-celebrations/navratri-2026-dallas-fort-worth-events-garba-dandiya-hindu-temple-guide-plano-frisco-irving-texas/";
const SBNRI = "https://sbnri.com/blog/entertainment-and-lifestyle-2/20-best-indian-stores-in-dallas-texas";
const DALLASITES = "https://www.dallasites101.com/blog/post/your-guide-to-international-markets-grocers-in-dallas/";
const MAPQUEST_IB_PLANO = "https://www.mapquest.com/us/texas/india-bazaar-274379324";
const MAPQUEST_KAD = "https://www.mapquest.com/us/texas/kerala-association-of-dallas-279730287";
const IANT_CAUSEIQ = "https://www.causeiq.com/organizations/india-association-of-north-texas,751639195/";
const TANTEX_WIKI = "https://en.wikipedia.org/wiki/Tantex";
const MTS_GOFUNDME = "https://gofundme.com/charity/metroplex-tamil-sangam";
const GOPIO = "https://indiawest.com/?p=97937";
const DATA_SITE = "https://dataus.org";

export const DIRECTORY: DirectorySeed[] = [
  // ------------------------------------------------------------------ Temples
  { name: "BAPS Shri Swaminarayan Mandir", category: "temples", city: "Irving", address: "4601 N State Highway 161", phone: "(972) 243-8669", about: "A BAPS Swaminarayan Hindu temple known for its carved marble, and a hub for the Gujarati community.", tags: ["Hindu", "Swaminarayan", "Gujarati"], source: TEMPLE_GUIDE },
  { name: "DFW Hindu Temple (Ekta Mandir)", category: "temples", city: "Irving", address: "1605 N Britain Rd", phone: "(972) 445-3111", about: "A community Hindu temple with halls for functions and programs.", tags: ["Hindu"], source: TEMPLE_GUIDE },
  { name: "Radha Govind Dham", category: "temples", city: "Irving", address: "8888 N MacArthur Blvd", about: "A Hindu temple dedicated to Radha Krishna.", tags: ["Hindu", "Radha Krishna"], source: TEMPLE_GUIDE },
  { name: "Radha Krishna Temple of Dallas", category: "temples", city: "Allen", address: "1450 N Watters Rd", phone: "(469) 795-9130", about: "A Hindu temple known for its hand-sculpted stonework.", tags: ["Hindu", "Radha Krishna"], source: TEMPLE_GUIDE },
  { name: "Karya Siddhi Hanuman Temple", category: "temples", city: "Frisco", address: "12030 Independence Pkwy, Building B", phone: "(866) 996-6767", about: "A Hindu temple dedicated to Hanuman.", tags: ["Hindu", "Hanuman"], source: TEMPLE_GUIDE },
  { name: "Sri Ganesha Temple (Hindu Temple of North Texas)", category: "temples", city: "Plano", address: "6508 K Ave", about: "A Hindu temple dedicated to Ganesha.", tags: ["Hindu", "Ganesha"], source: TEMPLE_GUIDE },
  { name: "Sri Shirdi Sai Baba Temple", category: "temples", city: "Plano", address: "2699 W Plano Pkwy", phone: "(469) 467-3388", about: "A temple dedicated to Shirdi Sai Baba.", tags: ["Sai Baba"], source: TEMPLE_GUIDE },
  { name: "Sri Lakshmi Ganapathi Temple", category: "temples", city: "Plano", address: "3829 W Spring Creek Pkwy, Suite 110", phone: "(972) 635-3456", about: "A Hindu temple dedicated to Lakshmi Ganapathi.", tags: ["Hindu", "South Indian"], source: TEMPLE_GUIDE },
  { name: "Shree Raghunath Temple", category: "temples", city: "Plano", address: "8901 Independence Pkwy, Suite 100", phone: "(469) 640-5669", about: "A Hindu temple dedicated to Rama.", tags: ["Hindu"], source: TEMPLE_GUIDE },
  { name: "Radha Kalachandji Temple (ISKCON Dallas)", category: "temples", city: "Dallas", address: "5430 Gurley Ave", about: "The ISKCON temple in Dallas, home of Kalachandji's vegetarian restaurant.", tags: ["Hindu", "ISKCON", "Vegetarian"], source: TEMPLE_GUIDE },
  { name: "North Texas Hindu Mandir", category: "temples", city: "Dallas", address: "10309 Baronne Cir", about: "A Hindu mandir founded by the Caribbean Hindu Association of North Texas, in the Old Lake Highlands neighborhood.", tags: ["Hindu", "Indo-Caribbean"], source: NTHM_WIKI },
  { name: "Sri Guruvayurappan Temple", category: "temples", city: "Carrollton", phone: "(972) 646-1463", about: "A Kerala-style Hindu temple dedicated to Guruvayurappan (Krishna).", tags: ["Hindu", "Kerala"], source: TEMPLE_GUIDE },
  { name: "Hindu Temple of Frisco", category: "temples", city: "Frisco", address: "2552 Stonebrook Pkwy, Suite B600", phone: "(469) 777-3026", about: "A Hindu temple serving Frisco and the northern suburbs.", tags: ["Hindu"], source: TEMPLE_GUIDE },
  { name: "Hindu Temple of Greater Fort Worth", category: "temples", city: "Fort Worth", address: "3000 Longvue Ave", phone: "(817) 965-2500", about: "A Hindu temple serving Fort Worth and Tarrant County.", tags: ["Hindu"], source: TDLR_FW },
  { name: "Sri Ashtalakshmi Temple", category: "temples", city: "Frisco", about: "A South Indian Hindu temple with devotional programs through the year.", tags: ["Hindu", "South Indian"], source: NAVRATRI_GUIDE },
  { name: "Chinmaya Mission Dallas", category: "temples", city: "Dallas", about: "A Hindu spiritual organization offering discourses, classes and community aarti.", tags: ["Hindu", "Vedanta"], source: NAVRATRI_GUIDE },

  // ------------------------------------------------------------------ Grocery
  { name: "Patel Brothers", category: "grocery", city: "Irving", address: "1009 W Rochelle Rd", phone: "(972) 570-2504", about: "An Indian grocery store, part of the Patel Brothers chain.", tags: ["Indian groceries"], source: SBNRI },
  { name: "Patel Brothers", category: "grocery", city: "Plano", address: "6205 Coit Rd, Suite 201", phone: "(972) 398-1166", about: "An Indian grocery store, part of the Patel Brothers chain.", tags: ["Indian groceries"], source: SBNRI },
  { name: "India Bazaar", category: "grocery", city: "Irving", address: "8600 N MacArthur Blvd", phone: "(972) 312-0114", about: "An Indian supermarket, part of the DFW India Bazaar chain.", tags: ["Indian groceries"], source: SBNRI },
  { name: "India Bazaar", category: "grocery", city: "Richardson", address: "1425 E Belt Line Rd", phone: "(972) 312-0114", about: "An Indian supermarket, part of the DFW India Bazaar chain.", tags: ["Indian groceries"], source: SBNRI },
  { name: "India Bazaar", category: "grocery", city: "Plano", address: "832 W Spring Creek Pkwy, Suite 100", about: "An Indian supermarket with grains, spices, snacks and organic products; part of the DFW India Bazaar chain.", tags: ["Indian groceries"], source: MAPQUEST_IB_PLANO },
  { name: "Indian Supermarket", category: "grocery", city: "Irving", address: "9400 N MacArthur Blvd, Suite 114", phone: "(972) 444-0020", about: "An Indian grocery store.", tags: ["Indian groceries"], source: SBNRI },
  { name: "Taj Mahal Asian Groceries & Catering", category: "grocery", city: "Garland", address: "6246 Broadway Blvd, Suite C", phone: "(972) 203-8182", about: "An Indian grocery store that also caters.", tags: ["Indian groceries", "Catering"], source: SBNRI },
  { name: "Subzi Mandi", category: "grocery", city: "Garland", address: "4550 Buckingham Rd", phone: "(972) 235-4300", about: "An Indian grocery and produce store.", tags: ["Indian groceries", "Produce"], source: SBNRI },
  { name: "Apna Bazaar Grocery and Grill", category: "grocery", city: "Garland", address: "4550 Buckingham Rd", phone: "(972) 466-1786", about: "A South Asian grocery store with a grill.", tags: ["Indian groceries", "Pakistani groceries"], source: SBNRI },
  { name: "Spice Bazaar", category: "grocery", city: "Frisco", about: "An Indian grocery store.", tags: ["Indian groceries"], source: DALLASITES },
  { name: "Hareli Fresh Market", category: "grocery", city: "Frisco", about: "An Indian grocery and fresh market.", tags: ["Indian groceries", "Produce"], source: DALLASITES },

  // ------------------------------------------------------------ Organizations
  { name: "India Association of North Texas (IANT)", category: "organizations", city: "Dallas", phone: "(972) 234-4268", website: "https://iant.org", about: "A nonprofit community association for Indian Americans across North Texas.", tags: ["Community association"], source: IANT_CAUSEIQ },
  { name: "Telugu Association of North Texas (TANTEX)", category: "organizations", city: "Dallas", about: "Promotes Telugu culture, education and community activities in DFW, with festival events, a family carnival and community service programs.", tags: ["Telugu", "Community association"], source: TANTEX_WIKI },
  { name: "Dallas Area Telangana Association (DATA)", category: "organizations", city: "Dallas", website: DATA_SITE, about: "A community nonprofit for the Telangana community in Dallas–Fort Worth, known for Bathukamma and Navratri celebrations.", tags: ["Telugu", "Telangana", "Community association"], source: NAVRATRI_GUIDE },
  { name: "Metroplex Tamil Sangam", category: "organizations", city: "Irving", about: "A nonprofit that encourages and enriches Tamil language and culture in Dallas–Fort Worth.", tags: ["Tamil", "Community association"], source: MTS_GOFUNDME },
  { name: "Kerala Association of Dallas", category: "organizations", city: "Garland", address: "3821 Broadway Blvd", website: "https://keralaassociation.org", about: "A Kerala cultural nonprofit founded in 1976, a member of FOKANA and NFIA.", tags: ["Malayalam", "Community association"], source: MAPQUEST_KAD },
  { name: "Gujarati Samaj of DFW", category: "organizations", city: "Dallas", about: "A large Gujarati community association that hosts multi-night Garba events.", tags: ["Gujarati", "Community association"], source: NAVRATRI_GUIDE },
  { name: "Bengali Association of Greater Dallas (BAGD)", category: "organizations", city: "Dallas", about: "The Bengali community association in DFW, known for its Durga Puja.", tags: ["Bengali", "Community association"], source: NAVRATRI_GUIDE },
  { name: "Marathi Mandal of Dallas", category: "organizations", city: "Dallas", about: "The Marathi community association in DFW, celebrating Marathi festivals and culture.", tags: ["Marathi", "Community association"], source: NAVRATRI_GUIDE },
  { name: "GOPIO Dallas–Fort Worth", category: "organizations", city: "Dallas", about: "The DFW chapter of the Global Organization of People of Indian Origin.", tags: ["Community association", "Networking"], source: GOPIO },
];
