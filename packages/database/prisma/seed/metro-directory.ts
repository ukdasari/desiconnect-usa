// Wave 1 of real listings for the other metro markets: Houston, the San Francisco Bay Area, Chicago and New York
// City. Compiled on 2026-12-05 from public listings (Wikipedia, temple and store websites, city magazines, tourism
// boards, MapQuest, Yelp and restaurant guides). Same rules as directory.ts:
// - A street address, phone number or website is included only when a source stated it; where sources disagreed,
//   the detail was left out.
// - Associations that no source tied to one town are filed under the market's main city, with no address.
// - Nobody has claimed these listings yet. Owners can claim and correct them.
// Later waves add the remaining markets (DC area, Los Angeles, Atlanta, Seattle and others).
import type { DirectorySeed } from "./directory";

type Partial2 = Partial<DirectorySeed>;
const at = (state: string) => ({
  r: (name: string, city: string, about: string, source: string, x: Partial2 = {}): DirectorySeed => ({ name, category: "restaurants", city, state, about, source, tags: ["Indian"], ...x }),
  t: (name: string, city: string, about: string, source: string, x: Partial2 = {}): DirectorySeed => ({ name, category: "temples", city, state, about, source, tags: ["Hindu"], ...x }),
  g: (name: string, city: string, about: string, source: string, x: Partial2 = {}): DirectorySeed => ({ name, category: "grocery", city, state, about, source, tags: ["Indian groceries"], ...x }),
  o: (name: string, city: string, about: string, source: string, x: Partial2 = {}): DirectorySeed => ({ name, category: "organizations", city, state, about, source, tags: ["Community association"], ...x }),
});

// ------------------------------------------------------------------------------------------------- Houston
const tx = at("TX");
const HOUSTON: DirectorySeed[] = [
  tx.t("BAPS Shri Swaminarayan Mandir", "Stafford", "A traditional Hindu mandir completed in 2004, the largest in Texas, with a haveli and an Understanding Hinduism exhibition.", "https://www.holidify.com/collections/temples-in-houston", { address: "1150 Brand Ln", tags: ["Hindu", "Swaminarayan", "Gujarati"] }),
  tx.t("Sri Meenakshi Temple", "Pearland", "A Dravidian-style temple built in 1982, the only temple of its kind outside India dedicated to Meenakshi.", "https://kera.org/?p=799639", { address: "17130 McLean Rd", tags: ["Hindu", "South Indian"] }),
  tx.t("Gauri Siddhi Vinayak Temple", "Houston", "A Hindu temple dedicated to Ganesha, Gauri and Durga.", "https://www.myticketstoindia.com/indian-vibes/hindu-temples-in-houston", { address: "5645 Hillcroft Ave, Suite 701", tags: ["Hindu", "Ganesha"] }),
  tx.t("Sri Saumyakasi Shivalayam (Chinmaya Mission Houston)", "Sugar Land", "A Chinmaya Mission temple devoted to Shiva, opened in 2007.", "https://ipfs.ssi.eecc.de/ipns/en.wikipedia-on-ipfs.org/wiki/Religion_in_Houston", { tags: ["Hindu", "Shiva", "Vedanta"] }),
  tx.g("Patel Brothers", "Houston", "An Indian grocery store in the Mahatma Gandhi District, part of the Patel Brothers chain.", "https://www.yellowpages.com/houston-tx/mip/patel-brothers-578581976?lid=578581976", { address: "5815 Hillcroft St", phone: "(713) 784-8332" }),
  tx.g("Patel Brothers", "Sugar Land", "An Indian grocery store, part of the Patel Brothers chain.", "https://www.weekly-ads-online.com/directory/patel-brothers/TX", { address: "16338 Kensington Dr" }),
  tx.r("Himalaya Restaurant", "Houston", "A classic Pakistani and Indian restaurant in the Mahatma Gandhi District.", "https://tablejourney.com/neighborhood/houston/hillcroft/indian/", { address: "6652 Southwest Fwy", tags: ["Indian", "Pakistani"] }),
  tx.r("Raja Sweets", "Houston", "One of the oldest restaurants in the Mahatma Gandhi District, with a lunch buffet and Indian sweets.", "https://www.houstoniamag.com/businesses/raja-sweets", { address: "5667 Hillcroft St", tags: ["Indian", "Sweets"] }),
  tx.r("Shri Balaji Bhavan", "Houston", "A vegetarian South Indian restaurant serving Udupi-style dishes.", "https://www.houstoniamag.com/businesses/shri-balaji-bhavan", { address: "5655 Hillcroft St", phone: "(713) 783-1126", tags: ["South Indian", "Vegetarian"] }),
  tx.r("Udipi Cafe", "Houston", "A vegetarian South Indian restaurant on Hillcroft.", "https://www.houstoniamag.com/businesses/udipi-hillcroft", { address: "5959 Hillcroft Ave, Suite A", phone: "(713) 334-5555", tags: ["South Indian", "Vegetarian"] }),
  tx.r("Shiv Sagar Veg Restaurant", "Houston", "A vegetarian Indian restaurant in the Mahatma Gandhi District.", "https://redirect.foursquare.com/haloise/list/little-india", { address: "6662 Southwest Fwy", tags: ["Indian", "Vegetarian"] }),
  tx.r("Bismillah Cafe", "Houston", "An Indian and Pakistani cafe on Hillcroft.", "https://redirect.foursquare.com/haloise/list/little-india", { address: "5696 Hillcroft St", tags: ["Indian", "Pakistani"] }),
  tx.r("Bombay Sweets", "Houston", "South Indian snacks and Indian desserts in the Mahatma Gandhi District.", "https://diningout.com/?p=31960", { address: "5827 Hillcroft Ave", tags: ["Indian", "Sweets", "Vegetarian"] }),
  tx.r("Saravanaa Bhavan", "Houston", "A South Indian vegetarian restaurant.", "https://namaste-locator.vercel.app/texas/houston/filter/dosa/2", { address: "8350 Westheimer Rd, Suite B", phone: "(713) 789-5577", tags: ["South Indian", "Vegetarian"] }),
  tx.o("Telangana Association of Greater Houston (TAGH)", "Houston", "A nonprofit formed by the Telangana community in greater Houston for literary, cultural, educational and social activities.", "https://events.sulekha.com/telangana-association-of-greater-houston-tagh-event-organizer-578", { tags: ["Telugu", "Telangana", "Community association"] }),
  tx.o("Houston Telugu Cultural Association", "Houston", "A Telugu cultural association serving greater Houston.", "https://teluguworld.org/list-of-telugu-asociations.html", { tags: ["Telugu", "Community association"] }),
  tx.o("India House Houston", "Houston", "A community organization serving Houston's Indian community.", "https://uh.edu/class/mcl/india-studies/links-resources"),
  tx.o("Indo-American Chamber of Commerce of Greater Houston", "Houston", "A chamber of commerce for Indian American businesses in greater Houston.", "https://uh.edu/class/mcl/india-studies/links-resources", { tags: ["Business association"] }),
];

// ---------------------------------------------------------------------------------------- San Francisco Bay Area
const ca = at("CA");
const BAY_AREA: DirectorySeed[] = [
  ca.t("Shiva-Vishnu Temple (Hindu Community and Cultural Center)", "Livermore", "The largest Hindu temple in the Bay Area, a major gathering place for the Bay Area's Indian American community.", "https://solomonsporch.org/organizations/hindu-community-and-cultural-center", { address: "1232 Arrowhead Ave", website: "https://livermoretemple.org", tags: ["Hindu", "South Indian"] }),
  ca.t("Radha Krishna Temple of the Bay Area", "San Jose", "A Radha-Krishna worship center.", "https://hindutone.com/temples/hindu-temples-in-california/", { address: "4411 Hyland Ave", tags: ["Hindu", "Radha Krishna"] }),
  ca.t("Hindu Temple & Community Center", "Sunnyvale", "A Hindu temple and community center.", "https://en.wikipedia-on-ipfs.org/wiki/List_of_Hindu_temples_in_the_United_States"),
  ca.t("Shiv Durga Temple", "Sunnyvale", "A Hindu temple spreading Hindu culture and traditional values in the Bay Area.", "https://vedantatoday.com/?p=510"),
  ca.t("Shri Shirdi Sai Baba Temple", "Pleasanton", "A temple dedicated to Shirdi Sai Baba.", "https://en.wikipedia-on-ipfs.org/wiki/List_of_Hindu_temples_in_the_United_States", { tags: ["Hindu", "Sai Baba"] }),
  ca.t("Vedanta Society of Northern California", "San Francisco", "A Vedanta society in San Francisco.", "https://iiab.live/kiwix/content/wikipedia_en_all_maxi_2023-05/A/Old_Vedanta_Society_Temple", { tags: ["Hindu", "Vedanta"] }),
  ca.g("India Cash & Carry", "Sunnyvale", "An Indian grocery store on El Camino Real, the chain's first branch (2001).", "https://nriol.com/america-visitors/indian-grocery-stores-in-california.asp", { address: "1032 E El Camino Real", phone: "(408) 735-7383" }),
  ca.g("India Cash & Carry", "Fremont", "An Indian grocery store.", "https://startpage.mapquest.com/us/california/india-cash-carry-304478166", { address: "39175 Farwell Dr" }),
  ca.g("New India Bazar", "Milpitas", "A busy Indian grocery store, part of the New India Bazar chain.", "https://startpage.mapquest.com/us/california/new-india-bazar-11988577", { address: "440 S Main St" }),
  ca.g("Heritage Indian Market", "Sunnyvale", "A family-owned Indian grocery store with produce.", "https://startpage.mapquest.com/us/california/heritage-indian-market-365453325", { address: "826 E Fremont Ave", tags: ["Indian groceries", "Produce"] }),
  ca.r("Saravanaa Bhavan", "Sunnyvale", "A South Indian vegetarian restaurant.", "https://it.foursquare.com/maithreyi/list/top-picks-for-indian-restaurants", { address: "1305 S Mary Ave", tags: ["South Indian", "Vegetarian"] }),
  ca.r("Madras Cafe", "Sunnyvale", "A South Indian restaurant on El Camino Real.", "https://redirect.foursquare.com/varunvaswani/list/bay-area-indian-food", { address: "1177 W El Camino Real", tags: ["South Indian"] }),
  ca.r("Charminar Indian Restaurant", "Sunnyvale", "An Indian restaurant and caterer.", "https://postmates.com/dish/cupertino-ca/samosa", { address: "1105 W El Camino Real", tags: ["Indian", "Hyderabadi"] }),
  ca.r("Turmeric Restaurant", "Sunnyvale", "An Indian restaurant in downtown Sunnyvale.", "https://redirect.foursquare.com/kabragovind/list/favorite-restaurants-in-bay-area", { address: "141 S Murphy Ave" }),
  ca.r("Anjappar Chettinad Indian Restaurant", "Milpitas", "A Chettinad (Tamil) restaurant.", "https://redirect.foursquare.com/sunny051488/list/best-indian-restaurants-in-bay-area", { address: "458 Barber Ln", tags: ["South Indian", "Chettinad"] }),
  ca.r("Peacock Indian Cuisine", "Santa Clara", "An Indian restaurant on El Camino Real.", "https://redirect.foursquare.com/sunny051488/list/best-indian-restaurants-in-bay-area", { address: "2798 El Camino Real" }),
  ca.r("Aachi Aappakadai", "Santa Clara", "A South Indian restaurant.", "https://redirect.foursquare.com/sunny051488/list/best-indian-restaurants-in-bay-area", { address: "3075 El Camino Real", tags: ["South Indian"] }),
  ca.r("Dosai Place", "Santa Clara", "A vegetarian South Indian restaurant.", "https://redirect.foursquare.com/sunny051488/list/best-indian-restaurants-in-bay-area", { address: "2665 El Camino Real", tags: ["South Indian", "Vegetarian"] }),
  ca.r("Biryani Bowl", "Fremont", "An Indian restaurant in Irvington.", "https://redirect.foursquare.com/elanelango/list/south-bays-indian-food", { address: "3988 Washington Blvd", tags: ["Indian", "Biryani"] }),
  ca.r("Chaat Corner", "San Francisco", "An Indian chaat restaurant in SoMa.", "https://redirect.foursquare.com/varunvaswani/list/bay-area-indian-food", { address: "320 3rd St", tags: ["Indian", "Chaat"] }),
  ca.o("Bay Area Telugu Association (BATA)", "San Jose", "A nonprofit formed in 1971 to promote Telugu culture in the greater San Francisco Bay Area, one of the oldest Telugu associations in North America.", "https://www.kiranreddys.com/telugu/communites.php", { tags: ["Telugu", "Community association"] }),
];

// ------------------------------------------------------------------------------------------------- Chicago
const il = at("IL");
const CHICAGO: DirectorySeed[] = [
  il.t("Hindu Temple of Greater Chicago", "Lemont", "A hilltop temple complex opened in 1986, with a Rama temple and a Ganesha-Shiva-Durga temple.", "https://www.timeout.com/chicago/things-to-do/hindu-temple-of-greater-chicago-sama-rathi-auditorium", { address: "10915 Lemont Rd" }),
  il.t("BAPS Shri Swaminarayan Mandir", "Bartlett", "A traditional Hindu mandir opened in 2004.", "https://www.baps.org/chicago/home", { address: "1851 S IL Route 59", phone: "(630) 213-2277", website: "https://www.baps.org/chicago", tags: ["Hindu", "Swaminarayan", "Gujarati"] }),
  il.t("Sri Venkateswara Swami (Balaji) Temple of Greater Chicago", "Aurora", "A temple dedicated to Venkateswara (Balaji), consecrated in 1986.", "https://enjoyillinois.com/explore/listing/sri-venkateswara-swami-temple-of-greater-chicago", { address: "1145 Sullivan Rd", tags: ["Hindu", "South Indian", "Balaji"] }),
  il.t("Umiya Mataji Temple", "Bloomingdale", "A Hindu temple dedicated to Umiya Mata.", "https://www.holidify.com/collections/temples-in-chicago", { address: "245 S Bloomingdale Rd", tags: ["Hindu", "Gujarati"] }),
  il.t("ISKCON Chicago", "Chicago", "A Hare Krishna (ISKCON) temple in Rogers Park.", "https://hindutone.com/temples/hindu-temples-in-chicago/", { tags: ["Hindu", "ISKCON"] }),
  il.g("Patel Brothers", "Chicago", "The original Patel Brothers store, opened on Devon Avenue in 1974 and now the chain's flagship.", "https://en.wikipedia.org/wiki/Patel_Brothers", { address: "2610 W Devon Ave" }),
  il.g("Patel Brothers", "Schaumburg", "An Indian grocery store, part of the Patel Brothers chain.", "https://www.patelbros.com/locations", { address: "830 W Golf Rd", phone: "(847) 519-3200" }),
  il.g("Patel Brothers", "Niles", "An Indian grocery store with Patel's Fresh Kitchen.", "https://www.patelbros.com/locations", { address: "9555 N Milwaukee Ave" }),
  il.r("Sabri Nihari", "Chicago", "A Pakistani restaurant on Devon Avenue, a Rogers Park staple since 1996.", "https://theinfatuation.com/chicago/reviews/sabri-nihari", { address: "2502 W Devon Ave", tags: ["Pakistani"] }),
  il.r("Tiffin", "Chicago", "An Indian restaurant on Devon Avenue.", "https://www.cbsnews.com/chicago/news/your-chicago-devon-avenues-little-india", { address: "2536 W Devon Ave", phone: "(773) 338-2143" }),
  il.r("Viceroy of India", "Chicago", "An Indian restaurant on Devon Avenue.", "https://www.cbsnews.com/chicago/news/your-chicago-devon-avenues-little-india", { address: "2520 W Devon Ave", phone: "(773) 743-4100" }),
  il.r("Hema's Kitchen", "Chicago", "An Indian restaurant on Devon Avenue.", "https://www.airbnb.com/things-to-do/places/078a95b8-0b2f-4feb-bb88-30dc8bc62902", { address: "2439 W Devon Ave" }),
  il.r("Ghareeb Nawaz", "Chicago", "An Indian and Pakistani restaurant on Devon Avenue.", "https://redirect.foursquare.com/catherip1391730/list/chicago-devon-indian", { address: "2032 W Devon Ave", tags: ["Indian", "Pakistani"] }),
  il.r("Tahoora", "Chicago", "An Indian restaurant and sweet shop on Devon Avenue.", "https://redirect.foursquare.com/catherip1391730/list/chicago-devon-indian", { address: "2345 W Devon Ave", tags: ["Indian", "Sweets"] }),
  il.r("Udupi Palace", "Chicago", "A long-running vegetarian South Indian restaurant on Devon Avenue.", "https://blog.doordash.com/en-us/post/the-best-indian-restaurants-in-chicago", { tags: ["South Indian", "Vegetarian"] }),
  il.r("Uru-Swati", "Chicago", "A vegetarian South Indian restaurant on Devon Avenue.", "https://www.dnainfo.com/chicago/20160607/west-ridge/guide-best-of-devon-according-chicago-transplant-from-india/slideshow/723629", { tags: ["South Indian", "Vegetarian"] }),
  il.o("Telugu Association of Greater Chicago (TAGC)", "Chicago", "A Telugu community association serving greater Chicago.", "https://projects.propublica.org/nonprofits/organizations/237411880", { tags: ["Telugu", "Community association"] }),
  il.o("Chicago Telugu Association", "Chicago", "A Telugu community association in Chicago.", "https://teluguworld.org/list-of-telugu-asociations.html", { tags: ["Telugu", "Community association"] }),
];

// -------------------------------------------------------------------------------------------- New York City
const ny = at("NY");
const NYC: DirectorySeed[] = [
  ny.t("Hindu Temple Society of North America (Ganesh Temple)", "Flushing", "The first traditional Hindu temple in North America, built with granite from India and opened in 1977; known for the dosa canteen in its basement.", "https://www.guidestar.org/profile/23-7071891", { address: "45-57 Bowne St", phone: "(718) 460-8484", website: "https://nyganeshtemple.org", tags: ["Hindu", "Ganesha", "South Indian"] }),
  ny.t("BAPS Shri Swaminarayan Mandir", "Flushing", "The first Swaminarayan temple in North America, inaugurated in 1974.", "https://EN.wikipedia.com/wiki/Hindu_Temple_Society_of_North_America", { address: "44-38 Bowne St", tags: ["Hindu", "Swaminarayan", "Gujarati"] }),
  ny.t("Asamai Hindu Temple", "Flushing", "A temple of the Afghan Hindu community, honoring Asamai.", "https://EN.wikipedia.com/wiki/Hindu_Temple_Society_of_North_America", { address: "45-32 Bowne St" }),
  ny.t("Shri Shirdi Sai Baba Temple", "Flushing", "A temple dedicated to Shirdi Sai Baba, inaugurated in 2010.", "https://EN.wikipedia.com/wiki/Hindu_Temple_Society_of_North_America", { address: "46-16 Robinson St", tags: ["Hindu", "Sai Baba"] }),
  ny.g("Patel Brothers", "Jackson Heights", "An Indian grocery store on 74th Street in Jackson Heights' Little India.", "https://www.yelp.com/biz/patel-brothers-jackson-heights", { address: "37-27 74th St", phone: "(718) 898-3445" }),
  ny.g("Patel Brothers", "Hicksville", "An Indian grocery store with Patel's Fresh Kitchen, part of the Patel Brothers chain.", "https://www.patelbros.com/locations"),
  ny.r("Jackson Diner", "Jackson Heights", "A Jackson Heights institution serving North and South Indian food since the early 1980s.", "https://nyctourism.com/restaurants/jackson-diner", { address: "37-47 74th St", phone: "(718) 672-1232" }),
  ny.r("Delhi Heights", "Jackson Heights", "An Indian restaurant with vegetarian options.", "https://www.nyctourism.com/places/delhi-heights", { address: "37-66 74th St", phone: "(718) 507-1111" }),
  ny.r("Indian Taj", "Jackson Heights", "An Indian restaurant on 74th Street.", "https://www.timeout.com/newyork/restaurants/indian-taj", { address: "37-25 74th St" }),
  ny.r("Samudra", "Jackson Heights", "A South Indian vegetarian restaurant.", "https://lv.foursquare.com/facemelters/list/jackson-heights", { address: "75-18 37th Ave", tags: ["South Indian", "Vegetarian"] }),
  ny.r("Rajbhog Sweets", "Jackson Heights", "An Indian sweet shop and restaurant.", "https://lv.foursquare.com/pplaresofickle/list/jackson-heights", { tags: ["Indian", "Sweets", "Vegetarian"] }),
  ny.o("Telugu Literary and Cultural Association (TLCA)", "New York", "One of the oldest Telugu associations in the US, serving the New York area.", "https://tfasnj.org/pdf/12_Needs.pdf", { tags: ["Telugu", "Community association"] }),
];

export const METRO_DIRECTORY: DirectorySeed[] = [...HOUSTON, ...BAY_AREA, ...CHICAGO, ...NYC];
