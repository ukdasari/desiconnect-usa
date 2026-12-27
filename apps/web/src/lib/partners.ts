// Businesses shown in the partner panel beside the page content (strip at the bottom on smaller screens).
// Each partner shows on one city's pages (`market`, Dallas–Fort Worth by default).
// To add a logo: put the file in src/assets/partners/, import it here and set `logo`. Without a logo the
// panel shows the business name. Leave `href` out until the website address is confirmed.
import { LIVE_MARKETS } from "@desiconnect/contracts";
import agFintax from "@/assets/partners/agfintax.png";
import somireddyLaw from "@/assets/partners/somireddy-law.png";
import farm2cook from "@/assets/partners/farm2cook.png";
import baseraGrand from "@/assets/partners/basera-grand.png";
import earlyDmv from "@/assets/partners/earlydmv.png";
import insuguru from "@/assets/partners/insuguru.png";
import jatara from "@/assets/partners/jatara.png";
import ruchira from "@/assets/partners/ruchira.png";
import rotateSocial from "@/assets/partners/rotate-social.png";
import vinessaEvents from "@/assets/partners/vinessa-events.png";
import visitorsGuru from "@/assets/partners/visitors-guru.png";
import yoloEntertainments from "@/assets/partners/yolo-entertainments.png";

type ImageSource = string | { src: string };

export interface Partner {
  name: string;
  /** Short description shown under the name when there is no logo. */
  kind: string;
  href?: string;
  logo?: ImageSource;
  /** Logos drawn for dark backgrounds get a dark tile. */
  dark?: boolean;
  /** Tile colour behind the logo, to match a logo that has its own background (overrides `dark`). */
  tile?: string;
  /** Taller, less wide logos (about 2:1) get more height so they read at the same size as wide ones. */
  tall?: boolean;
  /** City (market slug) whose pages show the tile; Dallas–Fort Worth when left out. */
  market?: string;
}

export const PARTNERS_HEADING = "Proudly supported by";

/** City pages in Texas, for partners that serve the whole state. */
const TEXAS_MARKETS = ["dfw", "houston", "austin", "san-antonio"];

/** Every live city page, for partners shown nationwide. */
const ALL_MARKETS = LIVE_MARKETS.map((m) => m.slug);

export const PARTNERS: Partner[] = [
  // Nationwide: shown on every city's pages (and each city's card on 1stopdesi.com).
  ...ALL_MARKETS.map((market) => ({ name: "Somireddy Law Group", kind: "Law firm", href: "https://somireddylaw.com/", logo: somireddyLaw, market })),
  ...ALL_MARKETS.map((market) => ({ name: "AG FinTax", kind: "Financial & tax services", href: "https://www.agfintax.com/", logo: agFintax, tall: true, market })),
  { name: "Vinessa Events", kind: "Weddings, events & catering, Plano", href: "https://vinessaevents.com/", logo: vinessaEvents, tall: true },
  { name: "Basera Grand Kitchen + Bar", kind: "Indian kitchen + bar", href: "https://baseragrand.com/", logo: baseraGrand, tile: "#0d0d0d", tall: true },
  { name: "Visitors Guru", kind: "Visitor insurance", logo: visitorsGuru, dark: true },
  { name: "Insuguru Insurance Services", kind: "Insurance", logo: insuguru },
  { name: "Rotate Social", kind: "Indian culinary lounge", href: "https://rotatesocial.com/", logo: rotateSocial, tile: "#4a1d0b", tall: true },
  { name: "Jatara Indian Kitchen", kind: "Indian kitchen", href: "https://jataratx.com/", logo: jatara, tile: "#0a0a0a", tall: true },
  { name: "Farm2Cook", kind: "Fresh halal meat store, Frisco & Plano", href: "https://farm2cook.com/", logo: farm2cook, tall: true },
  { name: "Ruchira Indian Cuisine", kind: "Indian restaurant", href: "https://www.ruchiraindiancuisine.com/", logo: ruchira },
  { name: "Yolo Entertainments", kind: "Entertainment & events", logo: yoloEntertainments, tile: "#10236f", tall: true },
  // Texas-wide: earlier Texas DPS (driver's license) appointments, shown on every Texas city.
  ...TEXAS_MARKETS.map((market) => ({ name: "EarlyDMV", kind: "Earlier Texas DPS appointments", href: "https://earlydmv.com/", logo: earlyDmv, market })),
];

export const imageSrc = (img: ImageSource) => (typeof img === "string" ? img : img.src);

/**
 * Media partners (newspapers, magazines, radio, TV, YouTube channels and community media) shown in their
 * own section near the bottom of each city's home page. The section stays hidden while this list is empty.
 * Leave `market` out to show a partner on every city, or set it to a city slug ("dfw", "nj", ...).
 * Logos go in src/assets/partners/ like the business partners above.
 */
export interface MediaPartner extends Omit<Partner, "market" | "tall"> {
  market?: string;
}

export const MEDIA_PARTNERS: MediaPartner[] = [
  { name: "TV9 Telugu", kind: "Telugu news channel", href: "https://tv9telugu.com/" },
  { name: "Mahaa News", kind: "Telugu news channel" },
  { name: "ABN Andhra Jyothy", kind: "Telugu news channel", href: "https://www.andhrajyothy.com/" },
  { name: "NTV Telugu", kind: "Telugu news channel", href: "https://ntvtelugu.com/" },
];
