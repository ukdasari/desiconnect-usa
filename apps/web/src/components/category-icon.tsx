import { Flag, Baby, KeyRound, PartyPopper, Scissors, PawPrint, Hammer, PaintRoller, TreePine, Bug, Sun, Droplets, Waves, Fence, CarFront, Smartphone, Globe, Heart, Dumbbell, Stamp, Package, Mail, Stars, Wallet, Dog, Lock, Lightbulb, Paintbrush, Tractor,
  BookOpen,
  Building2,
  CakeSlice,
  Calculator,
  Camera,
  Car,
  ChefHat,
  Eye,
  Flame,
  Flower2,
  Gem,
  HandHeart,
  Languages,
  Laptop,
  Leaf,
  Luggage,
  Music,
  Pill,
  Shirt,
  ShoppingCart,
  Smile,
  Soup,
  Sparkles,
  Truck,
  Briefcase,
  CalendarHeart,
  Circle,
  GraduationCap,
  Home,
  Landmark,
  Plane,
  PlaneLanding,
  Scale,
  ShieldCheck,
  ShoppingBag,
  Siren,
  Stethoscope,
  Users,
  Utensils,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import { categoryAccent } from "@desiconnect/ui";
import { cn } from "@/lib/cn";

// Explicit map (not a dynamic lookup) so only these icons are bundled.
const ICONS: Record<string, LucideIcon> = {
  "calendar-heart": CalendarHeart,
  briefcase: Briefcase,
  home: Home,
  "shield-check": ShieldCheck,
  scale: Scale,
  "plane-landing": PlaneLanding,
  "shopping-bag": ShoppingBag,
  siren: Siren,
  stethoscope: Stethoscope,
  "key-round": KeyRound,
  "party-popper": PartyPopper,
  baby: Baby,
  utensils: Utensils,
  plane: Plane,
  "graduation-cap": GraduationCap,
  wrench: Wrench,
  landmark: Landmark,
  users: Users,
  car: Car,
  scissors: Scissors,
  laptop: Laptop,
  "paw-print": PawPrint,
  flag: Flag,
  "hand-heart": HandHeart,
  "building-2": Building2,
};

/** Sharper icons for subcategories, so a sweets shop and a saree store don't share one shopping bag. */
const SUB_ICONS: Record<string, LucideIcon> = {
  grocery: ShoppingCart,
  clothing: Shirt,
  jewelry: Gem,
  "puja-items": Flame,
  "sweets-bakery": CakeSlice,
  catering: ChefHat,
  tiffin: Soup,
  restaurants: Utensils,
  "music-dance": Music,
  languages: Languages,
  tutoring: BookOpen,
  "it-training": Laptop,
  priests: Flame,
  decor: Flower2,
  venues: Building2,
  "photo-video": Camera,
  mehndi: Sparkles,
  "bridal-makeup": Sparkles,
  "travel-agents": Luggage,
  "drivers-license": Car,
  movers: Truck,
  temples: Landmark,
  organizations: Users,
  volunteering: HandHeart,
  dentists: Smile,
  "eye-care": Eye,
  pharmacies: Pill,
  ayurveda: Leaf,
  "tax-preparation": Calculator,
  cpa: Calculator,
  roofing: Home,
  remodeling: Hammer,
  painting: PaintRoller,
  flooring: Hammer,
  foundation: Hammer,
  "windows-doors": Home,
  "garage-doors": Home,
  fencing: Fence,
  "appliance-repair": Wrench,
  "pest-control": Bug,
  "water-heaters": Droplets,
  solar: Sun,
  "security-smart-home": Lock,
  "interior-design": Paintbrush,
  landscaping: Tractor,
  "tree-service": TreePine,
  irrigation: Droplets,
  "pool-service": Waves,
  gutters: Home,
  "pressure-washing": Droplets,
  "holiday-lighting": Lightbulb,
  "car-repair": Wrench,
  "body-shop": CarFront,
  tires: Car,
  "oil-change": Droplets,
  "car-wash": Sparkles,
  towing: Truck,
  "car-dealers": CarFront,
  "driving-schools": Car,
  salons: Scissors,
  spas: Flower2,
  tailoring: Shirt,
  "computer-repair": Smartphone,
  "it-support": Laptop,
  "web-design": Globe,
  veterinarians: Stethoscope,
  "pet-grooming": Dog,
  "pet-sitting": PawPrint,
  "courier-shipping": Package,
  notary: Stamp,
  translation: Languages,
  "money-transfer": Wallet,
  "home-health": Heart,
  "yoga-fitness": Dumbbell,
  invitations: Mail,
  astrology: Stars,
  "home-chefs": ChefHat,
  "college-counseling": GraduationCap,
  "funeral-services": Flower2,
  childcare: Baby,
  nannies: HandHeart,
  "postpartum-care": Baby,
  "after-school": BookOpen,
  "martial-arts": ShieldCheck,
  "art-classes": Paintbrush,
  abacus: Calculator,
  "public-speaking": Users,
  "child-therapy": Heart,
  "birthday-parties": PartyPopper,
  "cricket-academies": Sparkles,
};

/** Realistic category artwork (public/categories/*.webp, 256px, transparent). Category slug -> file. */
const PHOTOS: Record<string, string> = {
  events: "events",
  "event-services": "weddings",
  jobs: "jobs",
  "real-estate": "real-estate",
  realtors: "real-estate",
  insurance: "insurance",
  lawyers: "legal",
  immigration: "legal",
  shopping: "shopping",
  emergency: "emergency",
  healthcare: "healthcare",
  food: "restaurants",
  travel: "travel",
  education: "education",
  "home-services": "home-services",
  auto: "automotive",
  beauty: "beauty-wellness",
  "tech-services": "technology",
  pets: "pets",
  "finance-taxes": "financial-services",
  community: "community",
};

/** Subcategories with artwork of their own (a grocery store shows groceries, not a shopping bag). */
const SUB_PHOTOS: Record<string, string> = {
  grocery: "indian-grocery",
  restaurants: "restaurants",
  temples: "temples",
  "yoga-fitness": "fitness",
  "djs-music": "entertainment",
  entertainment: "entertainment",
  "event-rentals": "weddings",
};

export function categoryPhoto(slug: string, sub?: string | null): string | null {
  const file = (sub ? SUB_PHOTOS[sub] : undefined) ?? PHOTOS[slug];
  return file ? `/categories/${file}.webp` : null;
}

export function CategoryIcon({ icon, slug, sub, size = "md", className }: { icon: string; slug: string; sub?: string | null; size?: "sm" | "md" | "lg" | "xl"; className?: string }) {
  const Icon = (sub ? SUB_ICONS[sub] : undefined) ?? ICONS[icon] ?? Circle;
  const color = categoryAccent[slug] ?? "#15525c";
  const box = { sm: "size-8 rounded-lg", md: "size-11 rounded-xl", lg: "size-14 rounded-2xl", xl: "size-16 rounded-2xl" }[size];
  const glyph = { sm: "size-4", md: "size-5", lg: "size-7", xl: "size-8" }[size];
  // Artwork reads well from 44px up; tiny badges keep the line icon.
  const photo = size === "sm" ? null : categoryPhoto(slug, sub);
  if (photo) {
    // Artwork needs a little more room than a line glyph to read clearly.
    const photoBox = { sm: box, md: "size-12 rounded-xl", lg: "size-16 rounded-2xl", xl: "size-20 rounded-2xl" }[size];
    return (
      <span
        className={cn("inline-flex shrink-0 items-center justify-center overflow-hidden", photoBox, className)}
        style={{ backgroundColor: `color-mix(in srgb, ${color} 10%, transparent)` }}
        aria-hidden
      >
        <img src={photo} alt="" width={256} height={256} loading="lazy" decoding="async" className="size-[88%] object-contain" />
      </span>
    );
  }
  return (
    <span
      className={cn("inline-flex shrink-0 items-center justify-center", box, className)}
      style={{ backgroundColor: `color-mix(in srgb, ${color} 14%, transparent)`, color }}
      aria-hidden
    >
      <Icon className={glyph} strokeWidth={2} />
    </span>
  );
}
