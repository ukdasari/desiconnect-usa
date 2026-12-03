// Indian and Pakistani restaurants, Hindu temples, Indian grocery stores and community organizations in Central
// and North New Jersey, compiled on 2026-12-03 from public listings (Wikipedia, temple and store websites,
// GuideStar, MapQuest, restaurant guides and local press). Same rules as directory.ts:
// - A street address, phone number or website is included only when a source stated it. Where sources
//   disagreed (old directories vs. current ones), the detail was left out rather than guessed.
// - Statewide associations that no source tied to one town are filed under Edison, the market's center,
//   with no street address.
// - Nobody has claimed these listings yet. Owners can claim and correct them.
import type { DirectorySeed } from "./directory";

const OAKTREE_VEG = "https://www.oaktreeroad.us/vegetarian-restaurants-oak-tree-rd.html";
const INDICOM = "https://indicomvalley.com/indianfood/";
const MENUPIX_ISELIN = "https://www.menupix.com/newjersey/nc/30322/35/Iselin-Indian-Restaurants";
const THOKALATH = "https://www.thokalath.com/new-jersey/edison_india_restaurants.php";
const COURTESY = "https://www.courtesyindia.com/nearby/usa/indian-restaurants/new-jersey?address=1700-oak-tree-road-edison-new-jersey-08820";
const ACTIVEDINER = "https://www.activediner.com/indian/restaurant/edison/nj/us/region-297";
const FOURSQUARE_NJ = "https://redirect.foursquare.com/gobinathm/list/top-picks-for-indian-restaurants";
const HOBOKENGIRL = "https://www.hobokengirl.com/best-indian-food-hoboken-jersey-city-hudson-county/";
const HOBOKENGIRL_SAPTHAGIRI = "https://www.hobokengirl.com/?p=53155";
const TRIP101_JC = "https://trip101.com/article/indian-restaurants-in-journal-square-nj";
const TOAST_JC = "https://toasttab.com/local/jersey-city-nj-restaurants/best-indian";
const UBER_INDIAGRILL = "https://www.ubereats.com/store/india-grill/irqplsQtRnibnv95x05YLA";
const TRIP101_PARS = "https://trip101.com/article/indian-restaurants-in-parsippany-nj";
const FOURSQUARE_PRINCETON = "https://redirect.foursquare.com/lemasney/list/top-picks-for-indian-restaurants-in-princeton";
const TOAST_PLAINSBORO = "https://www.toasttab.com/local/plainsboro-nj-restaurants/best-indian";
const OPENTABLE_PRINCETON = "https://opentable.co.uk/phrase/101818";

const BAPS_EDISON = "https://www.baps.org/edison/home";
const AKSHARDHAM_WIKI = "https://en.wikipedia.org/wiki/List_of_largest_Hindu_temples";
const BALAJI_WIKI = "https://en.wikipedia.org/wiki/Sri_Venkateswara_Temple_(New_Jersey)";
const SAIDATTA_GS = "https://www.guidestar.org/profile/46-0599196";
const SHIRDI_MQ = "https://startpage.mapquest.com/us/new-jersey/shirdi-sai-cultural-community-center-270357148";
const PRINCETON_HINDU = "https://www.princeton.edu/~hindu/links.html";
const COURTESY_TEMPLES = "https://www.courtesyindia.com/the-10-nearest/usa/indian-temples/new-jersey/edison";
const NJINDIAN_TEMPLES = "https://www.newjerseyindian.com/desi/ypselectsubcat.asp?catid=9";
const GARAMCHAI = "http://www.garamchai.com/templesNJNY.htm";

const PATEL_SITE = "https://patelbros.com/locations";
const PATEL_EDISON = "https://marketreportblog.com/2021/07/tour-patel-brothers-edison-nj.html";
const PATEL_ISELIN = "https://startpage.mapquest.com/us/new-jersey/patel-brothers-1065518";
const PATEL_ISELIN2 = "https://www.atly.com/location/PatelBrothers7.md";
const PATEL_WIKI = "https://en.wikipedia.com/wiki/Patel_Brothers";
const APNA_EDISON = "https://startpage.mapquest.com/us/new-jersey/apna-bazar-cash-carry-1060293";
const APNA_JC = "https://www.atly.com/location/Apna-Bazar-Cash-Carry1";
const INDIA_GROCERS = "https://startpage.mapquest.com/us/new-jersey/india-grocers-303564328";
const OAKTREE_GROCERY = "https://oaktreeroad.us/grocery-stores.html";

const TFAS = "https://tfasnj.org/aboutus.php";
const TTA_NJ = "https://nri2nri.com/tta-new-jersey-chapter-meet-and-greet-with-tta-president-vamshi-reddy-kancharakuntla/";
const ATA_NJ = "https://www.thehansindia.com/news/cities/hyderabad/ata-new-jersey-food-drive-supports-200-families-1145126";
const NATS_NJ = "https://www.thehansindia.com/news/cities/hyderabad/nats-names-sai-gangula-new-jersey-chapter-leader-1132909";
const KANJ = "https://www.guidestar.org/profile/010835679";
const NJTAP = "https://njtamilperavai.org/about-us-en";
const GSCA = "https://groups.google.com/g/gsca-patrons/about";
const GUJARATI_SAMAJ = "https://www.gujaratisahitya.org/chapter/parsippany";
const IBA = "https://patch.com/new-jersey/edison-metuchen/annual-india-day-parade-be-held-edison-sunday";

const NJ = "NJ";
const r = (name: string, city: string, about: string, src: string, extra: Partial<DirectorySeed> = {}): DirectorySeed => ({ name, category: "restaurants", city, state: NJ, about, source: src, tags: ["Indian"], ...extra });

export const NJ_DIRECTORY: DirectorySeed[] = [
  // ---------------------------------------------------------- Restaurants: Oak Tree Road (Edison / Iselin)
  r("Bombay Talk", "Iselin", "An Indian vegetarian restaurant in Mahatma Gandhi Plaza on Oak Tree Road.", OAKTREE_VEG, { address: "1358 Oak Tree Rd", tags: ["Indian", "Vegetarian"] }),
  r("Shalimar Restaurant & Sweets", "Iselin", "An Indian and Pakistani restaurant and sweet shop on Oak Tree Road.", MENUPIX_ISELIN, { address: "1335 Oak Tree Rd", phone: "(732) 283-3350", tags: ["Indian", "Pakistani", "Sweets"] }),
  r("Desi Galaxy", "Iselin", "A chaat and street-food spot on Oak Tree Road, known for live pani puri.", INDICOM, { address: "1396 Oak Tree Rd", phone: "(732) 283-1097", tags: ["Indian", "Street food", "Chaat"] }),
  r("Dimple Fast Food", "Iselin", "An Indian fast-food restaurant on Oak Tree Road.", MENUPIX_ISELIN, { address: "1326 Oak Tree Rd", phone: "(732) 283-0002" }),
  r("Quality Sweets", "Iselin", "An Indian sweet shop on Oak Tree Road.", MENUPIX_ISELIN, { address: "1396 Oak Tree Rd", phone: "(732) 283-3799", tags: ["Indian", "Sweets"] }),
  r("Chandni Chowk", "Iselin", "An Indian restaurant on Oak Tree Road.", MENUPIX_ISELIN, { address: "1585 Oak Tree Rd", phone: "(732) 379-4743" }),
  r("Bawarchi Biryani Point", "Iselin", "A biryani restaurant on Oak Tree Road.", COURTESY, { address: "1591 Oak Tree Rd", phone: "(732) 635-3535", tags: ["Indian", "Biryani"] }),
  r("Rasoi Fine Indian Cuisine", "Iselin", "An Indian restaurant on Oak Tree Road.", FOURSQUARE_NJ, { address: "1555 Oak Tree Rd" }),
  r("Sukhadia's", "Iselin", "An Indian sweet shop on Oak Tree Road, known for jalebi.", INDICOM, { address: "1373 Oak Tree Rd", tags: ["Indian", "Sweets", "Vegetarian"] }),
  r("Jassi Sweets", "Iselin", "An Indian sweet shop known for samosas and sugarcane juice.", INDICOM, { address: "1404 Oak Tree Rd", tags: ["Indian", "Sweets", "Vegetarian"] }),
  r("Khasiyat", "Iselin", "A vegetarian Indian spot known for parathas.", INDICOM, { address: "77 Middlesex Ave", tags: ["Indian", "Vegetarian"] }),
  r("Dosa Express", "Iselin", "A South Indian vegetarian restaurant known for dosas.", INDICOM, { address: "1170 Green St", tags: ["South Indian", "Vegetarian"] }),
  r("Moghul", "Edison", "A North Indian restaurant with a buffet and Indo-Chinese dishes.", THOKALATH, { address: "1655 Oak Tree Rd, Suite 195", phone: "(732) 549-5050", tags: ["Indian", "North Indian"] }),
  r("Chef's Table", "Edison", "An Indian restaurant serving kebabs and curries.", THOKALATH, { address: "2161 Oak Tree Rd", phone: "(908) 755-2433" }),
  r("Paradise Biryani Pointe", "Edison", "A biryani restaurant on Oak Tree Road.", COURTESY, { address: "1677 Oak Tree Rd", phone: "(732) 494-6789", tags: ["Indian", "Biryani"] }),
  r("Karaikudi", "Edison", "A South Indian restaurant on Oak Tree Road.", ACTIVEDINER, { address: "1671 Oak Tree Rd", tags: ["South Indian"] }),
  r("Khushboo Indian Restaurant", "Edison", "An Indian restaurant in the Oak Tree Village complex.", ACTIVEDINER, { address: "1734 Oak Tree Rd", phone: "(732) 548-0015" }),
  r("Mithaas", "Edison", "An Indian vegetarian restaurant and sweet shop, known for lassi and snacks.", INDICOM, { address: "1655 Oak Tree Rd, Suite 170", tags: ["Indian", "Vegetarian", "Sweets"] }),
  r("Saravanaa Bhavan", "Edison", "A South Indian vegetarian restaurant known for dosas.", INDICOM, { address: "149 Wood Ave", tags: ["South Indian", "Vegetarian"] }),

  // ---------------------------------------------------------- Restaurants: Central Jersey
  r("Dosa Grill", "North Brunswick", "A South Indian restaurant on Route 27.", FOURSQUARE_NJ, { address: "1980 State Route 27", tags: ["South Indian"] }),
  r("Desi Food Galaxy", "Somerset", "An Indian restaurant on Route 27.", FOURSQUARE_NJ, { address: "2021 State Route 27" }),
  r("Hurry Chutney", "Somerville", "An Indian restaurant on Route 206.", FOURSQUARE_NJ, { address: "97 US Highway 206" }),
  r("Jhopri Restaurant", "Plainsboro", "An Indian restaurant and chaat spot.", TOAST_PLAINSBORO, { address: "6 Market St, #904", tags: ["Indian", "Chaat"] }),
  r("Tandoori Bite Indian Cuisine", "Princeton", "An Indian restaurant downtown.", FOURSQUARE_PRINCETON, { address: "36 Witherspoon St" }),
  r("Mehek Fine Indian Dining", "Princeton", "An Indian restaurant on Nassau Street.", FOURSQUARE_PRINCETON, { address: "164 Nassau St" }),
  r("Kalluri Corner", "Princeton", "An Indian restaurant on Nassau Street.", FOURSQUARE_PRINCETON, { address: "235 Nassau St" }),
  r("The Mauryas", "Princeton", "An Indian restaurant and lounge.", OPENTABLE_PRINCETON),

  // ---------------------------------------------------------- Restaurants: Jersey City, Hoboken, Parsippany
  r("Golconda Chimney", "Jersey City", "A Hyderabadi restaurant in India Square.", TRIP101_JC, { address: "806 Newark Ave", tags: ["Indian", "Hyderabadi", "Biryani"] }),
  r("Sapthagiri", "Jersey City", "A 100% vegetarian Indian restaurant in India Square, with outdoor seating.", HOBOKENGIRL_SAPTHAGIRI, { address: "804 Newark Ave", tags: ["Indian", "Vegetarian", "South Indian"] }),
  r("Bikanervala", "Jersey City", "An Indian sweets and snacks restaurant in India Square.", TOAST_JC, { address: "815 Newark Ave", tags: ["Indian", "Vegetarian", "Sweets"] }),
  r("Biryani Pot", "Jersey City", "A Hyderabadi biryani restaurant in India Square.", HOBOKENGIRL, { address: "824 Newark Ave", tags: ["Indian", "Biryani", "Hyderabadi"] }),
  r("Honest Restaurant", "Jersey City", "A vegetarian Indian restaurant in India Square.", HOBOKENGIRL, { address: "811 Newark Ave", tags: ["Indian", "Vegetarian"] }),
  r("India Grill", "Jersey City", "An Indian restaurant in India Square.", UBER_INDIAGRILL, { address: "771 Newark Ave" }),
  r("Chef of India", "Jersey City", "An Indian restaurant in Jersey City Heights.", HOBOKENGIRL, { address: "324 Central Ave" }),
  r("Amiya", "Jersey City", "An Indian restaurant downtown.", HOBOKENGIRL, { address: "101 Hudson St" }),
  r("Karma Kafe", "Hoboken", "One of Hoboken's oldest Indian restaurants, known for tandoori dishes.", HOBOKENGIRL, { address: "505 Washington St" }),
  r("Chand Palace", "Parsippany", "An Indian vegetarian restaurant with thali specials.", TRIP101_PARS, { address: "257 Littleton Rd", tags: ["Indian", "Vegetarian"] }),
  r("Rajni Indian Cuisine", "Parsippany", "An Indian restaurant on Route 46.", TRIP101_PARS, { address: "296 US Route 46 West" }),
  r("Dhaba Express", "Parsippany", "An Indian restaurant on Route 46.", TRIP101_PARS, { address: "1521 Route 46 East" }),

  // ---------------------------------------------------------- Temples
  { name: "BAPS Shri Swaminarayan Mandir", category: "temples", city: "Edison", state: NJ, address: "2500 Woodbridge Ave", phone: "(732) 572-1234", website: "https://www.baps.org/edison", about: "A BAPS Swaminarayan Hindu temple with prayer ceremonies, festivals and activities.", tags: ["Hindu", "Swaminarayan", "Gujarati"], source: BAPS_EDISON },
  { name: "BAPS Swaminarayan Akshardham", category: "temples", city: "Robbinsville", state: NJ, address: "112 N Main St", about: "A 183-acre Hindu mandir complex with the Akshardham mandir, a traditional temple, a welcome center and a museum.", tags: ["Hindu", "Swaminarayan"], source: AKSHARDHAM_WIKI },
  { name: "Sri Venkateswara Temple (Balaji Mandir)", category: "temples", city: "Bridgewater", state: NJ, address: "1 Balaji Temple Dr", phone: "(908) 725-4477", about: "A South Indian-style Hindu temple dedicated to Venkateswara (Balaji), run by the Hindu Temple and Cultural Society of USA.", tags: ["Hindu", "South Indian", "Balaji"], source: BALAJI_WIKI },
  { name: "Sai Datta Peetham", category: "temples", city: "Edison", state: NJ, address: "1655 Oak Tree Rd, Suite 370", website: "https://www.saidattanj.org", about: "A Shirdi Sai Baba temple on Oak Tree Road.", tags: ["Hindu", "Sai Baba"], source: SAIDATTA_GS },
  { name: "Shirdi Sai Cultural & Community Center", category: "temples", city: "Iselin", state: NJ, address: "465 State Route 27", about: "The first Sai Mandir in New Jersey, opened in 2008, with a six-foot Sai Baba idol.", tags: ["Hindu", "Sai Baba"], source: SHIRDI_MQ },
  { name: "Durga Mandir", category: "temples", city: "South Brunswick", state: NJ, address: "4240 Route 27 North", about: "A Hindu temple dedicated to Durga.", tags: ["Hindu", "Durga"], source: PRINCETON_HINDU },
  { name: "Arsha Bodha Center", category: "temples", city: "Somerset", state: NJ, address: "84 Cortelyou Ln", about: "A Hindu spiritual center offering Vedanta classes and programs.", tags: ["Hindu", "Vedanta"], source: PRINCETON_HINDU },
  { name: "Chinmaya Mission Vrindavan Center", category: "temples", city: "Cranbury", state: NJ, address: "95 Cranbury Neck Rd", about: "A Chinmaya Mission center with Hindu spiritual classes and community programs.", tags: ["Hindu", "Vedanta"], source: PRINCETON_HINDU },
  { name: "ISKCON of New Jersey", category: "temples", city: "Towaco", state: NJ, address: "100 Jacksonville Rd", about: "A Hare Krishna (ISKCON) temple.", tags: ["Hindu", "ISKCON"], source: PRINCETON_HINDU },
  { name: "Shri Guruvaayoorappan Temple", category: "temples", city: "Morganville", state: NJ, address: "31 Wooleytown Rd", phone: "(732) 972-5552", about: "A Kerala-style Hindu temple dedicated to Guruvayurappan (Krishna).", tags: ["Hindu", "Kerala"], source: COURTESY_TEMPLES },
  { name: "Ved Mandir", category: "temples", city: "Milltown", state: NJ, address: "1 Ved Mandir Dr", phone: "(732) 821-0404", about: "A Hindu temple.", tags: ["Hindu"], source: COURTESY_TEMPLES },
  { name: "Shri Sanatan Mandir", category: "temples", city: "Parsippany", state: NJ, address: "16 Jean Terrace", phone: "(973) 334-1819", about: "A Hindu temple serving the Parsippany area.", tags: ["Hindu"], source: NJINDIAN_TEMPLES },
  { name: "Ananda Mandir", category: "temples", city: "Somerset", state: NJ, address: "269 Cedar Grove Ln", phone: "(732) 873-9821", about: "A Hindu temple.", tags: ["Hindu"], source: GARAMCHAI },

  // ---------------------------------------------------------- Grocery
  { name: "Patel Brothers", category: "grocery", city: "Edison", state: NJ, address: "1681 Oak Tree Rd", about: "An Indian grocery store on Oak Tree Road, part of the Patel Brothers chain.", tags: ["Indian groceries"], source: PATEL_EDISON },
  { name: "Patel Brothers", category: "grocery", city: "Iselin", state: NJ, address: "1357 Oak Tree Rd", about: "An Indian grocery store on Oak Tree Road, part of the Patel Brothers chain.", tags: ["Indian groceries"], source: PATEL_ISELIN },
  { name: "Patel Brothers", category: "grocery", city: "Iselin", state: NJ, address: "1555 Oak Tree Rd", about: "An Indian grocery store on Oak Tree Road, part of the Patel Brothers chain.", tags: ["Indian groceries"], source: PATEL_ISELIN2 },
  { name: "Patel Brothers", category: "grocery", city: "Parsippany", state: NJ, address: "1084-1088 Route 46 West", about: "An Indian grocery store, part of the Patel Brothers chain.", tags: ["Indian groceries"], source: PATEL_SITE },
  { name: "Patel Brothers", category: "grocery", city: "Parlin", state: NJ, address: "1 Minimall Dr", about: "A modern Patel Brothers Indian grocery store with Patel's Fresh Kitchen.", tags: ["Indian groceries"], source: PATEL_SITE },
  { name: "Patel Brothers", category: "grocery", city: "Jersey City", state: NJ, address: "783 Newark Ave", about: "A Patel Brothers Indian grocery store and farmers market in India Square.", tags: ["Indian groceries", "Produce"], source: PATEL_WIKI },
  { name: "Apna Bazar Cash & Carry", category: "grocery", city: "Edison", state: NJ, address: "1700 Oak Tree Rd", about: "An Indian grocery store in Sugartree Plaza on Oak Tree Road.", tags: ["Indian groceries"], source: APNA_EDISON },
  { name: "Apna Bazar Cash & Carry", category: "grocery", city: "Jersey City", state: NJ, address: "2975 John F. Kennedy Blvd", about: "An Indian grocery store with fresh produce, spices and snacks.", tags: ["Indian groceries"], source: APNA_JC },
  { name: "India Grocers", category: "grocery", city: "Edison", state: NJ, address: "1665 Oak Tree Rd", about: "An Indian grocery store on Oak Tree Road.", tags: ["Indian groceries"], source: INDIA_GROCERS },
  { name: "Subzi Mandi Cash & Carry", category: "grocery", city: "Iselin", state: NJ, address: "73 Middlesex Ave", about: "A large Indian grocery store known for its fresh produce.", tags: ["Indian groceries", "Produce"], source: OAKTREE_GROCERY },

  // ---------------------------------------------------------- Organizations
  { name: "Telugu Fine Arts Society (TFAS)", category: "organizations", city: "Edison", state: NJ, website: "https://www.tfasnj.org", about: "A nonprofit serving the Telugu community in New Jersey and the tri-state area since 1984, celebrating Ugadi and Deepavali.", tags: ["Telugu", "Community association"], source: TFAS },
  { name: "Telangana American Telugu Association (TTA), New Jersey", category: "organizations", city: "Edison", state: NJ, about: "The New Jersey chapter of TTA, known for Bathukamma celebrations and community events.", tags: ["Telugu", "Telangana", "Community association"], source: TTA_NJ },
  { name: "American Telugu Association (ATA), New Jersey", category: "organizations", city: "Edison", state: NJ, about: "The New Jersey team of ATA, with community service programs such as food drives.", tags: ["Telugu", "Community association"], source: ATA_NJ },
  { name: "North America Telugu Society (NATS), New Jersey", category: "organizations", city: "Edison", state: NJ, about: "The New Jersey chapter of NATS, a Telugu community and service organization.", tags: ["Telugu", "Community association"], source: NATS_NJ },
  { name: "Kerala Association of New Jersey (KANJ)", category: "organizations", city: "East Brunswick", state: NJ, website: "https://www.kanj.org", about: "A nonprofit, non-religious platform for the Kerala community to celebrate its culture and traditions.", tags: ["Malayalam", "Community association"], source: KANJ },
  { name: "New Jersey Tamil Peravai (NJTaP)", category: "organizations", city: "Edison", state: NJ, about: "A nonprofit bringing Tamil people in New Jersey together on a common platform.", tags: ["Tamil", "Community association"], source: NJTAP },
  { name: "Garden State Cultural Association", category: "organizations", city: "Edison", state: NJ, about: "A New Jersey nonprofit promoting Bengali social, cultural and religious events.", tags: ["Bengali", "Community association"], source: GSCA },
  { name: "Gujarati Samaj of New Jersey", category: "organizations", city: "Parsippany", state: NJ, about: "A nonprofit holding Gujarati cultural and community events with folk dance, songs and drama.", tags: ["Gujarati", "Community association"], source: GUJARATI_SAMAJ },
  { name: "Indian Business Association (IBA)", category: "organizations", city: "Iselin", state: NJ, about: "The business association that organizes the annual India Day Parade on Oak Tree Road.", tags: ["Business association", "Community association"], source: IBA },
];
