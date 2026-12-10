import { Baby, KeyRound, PartyPopper,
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
};

export function CategoryIcon({ icon, slug, sub, size = "md", className }: { icon: string; slug: string; sub?: string | null; size?: "sm" | "md" | "lg" | "xl"; className?: string }) {
  const Icon = (sub ? SUB_ICONS[sub] : undefined) ?? ICONS[icon] ?? Circle;
  const color = categoryAccent[slug] ?? "#15525c";
  const box = { sm: "size-8 rounded-lg", md: "size-11 rounded-xl", lg: "size-14 rounded-2xl", xl: "size-16 rounded-2xl" }[size];
  const glyph = { sm: "size-4", md: "size-5", lg: "size-7", xl: "size-8" }[size];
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
