import Link from "next/link";
import type { Metadata } from "next";
import {
  BedDouble, Bus, Cake, Camera, Car, ClipboardCheck, CupSoda, Drama, FileCheck2, Flame, Flower, Flower2, Footprints, Gem, Gift, Hand, Landmark,
  Lightbulb, Mail, Music, PartyPopper, Plane, ShieldCheck, Shirt, Sparkles, Tent, UsersRound, Utensils, Video, Aperture, Sparkle, type LucideIcon,
} from "lucide-react";
import { WEDDING_CATEGORIES, WEDDING_EVENT_TYPES, WEDDING_NAV, weddingCategory } from "@desiconnect/contracts";
import { ProSection, TONES, type ProSectionConfig } from "@/components/pro-section";

export const metadata: Metadata = {
  title: "Wedding & Event Services",
  description: "Indian wedding vendors near you: venues, caterers, mandap decorators, photographers, bridal makeup, mehendi, priests, DJs, baraat, rentals and more. Filter by Sangeet, Haldi, Pellikuthuru and every other event.",
};

const ICONS: Record<string, LucideIcon> = {
  planning: ClipboardCheck, venues: Landmark, catering: Utensils, decor: Flower2, photography: Camera, videography: Video, makeup: Sparkles,
  mehendi: Hand, religious: Flame, "puja-supplies": Sparkle, flowers: Flower, fashion: Shirt, jewelry: Gem, music: Music, entertainment: Drama,
  choreography: Footprints, baraat: PartyPopper, transportation: Car, "lighting-av": Lightbulb, "photo-booths": Aperture, rentals: Tent,
  invitations: Mail, gifts: Gift, sweets: Cake, beverages: CupSoda, accommodation: BedDouble, hospitality: UsersRound, support: ShieldCheck,
  documentation: FileCheck2, travel: Plane,
};
const TONE_CYCLE = [TONES.haldi, TONES.kumkum, TONES.leaf, TONES.peacock];
const tile = (key: string, i: number) => {
  const w = weddingCategory(key)!;
  return { key: w.key, label: w.name, category: w.category, hint: w.hint, icon: ICONS[w.key] ?? Bus, tone: TONE_CYCLE[i % TONE_CYCLE.length]! };
};

const CONFIG: ProSectionConfig = {
  path: "/event-management",
  title: "Wedding & Event Services",
  icon: PartyPopper,
  blurb: "Everything for a Desi wedding in {area}: venues, caterers, mandap decor, photographers, bridal makeup, mehendi, priests, DJs, baraat and more, from Nischitartham to the reception.",
  countNoun: "wedding & event vendors listed",
  areaHeading: "What does your wedding need?",
  areaLabel: "Wedding service",
  aiPrompt: "Find a mandap decorator and a Telugu DJ for a wedding with 300 guests in {town}",
  listCta: "List your wedding business",
  alertTopic: "event-services",
  license: {
    default: {
      lead: "Book with confidence.",
      body: "Get a written quote and contract, ask what the deposit covers, and check recent reviews. For venues and caterers, ask about permits and insurance. Questions about a vendor? Read our",
      linkLabel: "terms of service",
      href: "/terms",
    },
  },
  areas: [
    { key: "", label: "All wedding services", category: "event-services,catering,sweets-bakery", hint: "Every vendor", icon: PartyPopper, tone: TONES.peacock },
    ...WEDDING_NAV.map((k, i) => tile(k, i)),
  ],
  moreAreas: WEDDING_CATEGORIES.filter((w) => !(WEDDING_NAV as readonly string[]).includes(w.key)).map((w, i) => tile(w.key, i)),
  moreLabel: `All ${WEDDING_CATEGORIES.length} wedding categories`,
  tagFilters: (key) => {
    const w = weddingCategory(key);
    return [
      ...(w ? [{ title: `${w.name}: services`, tags: w.services }] : []),
      { title: "Filter by event", tags: WEDDING_EVENT_TYPES },
    ];
  },
  related: [{ href: "/rentals", label: "Party rentals by the day" }],
  relatedLabel: "Also:",
};

export default function EventManagementPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return (
    <>
      <ProSection config={CONFIG} searchParams={searchParams} />
      <div className="mx-auto max-w-6xl px-4 pb-10">
        <Link href="/rentals" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-marigold/50 bg-marigold/10 p-5 hover:border-marigold">
          <span>
            <span className="block font-bold">Need chairs, tables, decor or a DJ setup?</span>
            <span className="text-sm text-ink-2">Rent from local shops by the day. Pick dates, see what&apos;s free, request pickup or delivery.</span>
          </span>
          <span className="font-semibold text-peacock">Party rentals →</span>
        </Link>
      </div>
    </>
  );
}
