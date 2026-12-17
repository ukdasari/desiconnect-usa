import type { CredentialType, ListingKind } from "./enums";

export interface SubcategoryDefinition {
  slug: string;
  name: string;
}

export interface CategoryDefinition {
  slug: string;
  name: string;
  /** Short line shown on category cards. */
  tagline: string;
  /** Icon name from lucide (https://lucide.dev). Rendered by the web and mobile apps. */
  icon: string;
  /** The listing shape used in this category. */
  kind: ListingKind;
  /**
   * Regulated categories (legal, insurance, medical, tax) must show license/verification
   * information and a disclaimer; listings are always reviewed before publishing.
   */
  regulated: boolean;
  /** Credential types a provider in this category is expected to submit. */
  expectedCredentials: CredentialType[];
  subcategories: SubcategoryDefinition[];
}

/** The primary categories. Seeded into the `categories` table; slugs are stable identifiers. */
export const CATEGORIES: CategoryDefinition[] = [
  {
    slug: "events",
    name: "Events",
    tagline: "Festivals, concerts, cultural and community events",
    icon: "calendar-heart",
    kind: "EVENT",
    regulated: false,
    expectedCredentials: [],
    subcategories: [
      { slug: "festivals", name: "Festivals" },
      { slug: "concerts", name: "Concerts & Shows" },
      { slug: "religious", name: "Religious & Spiritual" },
      { slug: "networking", name: "Networking" },
      { slug: "kids-family", name: "Kids & Family" },
    ],
  },
  {
    slug: "event-services",
    name: "Event Management",
    tagline: "Planners, decor, photo, DJs and more for weddings and events",
    icon: "party-popper",
    kind: "SERVICE",
    regulated: false,
    expectedCredentials: ["BUSINESS_LICENSE"],
    subcategories: [
      { slug: "event-planners", name: "Event Planners" },
      { slug: "decor", name: "Decor, Mandap & Rentals" },
      { slug: "photo-video", name: "Photo & Video" },
      { slug: "djs-music", name: "DJs & Music" },
      { slug: "mehndi", name: "Mehndi Artists" },
      { slug: "bridal-makeup", name: "Bridal Makeup" },
      { slug: "venues", name: "Venues & Banquet Halls" },
      { slug: "priests", name: "Priests & Pandits" },
      { slug: "invitations", name: "Invitations & Printing" },
      { slug: "astrology", name: "Astrology & Vastu" },
    ],
  },
  {
    slug: "jobs",
    name: "Jobs",
    tagline: "Find work or hire from the community",
    icon: "briefcase",
    kind: "JOB",
    regulated: false,
    expectedCredentials: [],
    subcategories: [
      { slug: "technology", name: "Technology" },
      { slug: "healthcare-jobs", name: "Healthcare" },
      { slug: "retail-hospitality", name: "Retail & Hospitality" },
      { slug: "finance-jobs", name: "Finance & Accounting" },
      { slug: "other-jobs", name: "Other" },
    ],
  },
  {
    slug: "real-estate",
    name: "Real Estate",
    tagline: "Rentals, homes for sale and roommates",
    icon: "home",
    kind: "PROPERTY",
    regulated: false,
    expectedCredentials: ["REAL_ESTATE_LICENSE"],
    subcategories: [
      { slug: "rentals", name: "Rentals" },
      { slug: "for-sale", name: "For Sale" },
      { slug: "roommates", name: "Roommates" },
      { slug: "commercial", name: "Commercial" },
    ],
  },
  {
    slug: "realtors",
    name: "Realtors",
    tagline: "Licensed agents for buying, selling and leasing",
    icon: "key-round",
    kind: "SERVICE",
    regulated: true,
    expectedCredentials: ["REAL_ESTATE_LICENSE"],
    subcategories: [
      { slug: "home-buying", name: "Buying a Home" },
      { slug: "home-selling", name: "Selling a Home" },
      { slug: "leasing-agents", name: "Rentals & Leasing" },
      { slug: "new-construction", name: "New Construction" },
      { slug: "investment-properties", name: "Investment Properties" },
      { slug: "commercial-realty", name: "Commercial Realty" },
      { slug: "property-management", name: "Property Management" },
      { slug: "relocation", name: "Relocation" },
      { slug: "luxury-homes", name: "Luxury Homes" },
    ],
  },
  {
    slug: "insurance",
    name: "Insurance",
    tagline: "Licensed agents for auto, home, health and life",
    icon: "shield-check",
    kind: "SERVICE",
    regulated: true,
    expectedCredentials: ["INSURANCE_LICENSE"],
    subcategories: [
      { slug: "auto-insurance", name: "Auto" },
      { slug: "home-insurance", name: "Home & Renters" },
      { slug: "health-insurance", name: "Health" },
      { slug: "life-insurance", name: "Life" },
      { slug: "visitor-insurance", name: "Visitor / Parents" },
    ],
  },
  {
    slug: "lawyers",
    name: "Lawyers",
    tagline: "Attorneys for family, business, real estate and more",
    icon: "scale",
    kind: "SERVICE",
    regulated: true,
    expectedCredentials: ["BAR_ADMISSION"],
    subcategories: [
      { slug: "family-law", name: "Family Law" },
      { slug: "business-law", name: "Business Law" },
      { slug: "real-estate-law", name: "Real Estate Law" },
      { slug: "criminal-defense", name: "Criminal Defense" },
      { slug: "personal-injury", name: "Personal Injury" },
    ],
  },
  {
    slug: "immigration",
    name: "Immigration",
    tagline: "Immigration attorneys and trusted resources",
    icon: "plane-landing",
    kind: "SERVICE",
    regulated: true,
    expectedCredentials: ["BAR_ADMISSION"],
    subcategories: [
      { slug: "work-visas", name: "Work Visas (H-1B, L-1)" },
      { slug: "green-cards", name: "Green Cards" },
      { slug: "family-immigration", name: "Family Immigration" },
      { slug: "citizenship", name: "Citizenship" },
      { slug: "students", name: "Student Visas" },
    ],
  },
  {
    slug: "shopping",
    name: "Shopping",
    tagline: "Grocery, clothing, jewelry and specialty stores",
    icon: "shopping-bag",
    kind: "SERVICE",
    regulated: false,
    expectedCredentials: ["BUSINESS_LICENSE"],
    subcategories: [
      { slug: "grocery", name: "Grocery" },
      { slug: "clothing", name: "Clothing & Sarees" },
      { slug: "jewelry", name: "Jewelry" },
      { slug: "puja-items", name: "Puja Items" },
    ],
  },
  {
    slug: "emergency",
    name: "Emergency",
    tagline: "911, 988 and non-emergency help",
    icon: "siren",
    kind: "RESOURCE",
    regulated: false,
    expectedCredentials: [],
    subcategories: [
      { slug: "crisis-lines", name: "Crisis Lines" },
      { slug: "community-help", name: "Community Help" },
      { slug: "consulate", name: "Consulate Services" },
    ],
  },
  {
    slug: "healthcare",
    name: "Healthcare",
    tagline: "Doctors and clinics by specialty and language",
    icon: "stethoscope",
    kind: "SERVICE",
    regulated: true,
    expectedCredentials: ["MEDICAL_LICENSE"],
    subcategories: [
      { slug: "primary-care", name: "Primary Care" },
      { slug: "pediatrics", name: "Pediatrics" },
      { slug: "dentists", name: "Dentists" },
      { slug: "mental-health", name: "Mental Health" },
      { slug: "ayurveda", name: "Ayurveda & Wellness" },
      { slug: "womens-health", name: "Women's Health" },
      { slug: "eye-care", name: "Eye Care" },
      { slug: "physical-therapy", name: "Physical Therapy" },
      { slug: "pharmacies", name: "Pharmacies" },
      { slug: "home-health", name: "Home Health & Elder Care" },
      { slug: "yoga-fitness", name: "Yoga & Fitness" },
    ],
  },
  {
    slug: "food",
    name: "Food",
    tagline: "Restaurants, catering and tiffin services",
    icon: "utensils",
    kind: "SERVICE",
    regulated: false,
    expectedCredentials: ["BUSINESS_LICENSE"],
    subcategories: [
      { slug: "restaurants", name: "Restaurants" },
      { slug: "catering", name: "Catering" },
      { slug: "tiffin", name: "Tiffin Services" },
      { slug: "sweets-bakery", name: "Sweets & Bakery" },
      { slug: "home-chefs", name: "Home Chefs & Cooking Classes" },
    ],
  },
  {
    slug: "travel",
    name: "Travel",
    tagline: "Travel agents, rides and moving services",
    icon: "plane",
    kind: "SERVICE",
    regulated: false,
    expectedCredentials: ["BUSINESS_LICENSE"],
    subcategories: [
      { slug: "travel-agents", name: "Travel Agents" },
      { slug: "airport-rides", name: "Airport Rides" },
      { slug: "movers", name: "Movers" },
      { slug: "visa-services", name: "Visa & Passport Paperwork" },
      { slug: "drivers-license", name: "Driver's License & DMV" },
      { slug: "courier-shipping", name: "Courier & Shipping to India" },
      { slug: "notary", name: "Notary" },
      { slug: "translation", name: "Translation & Apostille" },
    ],
  },
  {
    slug: "education",
    name: "Education",
    tagline: "Tutors, classes and training providers",
    icon: "graduation-cap",
    kind: "SERVICE",
    regulated: false,
    expectedCredentials: [],
    subcategories: [
      { slug: "tutoring", name: "Tutoring" },
      { slug: "music-dance", name: "Music & Dance" },
      { slug: "languages", name: "Language Classes" },
      { slug: "it-training", name: "IT Training" },
      { slug: "college-counseling", name: "SAT & College Counseling" },
      { slug: "career-coaching", name: "Resume & Career Coaching" },
      { slug: "credential-evaluation", name: "Credential Evaluation" },
      { slug: "vedic-classes", name: "Sanskrit & Vedic Classes" },
    ],
  },
  {
    slug: "kids",
    name: "Kids & Family",
    tagline: "Nannies, daycare, sports, classes and camps",
    icon: "baby",
    kind: "SERVICE",
    regulated: false,
    expectedCredentials: ["BUSINESS_LICENSE"],
    subcategories: [
      { slug: "cricket-academies", name: "Cricket Academies" },
      { slug: "kids-sports", name: "Sports & Swimming" },
      { slug: "chess-stem", name: "Chess, Coding & Robotics" },
      { slug: "bal-vihar", name: "Culture & Bal Vihar" },
      { slug: "camps", name: "Camps" },
      { slug: "childcare", name: "Daycare & Preschool" },
      { slug: "nannies", name: "Nannies & Babysitters" },
      { slug: "postpartum-care", name: "Newborn & Postpartum Care" },
      { slug: "after-school", name: "After-School Programs" },
      { slug: "martial-arts", name: "Martial Arts & Karate" },
      { slug: "art-classes", name: "Art & Craft Classes" },
      { slug: "abacus", name: "Abacus & Mental Math" },
      { slug: "public-speaking", name: "Public Speaking, Debate & Competitions" },
      { slug: "child-therapy", name: "Speech, OT & ABA Therapy" },
      { slug: "birthday-parties", name: "Birthday Parties & Entertainers" },
    ],
  },
  {
    slug: "home-services",
    name: "Home Services",
    tagline: "Repairs, roofing, remodeling, lawn and more",
    icon: "wrench",
    kind: "SERVICE",
    regulated: false,
    expectedCredentials: ["CONTRACTOR_LICENSE"],
    subcategories: [
      { slug: "hvac", name: "HVAC" },
      { slug: "plumbing", name: "Plumbing" },
      { slug: "electrical", name: "Electrical" },
      { slug: "cleaning", name: "Cleaning" },
      { slug: "handyman", name: "Handyman & Repairs" },
      { slug: "roofing", name: "Roofing" },
      { slug: "remodeling", name: "Remodeling & Contractors" },
      { slug: "painting", name: "Painting" },
      { slug: "flooring", name: "Flooring & Tile" },
      { slug: "foundation", name: "Foundation Repair" },
      { slug: "windows-doors", name: "Windows & Doors" },
      { slug: "garage-doors", name: "Garage Doors" },
      { slug: "fencing", name: "Fencing" },
      { slug: "appliance-repair", name: "Appliance Repair" },
      { slug: "pest-control", name: "Pest Control" },
      { slug: "water-heaters", name: "Water Heaters" },
      { slug: "solar", name: "Solar" },
      { slug: "security-smart-home", name: "Security & Smart Home" },
      { slug: "interior-design", name: "Interior Design" },
      { slug: "cooks", name: "Cooks & Home Chefs for Hire" },
      { slug: "housekeeping", name: "Maids & Housekeeping" },
      { slug: "laundry-ironing", name: "Laundry & Ironing" },
      { slug: "home-organizers", name: "Home Organizers" },
      { slug: "tv-installation", name: "TV, Furniture & Installation" },
      { slug: "landscaping", name: "Landscaping & Lawn Care" },
      { slug: "tree-service", name: "Tree Service" },
      { slug: "irrigation", name: "Irrigation & Sprinklers" },
      { slug: "pool-service", name: "Pool Service" },
      { slug: "gutters", name: "Gutters" },
      { slug: "pressure-washing", name: "Pressure Washing" },
      { slug: "holiday-lighting", name: "Holiday Lighting" },
    ],
  },
  {
    slug: "auto",
    name: "Auto Services",
    tagline: "Mechanics, body shops, tires, detailing",
    icon: "car",
    kind: "SERVICE",
    regulated: false,
    expectedCredentials: [],
    subcategories: [
      { slug: "car-repair", name: "Car Repair & Mechanics" },
      { slug: "body-shop", name: "Body Shop & Collision" },
      { slug: "tires", name: "Tires & Alignment" },
      { slug: "oil-change", name: "Oil Change" },
      { slug: "car-wash", name: "Car Wash & Detailing" },
      { slug: "towing", name: "Towing & Roadside" },
      { slug: "car-dealers", name: "Car Dealers" },
      { slug: "driving-schools", name: "Driving Schools" },
    ],
  },
  {
    slug: "beauty",
    name: "Beauty & Personal Care",
    tagline: "Salons, threading, spas, tailoring",
    icon: "scissors",
    kind: "SERVICE",
    regulated: false,
    expectedCredentials: [],
    subcategories: [
      { slug: "salons", name: "Salons & Threading" },
      { slug: "spas", name: "Spas & Massage" },
      { slug: "tailoring", name: "Tailoring & Blouse Stitching" },
    ],
  },
  {
    slug: "tech-services",
    name: "Tech Help",
    tagline: "Computer and phone repair, IT support, websites",
    icon: "laptop",
    kind: "SERVICE",
    regulated: false,
    expectedCredentials: [],
    subcategories: [
      { slug: "computer-repair", name: "Computer & Phone Repair" },
      { slug: "it-support", name: "IT Support" },
      { slug: "web-design", name: "Web Design & Marketing" },
    ],
  },
  {
    slug: "pets",
    name: "Pets",
    tagline: "Vets, groomers, pet sitting",
    icon: "paw-print",
    kind: "SERVICE",
    regulated: false,
    expectedCredentials: [],
    subcategories: [
      { slug: "veterinarians", name: "Veterinarians" },
      { slug: "pet-grooming", name: "Groomers" },
      { slug: "pet-sitting", name: "Pet Sitting & Boarding" },
    ],
  },
  {
    slug: "finance-taxes",
    name: "Finance & Taxes",
    tagline: "CPAs, tax preparers and financial planners",
    icon: "landmark",
    kind: "SERVICE",
    regulated: true,
    expectedCredentials: ["CPA_LICENSE"],
    subcategories: [
      { slug: "tax-preparation", name: "Tax Preparation" },
      { slug: "cpa", name: "CPAs & Accounting" },
      { slug: "financial-planning", name: "Financial Planning" },
      { slug: "mortgage", name: "Mortgage" },
      { slug: "money-transfer", name: "Money Transfer to India" },
    ],
  },
  {
    slug: "community",
    name: "Community",
    tagline: "Organizations, temples, announcements and volunteering",
    icon: "users",
    kind: "SERVICE",
    regulated: false,
    expectedCredentials: [],
    subcategories: [
      { slug: "organizations", name: "Organizations" },
      { slug: "temples", name: "Temples & Places of Worship" },
      { slug: "volunteering", name: "Volunteering" },
      { slug: "announcements", name: "Announcements" },
      { slug: "funeral-services", name: "Funeral & Cremation" },
      { slug: "puja-services", name: "Puja & Havan Services" },
      { slug: "hall-rentals", name: "Temple & Community Hall Rentals" },
    ],
  },
  {
    slug: "nri-services",
    name: "India & NRI Services",
    tagline: "OCI, passports, PAN, India taxes and property",
    icon: "flag",
    kind: "SERVICE",
    regulated: false,
    expectedCredentials: [],
    subcategories: [
      { slug: "oci-services", name: "OCI Card Help" },
      { slug: "passport-renewal", name: "Indian Passport Renewal" },
      { slug: "pan-aadhaar", name: "PAN & Aadhaar Help" },
      { slug: "power-of-attorney", name: "Power of Attorney for India" },
      { slug: "nri-tax", name: "NRI Tax Filing (India & US)" },
      { slug: "nri-banking", name: "NRE/NRO Accounts & Investing" },
      { slug: "india-property", name: "Property Management in India" },
    ],
  },
  {
    slug: "parents-seniors",
    name: "Parents & Seniors",
    tagline: "Travel companions, airport help, senior care",
    icon: "hand-heart",
    kind: "SERVICE",
    regulated: false,
    expectedCredentials: [],
    subcategories: [
      { slug: "travel-companions", name: "Travel Companions for Parents" },
      { slug: "airport-assist", name: "Airport Meet & Assist" },
      { slug: "adult-day-care", name: "Adult Day Care" },
      { slug: "senior-centers", name: "Senior Centers & Activities" },
      { slug: "elder-caregivers", name: "Caregivers Who Speak Your Language" },
    ],
  },
  {
    slug: "business-services",
    name: "Business Services",
    tagline: "Bookkeeping, payroll, LLC setup, printing",
    icon: "building-2",
    kind: "SERVICE",
    regulated: false,
    expectedCredentials: [],
    subcategories: [
      { slug: "bookkeeping-payroll", name: "Bookkeeping & Payroll" },
      { slug: "business-formation", name: "LLC & Business Setup" },
      { slug: "commercial-cleaning", name: "Commercial Cleaning" },
      { slug: "signage-printing", name: "Signage & Printing" },
    ],
  },
];

export const CATEGORY_SLUGS = CATEGORIES.map((c) => c.slug);

export function getCategory(slug: string): CategoryDefinition | undefined {
  return CATEGORIES.find((c) => c.slug === slug || c.subcategories.some((s) => s.slug === slug));
}

/** Disclaimer shown on regulated listings. Not legal advice; reviewed wording should replace this before launch. */
export const REGULATED_DISCLAIMER =
  "1StopDesi is a directory and does not provide legal, insurance, medical or tax advice. " +
  "Verify a professional's license with the issuing state authority before engaging their services.";

/**
 * A service listing with no business profile behind it was added from public information (for example the
 * restaurant directory) and hasn't been claimed by the business. Nobody at the business would receive requests
 * sent through 1StopDesi, so apps show direct contact details instead of a request form.
 */
export function isUnclaimedListing(l: { kind: string; provider: unknown }): boolean {
  return l.kind === "SERVICE" && !l.provider;
}

export const UNCLAIMED_REQUEST_MESSAGE =
  "This business hasn't claimed its 1StopDesi listing yet, so it can't receive requests here. Contact them directly.";
