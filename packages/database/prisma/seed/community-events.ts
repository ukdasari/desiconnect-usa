// Real upcoming Desi community events in Dallas–Fort Worth and Central/North New Jersey, compiled on 2026-12-12 from
// public listings (organizers' own sites, Sulekha Events, library calendars and community news). Each event links
// to where it was found so people can check details and buy tickets with the organizer.
//
// Rules:
// - Only events with a stated date. A venue is included only when a source stated one ("Venue to be announced" otherwise).
// - Times are local, written with their UTC offset (Central −06:00, Eastern −05:00).
// - 1StopDesi is not the organizer. The description says so, and organizers can claim the listing.
export interface CommunityEventSeed {
  title: string;
  organizer: string;
  sub: "festivals" | "concerts" | "religious";
  city: string;
  state: "TX" | "NJ";
  venue: string;
  address?: string;
  startAt: string;
  endAt?: string;
  isFree: boolean;
  priceText?: string;
  languages: string[];
  about: string;
  source: string;
}

export const COMMUNITY_EVENTS: CommunityEventSeed[] = [
  // ---------------------------------------------------------------- Dallas–Fort Worth
  {
    title: "REVOLUTION: Bollywood New Year's Eve Party 2027",
    organizer: "Event organizer on Sulekha Events",
    sub: "concerts", city: "Plano", state: "TX", venue: "Bottle Rocket – The Shops at Legacy",
    startAt: "2026-12-31T21:00:00-06:00", isFree: false, priceText: "From $25", languages: ["Hindi", "English"],
    about: "A Bollywood New Year's Eve party in Plano with DJ Raj and DJ Rzon.",
    source: "https://events.sulekha.com/dallas-tx",
  },
  {
    title: "DFWMM Sankrant 2027",
    organizer: "Dallas Fort Worth Marathi Mandal (DFWMM)",
    sub: "festivals", city: "Dallas", state: "TX", venue: "Venue to be announced",
    startAt: "2027-01-16T08:00:00-06:00", isFree: false, priceText: "Tickets on DFWMM's site", languages: ["Marathi"],
    about: "The Marathi community's Makar Sankranti celebration in Dallas–Fort Worth, hosted by DFWMM.",
    source: "https://dfwmm.org/event-list",
  },
  {
    title: "Imran Khan Live in Dallas",
    organizer: "Event organizer on Sulekha Events",
    sub: "concerts", city: "Irving", state: "TX", venue: "Rayleigh Underground",
    startAt: "2027-01-23T21:00:00-06:00", isFree: false, priceText: "From $50", languages: ["Punjabi", "Hindi"],
    about: "The Punjabi singer Imran Khan performs live in Irving.",
    source: "https://events.sulekha.com/dallas-tx",
  },
  {
    title: "India Day 2027",
    organizer: "India Association of North Texas (IANT)",
    sub: "festivals", city: "Dallas", state: "TX", venue: "Venue to be announced",
    startAt: "2027-01-30T10:00:00-06:00", endAt: "2027-01-30T21:00:00-06:00", isFree: true, languages: ["English", "Hindi"],
    about: "IANT's India Day, a full day of community performances in North Texas. IANT is taking choreographer and performance registrations.",
    source: "https://iant.org/",
  },
  {
    title: "NATS 9th America Telugu Sambaralu",
    organizer: "North America Telugu Society (NATS)",
    sub: "festivals", city: "Dallas", state: "TX", venue: "Dallas Convention Center",
    startAt: "2027-05-28T10:00:00-05:00", endAt: "2027-05-30T22:00:00-05:00", isFree: false, priceText: "Registration with NATS", languages: ["Telugu"],
    about: "A three-day national Telugu convention with cultural programs, concerts and community sessions, held in Dallas. Daily schedule to be announced by NATS.",
    source: "https://www.telugupeople.com/news/news.asp?newsId=109266",
  },

  // ---------------------------------------------------------------- New Jersey
  {
    title: "Midnight in Dubai – A Royal Bollywood Affair (New Year's Eve 2027)",
    organizer: "Event organizer on Sulekha Events",
    sub: "concerts", city: "Piscataway", state: "NJ", venue: "Deewan Banquet",
    startAt: "2026-12-31T20:00:00-05:00", isFree: false, priceText: "From $45", languages: ["Hindi", "English"],
    about: "A Bollywood New Year's Eve party in Piscataway.",
    source: "https://events.sulekha.com/edison-nj",
  },
  {
    title: "New Year Eve 2027 – Bollywood Bash",
    organizer: "Event organizer on Sulekha Events",
    sub: "concerts", city: "Monroe Township", state: "NJ", venue: "Forsgate Country Club",
    startAt: "2026-12-31T20:00:00-05:00", endAt: "2027-01-01T01:00:00-05:00", isFree: false, priceText: "$49 – $1,399", languages: ["Hindi", "English"],
    about: "A Bollywood New Year's Eve celebration at Forsgate Country Club.",
    source: "https://events.sulekha.com/event-tickets_in-and-near_edison-nj",
  },
  {
    title: "Jersey Bollywood NYE 2027 at Panash Nightclub",
    organizer: "Event organizer on Sulekha Events",
    sub: "concerts", city: "New Brunswick", state: "NJ", venue: "Panash Nightclub", address: "13 Paterson Street",
    startAt: "2026-12-31T21:00:00-05:00", endAt: "2027-01-01T02:00:00-05:00", isFree: false, priceText: "From $34.99", languages: ["Hindi", "English"],
    about: "A Bollywood New Year's Eve night in New Brunswick.",
    source: "https://events.sulekha.com/new-jersey-area",
  },
  {
    title: "Harvest Rhythms: A Sankranti Celebration",
    organizer: "Sri Samaya Performing & Visual Arts Academy",
    sub: "festivals", city: "Edison", state: "NJ", venue: "North Edison Branch Library", address: "777 Grove Ave",
    startAt: "2027-01-23T14:30:00-05:00", endAt: "2027-01-23T17:00:00-05:00", isFree: true, languages: ["English"],
    about: "A free family showcase of Indian classical performing arts celebrating Makar Sankranti. Registration is suggested.",
    source: "https://oazis.app/evenements/harvest-rhythms-a-sankranti-celebration",
  },
  {
    title: "USA's Got Latent",
    organizer: "Event organizer on Sulekha Events",
    sub: "concerts", city: "Edison", state: "NJ", venue: "Venue to be announced",
    startAt: "2027-01-30T17:30:00-05:00", endAt: "2027-01-30T22:30:00-05:00", isFree: false, priceText: "Tickets on Sulekha", languages: ["Hindi", "English"],
    about: "A Desi talent and comedy show in Edison.",
    source: "https://events.sulekha.com/elizabeth-nj",
  },
];
