// More Dallas–Fort Worth listings for categories that were empty: youth cricket, Bala Vihar, abacus and chess,
// mehndi, wedding photo/video, DJs, bridal makeup, wedding planners, puja items, banquet halls and senior
// services. Compiled on 2026-12-17 from public listings (Community Impact, Visit Frisco, Visit Plano, The Knot,
// WeddingWire, Zola, GigSalad, Chinmaya Mission, Best Brains location pages, Caring.com, Care.com, Tagvenue,
// Eventective, MapQuest and local press).
//
// Same rules as directory.ts:
// - A street address, phone number or website is included only when a source stated it.
// - No ratings, reviews or photos are copied.
// - Licensed categories (healthcare, insurance, realtors, tax, law) are left out on purpose: those listings
//   need a verified license before they appear.
// - Nobody has claimed these listings yet. Owners can claim and correct them.
import type { DirectorySeed } from "./directory";

const CI = "https://communityimpact.com";
const KNOT = "https://www.theknot.com/marketplace";
const WW = "https://www.weddingwire.com/biz";

export const DFW_MORE: DirectorySeed[] = [
  // ---------------------------------------------------------------- Youth cricket
  { name: "All Stars Cricket Arena", category: "cricket-academies", city: "Frisco", about: "A four-acre, 32-lane cricket facility in Frisco for training and competition.", tags: ["Cricket", "Training lanes"], source: `${CI}/frisco/business/all-stars-cricket-arena-to-bring-cricket-training-competition-space-to-frisco/` },
  { name: "Cricket Arena Frisco", category: "cricket-academies", city: "Frisco", address: "145 Rose Ln", phone: "469-779-3993", about: "A cricket facility for kids, youth and adults.", tags: ["Cricket", "Youth"], source: "https://visitfrisco.com/listing/cricket-arena-frisco/2429" },
  { name: "Crown Cricket Academy", category: "cricket-academies", city: "Frisco", about: "A youth cricket academy with several youth teams; it has introduced cricket to new players through a partnership with Play Frisco.", tags: ["Cricket", "Youth teams"], source: "https://voyagedallas.com/?p=486264" },
  { name: "Tracers Institute of Cricket", category: "cricket-academies", city: "Frisco", about: "Youth cricket coaching and an amateur youth league near Frisco.", tags: ["Cricket", "Youth league"], source: "https://www.schoolandcollegelistings.com/US/Frisco/109481255246286/Tracers-Institute-Of-Cricket" },

  // ---------------------------------------------------------------- Bala Vihar
  { name: "Chinmaya Mission Dallas/Fort Worth – Bala Vihar", category: "bal-vihar", city: "Dallas", about: "Weekend Bala Vihar classes at Chinmaya Saaket in North Dallas and Chinmaya Chitrakoot, plus music, dance, language, shloka and Gita chanting classes for children.", tags: ["Bala Vihar", "Gita chanting", "Weekends"], source: "https://chinmayamissionwest.com/?p=3505" },

  // ---------------------------------------------------------------- Abacus & mental math
  { name: "Best Brains Frisco", category: "abacus", city: "Frisco", address: "2575 W Main St, #325", phone: "469-269-0000", website: "https://bestbrains.com/frisco", about: "Math, English, abacus and coding classes for ages 3 to 14.", tags: ["Abacus", "Math", "Coding"], source: "https://bestbrains.com/frisco" },
  { name: "Best Brains Frisco Panther Creek", category: "abacus", city: "Frisco", address: "11220 Panther Creek Pkwy, Unit 200", phone: "469-518-0000", website: "https://bestbrains.com/frisco-panther-creek", about: "A learning center teaching math, English, abacus and coding to children.", tags: ["Abacus", "Math"], source: "https://bestbrains.com/frisco-panther-creek" },
  { name: "Best Brains Frisco East", category: "abacus", city: "Frisco", address: "10004 Coit Rd, Ste. 100", website: "https://bestbrains.com/frisco-east", about: "Math, English, abacus and coding programs for ages 3 to 14.", tags: ["Abacus", "Math", "Coding"], source: `${CI}/frisco/business/best-brains-learning-center-teaches-english-math-in-east-frisco/` },
  { name: "Best Brains Irving", category: "abacus", city: "Irving", address: "510 Ranch Trail, #104", phone: "972-885-0000", website: "https://bestbrains.com/irving", about: "A learning center for ages 3 to 14 with math, English, abacus and coding.", tags: ["Abacus", "Math"], source: "https://bestbrains.com/irving" },
  { name: "Best Brains Plano West", category: "abacus", city: "Plano", website: "https://bestbrains.com/plano-west", about: "Math, English, abacus and coding classes for ages 3 to 14, plus STAAR preparation.", tags: ["Abacus", "STAAR prep"], source: "https://bestbrains.com/plano-west" },
  { name: "Abacus Brain Gym", category: "abacus", city: "Plano", about: "A learning center that teaches math with the abacus.", tags: ["Abacus", "Mental math"], source: "https://mapquest.com/us/texas/abacus-brain-gym-421696155" },
  { name: "Aloha Mind Math", category: "abacus", city: "Irving", about: "Small-group mental arithmetic classes using the abacus.", tags: ["Abacus", "Mental math"], source: "https://tutors.com/tx/irving/math-tutors/aloha-mind-math-1" },

  // ---------------------------------------------------------------- Chess
  { name: "Texas Chess Center", category: "chess-stem", city: "Plano", address: "4105 W Spring Creek Pkwy, Suite 610", phone: "469-498-7296", website: "https://www.texaschesscenter.com/", about: "Chess classes, private lessons, camps and tournaments for all levels, with classes in Plano, Frisco and Irving.", tags: ["Chess", "Camps", "Tournaments"], source: "https://www.visitplano.com/attractions/texas-chess-center/" },
  { name: "GM Annakov Chess Academy", category: "chess-stem", city: "Frisco", address: "8668 John Hickman Pkwy", about: "A grandmaster-coached chess academy with locations in Frisco and McKinney.", tags: ["Chess"], source: "https://kingdomofchess.com/?p=20136" },

  // ---------------------------------------------------------------- Mehndi
  { name: "Sheetal's Henna Designs", category: "mehndi", city: "Frisco", about: "Bridal and party henna across Dallas–Fort Worth.", tags: ["Bridal mehndi", "Party henna"], source: `${WW}/sheetals-henna-designs-plano/ee7784d11617afc4.html` },
  { name: "Mehndi by Myda", category: "mehndi", city: "Allen", about: "A henna artist specializing in South Asian wedding designs, serving DFW and nationwide.", tags: ["Bridal mehndi"], source: `${KNOT}/mehndi-by-myda-allen-tx-2063067` },
  { name: "Sanober's Henna", category: "mehndi", city: "Dallas", about: "Indian, Arabic and fusion henna designs for women and children.", tags: ["Indian henna", "Arabic henna"], source: "https://www.gigsalad.com/sanobers_henna_frisco" },
  { name: "Henna By Alpa", category: "mehndi", city: "Frisco", about: "A Dallas-area henna artist for weddings, baby showers and parties.", tags: ["Henna"], source: "https://www.gigsalad.com/henna_by_alpa_frisco" },
  { name: "Bridal Henna Mehndi and Makeup by Zohra", category: "mehndi", city: "Carrollton", about: "Bridal henna and makeup across Dallas–Fort Worth.", tags: ["Bridal mehndi", "Makeup"], source: `${KNOT}/bridal-henna-mehndi-and-makeup-by-zohra-carrollton-tx-1066226` },

  // ---------------------------------------------------------------- Wedding photo & video
  { name: "What A Story Photo & Films", category: "photo-video", city: "Dallas", about: "Photography and videography for Indian weddings, with multi-day coverage.", tags: ["Wedding photography", "Videography"], source: `${WW}/what-a-story-photo-films/913fc481c0b8fa5d.html` },
  { name: "Jagat Studio", category: "photo-video", city: "Dallas", about: "A wedding photography and cinematography team that moved to Dallas in 2017 after covering weddings in India.", tags: ["Wedding photography", "Cinematography"], source: "https://southasianbridemagazine.com/vendor/jagat-studio" },
  { name: "SidPix Studios", category: "photo-video", city: "Dallas", about: "Photography and videography for South Asian and Indian weddings, plus family portraits and livestreams.", tags: ["Wedding photography", "Livestream"], source: "https://www.mylocalservices.com/Sidpix+Studios-Dallas-Texas-24184040.html" },
  { name: "Bombay Photography", category: "photo-video", city: "Dallas", about: "An Indian wedding photography team led by Aftab Chagani, photographing weddings since 1974.", tags: ["Wedding photography"], source: "https://bombaystudiousa.zenfolio.com/indian-wedding-photographer-in-dallas" },

  // ---------------------------------------------------------------- DJs & dhol
  { name: "Dallas Indian Weddings – DJ LG", category: "djs-music", city: "Dallas", about: "A DJ for Indian and fusion weddings, including mobile baraat setups.", tags: ["Wedding DJ", "Baraat"], source: `${KNOT}/dallas-indian-weddings-dj-lg-dallas-tx-1028096` },
  { name: "DJ Riz Entertainment", category: "djs-music", city: "Dallas", about: "A Dallas wedding DJ team specializing in Indian, South Asian and multicultural weddings.", tags: ["Wedding DJ"], source: `${KNOT}/dj-riz-entertainment-indian-wedding-djs-dallas-tx-dallas-tx-832799` },
  { name: "Desi Junction DJs", category: "djs-music", city: "Dallas", about: "DJs and dhol players for sangeet, baraat and reception, serving Dallas, Houston and Austin.", tags: ["Wedding DJ", "Dhol"], source: "https://www.poyst.com/business/desi-junction-djs-indian-wedding-djs-houston-dallas-austin" },

  // ---------------------------------------------------------------- Bridal makeup
  { name: "JTorry Makeup & Hair Artistry", category: "bridal-makeup", city: "Dallas", about: "Bridal hair and makeup for Indian, South Asian and fusion brides, including dupatta and tikka setting.", tags: ["Bridal makeup", "Hair"], source: "https://www.weddingforward.com/vendors/listing/jtorry-makeup-hair-artistry-llc/" },
  { name: "Jaimini Mistry Bridal Hair & Makeup", category: "bridal-makeup", city: "Frisco", about: "Bridal hair and makeup for weddings and multi-day celebrations across DFW.", tags: ["Bridal makeup", "Hair"], source: `${KNOT}/jaimini-mistry-bridal-hair-and-makeup-artist-frisco-tx-2100837` },
  { name: "Brushonn by Alveena", category: "bridal-makeup", city: "Plano", about: "Hair and makeup for brides and bridal parties, including Indian weddings.", tags: ["Bridal makeup"], source: `${KNOT}/brushonn-by-alveena-plano-tx-2026537` },
  { name: "Salon of India", category: "bridal-makeup", city: "Irving", about: "A salon in Irving offering wedding makeup.", tags: ["Bridal makeup", "Salon"], source: "https://www.wedding.studio/vendor/salon-of-india" },

  // ---------------------------------------------------------------- Wedding & event planners
  { name: "Events by Hala", category: "event-planners", city: "Dallas", about: "A woman-owned planning firm for South Asian and multi-day weddings, including sangeet and haldi.", tags: ["Wedding planning", "Sangeet"], source: "https://www.theknot.com/content/indian-wedding-planners-dallas" },
  { name: "BBA Luxury Weddings", category: "event-planners", city: "Dallas", about: "South Asian wedding planning led by Arma Abbas, with offices in DFW and Fort Lauderdale.", tags: ["Wedding planning", "Luxury"], source: "https://www.peerspace.com/resources/luxury-wedding-planners-in-dallas/" },
  { name: "K.I. Weddings", category: "event-planners", city: "The Colony", about: "South Asian wedding planning and design, including destination weddings.", tags: ["Wedding planning", "Destination"], source: `${KNOT}/ki-weddings-the-colony-tx-395445` },
  { name: "Dream Geplant Event", category: "event-planners", city: "Dallas", about: "A Dallas wedding planning company that coordinates South Asian ceremonies and vendors.", tags: ["Wedding planning"], source: `${WW}/dream-geplant/421b6eb1bfe15a12.html` },

  // ---------------------------------------------------------------- Puja items
  { name: "Vivek Flowers", category: "puja-items", city: "Irving", address: "5451 N MacArthur Blvd", about: "Indian pooja items, garlands and fresh flowers.", tags: ["Pooja items", "Garlands", "Flowers"], source: "https://www.poyst.com/business/vivek-flowers" },
  { name: "Snow Lotus", category: "puja-items", city: "Frisco", address: "11691 Independence Pkwy, Ste. 100", about: "Silver items crafted in India, including pooja items, home decor, dinner sets, jewelry and gifts.", tags: ["Silver", "Pooja items", "Gifts"], source: `${CI}/dallas-fort-worth/frisco/business/2025/07/03/snow-lotus-sells-silver-indian-gifts-jewelry-in-frisco` },

  // ---------------------------------------------------------------- Banquet halls
  { name: "Kuchipudi Indian Kitchen – Banquet Hall", category: "hall-rentals", city: "Irving", address: "1102 W Lyndon B Johnson Fwy", about: "A banquet hall inside a South Indian restaurant in Las Colinas; minimum 40 guests.", tags: ["Banquet hall", "South Indian"], source: "https://tagvenue.com/us/rooms/dallas/50288/kuchipudi-indian-kitchen/banquet-hall" },
  { name: "BhetGhat Restaurant Bar & Banquet", category: "hall-rentals", city: "Irving", about: "A Nepalese-Indian restaurant with a banquet hall for up to 225 people.", tags: ["Banquet hall", "Nepali"], source: "https://eventective.com/irving-tx/bhetghat-restaurant-bar-banquet-762601.html" },
  { name: "SLPS Event Center", category: "hall-rentals", city: "Irving", address: "1910 N Britain Rd", about: "An event center with banquet halls for private events.", tags: ["Banquet hall"], source: "https://www.tagvenue.com/us/rooms/irving/58608/slps-event-center/hall-a-ramji" },
  { name: "Mayuri Indian Restaurant – Banquet Hall", category: "hall-rentals", city: "Irving", about: "An Indian restaurant with a banquet hall for up to 100 guests.", tags: ["Banquet hall"], source: "https://www.cvent.com/venues/en-US/irving/restaurant/mayuri-indian-restaurant-irving/venue-1d1b5d3d-7ec3-4a98-906e-5d8db017a1f3" },

  // ---------------------------------------------------------------- Parents & seniors
  { name: "Bharatiya Nivas", category: "senior-centers", city: "Fort Worth", about: "An Indian-inspired senior living community that hosts community events for seniors.", tags: ["Senior living", "Indian community"], source: "https://www.newindiaabroad.com/news/iant-hosts-senior-citizens-event-in-texas-bharatiya-nivas" },
  { name: "Partners Adult Day Care", category: "adult-day-care", city: "Plano", address: "2109 W Spring Creek Pkwy, Suite 300", about: "A state-licensed adult day care with activities, meals and transportation.", tags: ["Adult day care", "Transportation"], source: "https://www.care.com/b/l/partners-adult-day-care/plano-tx" },
  { name: "Encore Memory Care Day Center", category: "adult-day-care", city: "Plano", address: "6505 W Plano Pkwy, #116", about: "An adult day center for people living with memory loss.", tags: ["Adult day care", "Memory care"], source: "https://www.caring.com/senior-living/texas/plano/encore-memory-care-day-center-75093" },
  { name: "Friend's Place Adult Day Services", category: "adult-day-care", city: "Richardson", address: "1960 Nantucket Dr", about: "An adult day care program in Richardson.", tags: ["Adult day care"], source: "https://www.caring.com/senior-living/adult-day-care/texas/plano" },
];
