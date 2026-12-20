/**
 * Wedding & event services: 30 vendor categories, the services under each (ticked by vendors,
 * stored as listing tags and used as filters), and the event types families search by.
 * `category` is the directory category slug the tile searches; most live under "event-services",
 * a few reuse existing categories elsewhere (catering, sweets, jewelry, puja items, travel agents).
 */
export interface WeddingCategory {
  key: string;
  name: string;
  /** One or more directory category slugs, comma separated. */
  category: string;
  hint: string;
  services: string[];
}

export const WEDDING_CATEGORIES: WeddingCategory[] = [
  { key: "planning", name: "Wedding Planning", category: "event-planners", hint: "Planners, coordinators", services: ["Wedding Planners", "Event Planners", "Wedding Coordinators", "Destination Wedding Planners"] },
  { key: "venues", name: "Venues", category: "venues", hint: "Banquet halls, temples, ranches", services: ["Banquet Halls", "Convention Centers", "Hotel Ballrooms", "Resorts", "Temple Venues", "Outdoor Venues", "Ranch Venues", "Community Centers"] },
  { key: "catering", name: "Catering", category: "catering", hint: "South & North Indian, live stations", services: ["South Indian Catering", "North Indian Catering", "Vegetarian Catering", "Non-Vegetarian Catering", "Gujarati Catering", "Punjabi Catering", "Jain Catering", "Halal Catering", "Live Food Stations", "Food Trucks"] },
  { key: "decor", name: "Decorations", category: "decor", hint: "Mandap, stage, floral", services: ["Mandap Decorators", "Stage Decorators", "Floral Decorators", "Haldi Decorators", "Mehendi Decorators", "Sangeet Decorators", "Reception Decorators", "Balloon Decorators"] },
  { key: "photography", name: "Photography", category: "photo-video", hint: "Wedding, candid, pre-wedding", services: ["Wedding Photographers", "Candid Photographers", "Engagement Photographers", "Pre-Wedding Photographers", "Family Photographers"] },
  { key: "videography", name: "Videography", category: "videography", hint: "Cinematic, drone, live stream", services: ["Wedding Videographers", "Cinematic Videographers", "Drone Videographers", "Live Streaming", "Wedding Reel Creators"] },
  { key: "makeup", name: "Makeup & Beauty", category: "bridal-makeup", hint: "Bridal makeup, hair, draping", services: ["Bridal Makeup Artists", "Hair Stylists", "Saree Draping", "Groom Styling", "Nail Artists", "Mobile Beauty Services"] },
  { key: "mehendi", name: "Mehendi", category: "mehndi", hint: "Bridal & party henna", services: ["Bridal Mehendi Artists", "Party Mehendi Artists", "Traditional Henna Artists"] },
  { key: "religious", name: "Religious Services", category: "priests,astrology", hint: "Priests, purohits, officiants", services: ["Hindu Priests", "Telugu Purohits", "Tamil Priests", "Gujarati Priests", "Sikh Wedding Services", "Muslim Nikah Officiants", "Christian Wedding Officiants", "Astrology Services"] },
  { key: "puja-supplies", name: "Puja & Ceremony Supplies", category: "puja-items", hint: "Samagri, havan, rituals", services: ["Puja Samagri", "Wedding Ritual Accessories", "Havan Supplies", "Traditional Ceremony Supplies"] },
  { key: "flowers", name: "Flowers & Garlands", category: "flowers-garlands", hint: "Garlands, jasmine, toran", services: ["Wedding Garlands", "Fresh Flowers", "Jasmine Flowers", "Bridal Bouquets", "Floral Jewelry", "Traditional Toran"] },
  { key: "fashion", name: "Bridal & Groom Fashion", category: "bridal-fashion", hint: "Sarees, lehengas, sherwanis", services: ["Bridal Sarees", "Bridal Lehengas", "Groom Sherwanis", "Traditional Indian Clothing", "Clothing Rentals", "Tailoring"] },
  { key: "jewelry", name: "Jewelry & Accessories", category: "jewelry", hint: "Gold, diamond, rentals", services: ["Gold Jewelry", "Diamond Jewelry", "Artificial Jewelry", "Bridal Jewelry", "Jewelry Rentals", "Bridal Accessories"] },
  { key: "music", name: "DJ & Music", category: "djs-music", hint: "DJs, dhol, nadaswaram", services: ["Bollywood DJs", "Telugu DJs", "Punjabi DJs", "Live Bands", "Dhol Players", "Nadaswaram", "Shehnai Players", "Live Singers"] },
  { key: "entertainment", name: "Entertainment", category: "entertainment", hint: "Emcees, dancers, magicians", services: ["Emcees", "Anchors", "Dance Performers", "Classical Dancers", "Magicians", "Kids' Entertainment", "Karaoke"] },
  { key: "choreography", name: "Dance & Choreography", category: "choreography", hint: "Sangeet, couple dances", services: ["Wedding Choreographers", "Sangeet Choreographers", "Couple Dance Instructors", "Group Dance Instructors"] },
  { key: "baraat", name: "Baraat Services", category: "baraat", hint: "Horses, carriages, palki", services: ["Baraat Horses", "Horse Carriages", "Baraat DJs", "Baraat Procession Services", "Palki Services"] },
  { key: "transportation", name: "Transportation", category: "wedding-transport", hint: "Limos, vintage cars, shuttles", services: ["Limousine Services", "Luxury Cars", "Vintage Cars", "Party Buses", "Guest Shuttles", "Airport Transfers", "Valet Parking"] },
  { key: "lighting-av", name: "Lighting & Audio Visual", category: "lighting-av", hint: "Sound, LED, effects", services: ["Sound Systems", "Stage Lighting", "LED Screens", "LED Dance Floors", "Projectors", "Special Effects"] },
  { key: "photo-booths", name: "Photo Booths", category: "photo-booths", hint: "360, mirror, digital", services: ["Traditional Photo Booths", "360 Photo Booths", "Mirror Photo Booths", "Digital Photo Booths"] },
  { key: "rentals", name: "Event Rentals", category: "event-rentals", hint: "Mandap, tents, chairs", services: ["Mandap Rentals", "Tent Rentals", "Tables and Chairs", "Stage Rentals", "Furniture Rentals", "Linens", "Dinnerware", "Dance Floor Rentals"] },
  { key: "invitations", name: "Invitations & Printing", category: "invitations", hint: "Cards, digital, signage", services: ["Wedding Invitations", "Digital Invitations", "Video Invitations", "Welcome Boards", "Wedding Signage", "Custom Printing"] },
  { key: "gifts", name: "Wedding Gifts", category: "wedding-gifts", hint: "Return gifts, thamboolam", services: ["Return Gifts", "Gift Hampers", "Personalized Gifts", "Silver Gifts", "Thamboolam Bags", "Gift Packing"] },
  { key: "sweets", name: "Sweets & Bakery", category: "sweets-bakery", hint: "Sweets, cakes, dessert stations", services: ["Indian Sweets", "Wedding Cakes", "Customized Cakes", "Dessert Stations", "Sweet Boxes"] },
  { key: "beverages", name: "Beverage Services", category: "beverage-services", hint: "Bars, chai, mocktails", services: ["Bartenders", "Mocktail Stations", "Mobile Bars", "Coffee Stations", "Chai Stations", "Juice Stations"] },
  { key: "accommodation", name: "Accommodation", category: "wedding-accommodation", hint: "Hotels, room blocks", services: ["Hotels", "Guest Accommodation", "Hotel Room Blocks", "Vacation Rentals", "Bridal Suites"] },
  { key: "hospitality", name: "Hospitality Services", category: "hospitality-staffing", hint: "Guest management, staff", services: ["Guest Management", "Serving Staff", "Childcare", "Event Staffing"] },
  { key: "support", name: "Security & Event Support", category: "event-support", hint: "Security, parking, cleanup", services: ["Event Security", "Parking Management", "Cleaning Services", "Setup and Teardown Services"] },
  { key: "documentation", name: "Marriage & Documentation", category: "marriage-documentation", hint: "Officiants, registration", services: ["Marriage Officiants", "Marriage Registration Assistance", "Wedding Insurance"] },
  { key: "travel", name: "Travel & Honeymoon", category: "travel-agents", hint: "Honeymoon, group travel", services: ["Travel Agents", "Honeymoon Packages", "Destination Wedding Travel", "Group Travel"] },
];

/** The main navigation order for the Wedding Services page. */
export const WEDDING_NAV = ["venues", "catering", "decor", "photography", "makeup", "mehendi", "religious", "music", "fashion", "jewelry", "rentals", "transportation"] as const;

/** Events within a wedding. Filters, not vendor categories. */
export const WEDDING_EVENT_TYPES = [
  "Engagement / Nischitartham",
  "Pellikuthuru",
  "Pellikoduku",
  "Haldi",
  "Mehendi",
  "Sangeet",
  "Mangala Snanam",
  "Baraat",
  "Wedding Ceremony",
  "Reception",
  "Satyanarayana Vratham",
  "Bridal Shower",
  "Bachelor Party",
  "Bachelorette Party",
  "Welcome Dinner",
  "Post-Wedding Brunch",
] as const;

const BY_SLUG = new Map<string, WeddingCategory>();
for (const w of WEDDING_CATEGORIES) for (const s of w.category.split(",")) BY_SLUG.set(s, w);

/** The wedding category a directory category slug belongs to, if any. */
export const weddingCategoryForSlug = (slug: string | null | undefined) => (slug ? BY_SLUG.get(slug) : undefined);
export const weddingCategory = (key: string | null | undefined) => WEDDING_CATEGORIES.find((w) => w.key === key);
/** Every directory slug a provider may list under "services offered". */
export const WEDDING_SERVICE_SLUGS = [...BY_SLUG.keys()];
