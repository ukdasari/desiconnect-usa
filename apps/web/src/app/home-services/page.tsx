import type { Metadata } from "next";
import { Bug, Droplets, Hammer, Home, PaintRoller, Sun, Tractor, Wrench, Zap, Sparkles } from "lucide-react";
import { ProSection, TONES, type ProSectionConfig } from "@/components/pro-section";

export const metadata: Metadata = { title: "Home Repair & Services" };

const CONFIG: ProSectionConfig = {
  path: "/home-services",
  title: "Home Repair & Services",
  icon: Home,
  blurb: "Roofers, plumbers, electricians, HVAC, remodelers, painters, cleaners and lawn care across {area}, from people the community trusts.",
  countNoun: "home pros listed",
  areaHeading: "What does your home need?",
  areaLabel: "Home service",
  aiPrompt: "Find a roofer for hail damage near {town}",
  listCta: "List your business",
  alertTopic: "home-services",
  license: {
    default: {
      lead: "Ask for license and insurance.",
      body: "Before work starts, ask for proof of license (where your state requires one), liability insurance and a written quote. You can check a company's complaint history on the",
      linkLabel: "Better Business Bureau",
      href: "https://www.bbb.org/",
    },
    TX: {
      lead: "Check the license.",
      body: "Texas licenses HVAC technicians and electricians (plumbers through the State Board of Plumbing Examiners). Look them up on the",
      linkLabel: "TDLR license search",
      href: "https://www.tdlr.texas.gov/LicenseSearch/",
    },
    NJ: {
      lead: "Check the registration.",
      body: "New Jersey home improvement contractors must be registered. Check one on the",
      linkLabel: "NJ Division of Consumer Affairs license verification",
      href: "https://njconsumeraffairs.gov/pages/verification.aspx",
    },
  },
  areas: [
    { key: "", label: "All home services", category: "home-services", hint: "Every home pro", icon: Home, tone: TONES.peacock },
    { key: "roofing", label: "Roofing", category: "roofing,gutters", hint: "Repairs, hail damage, gutters", icon: Home, tone: TONES.kumkum },
    { key: "hvac", label: "AC & heating", category: "hvac,water-heaters", hint: "AC repair, furnaces, water heaters", icon: Sun, tone: TONES.haldi },
    { key: "plumbing", label: "Plumbing", category: "plumbing", hint: "Leaks, drains, pipes", icon: Droplets, tone: TONES.peacock },
    { key: "electrical", label: "Electrical", category: "electrical,solar,security-smart-home", hint: "Wiring, solar, cameras", icon: Zap, tone: TONES.haldi },
    { key: "repairs", label: "Handyman & repairs", category: "handyman,appliance-repair,garage-doors,windows-doors,foundation", hint: "Fixes, appliances, doors", icon: Wrench, tone: TONES.leaf },
    { key: "remodeling", label: "Remodeling", category: "remodeling,painting,flooring,interior-design", hint: "Kitchens, baths, paint, floors", icon: Hammer, tone: TONES.kumkum },
    { key: "cleaning", label: "Cleaning", category: "cleaning,pressure-washing", hint: "House cleaning, power washing", icon: Sparkles, tone: TONES.peacock },
    { key: "outdoor", label: "Lawn & outdoor", category: "landscaping,tree-service,irrigation,pool-service,fencing,holiday-lighting", hint: "Lawn, trees, sprinklers, pools, fences", icon: Tractor, tone: TONES.leaf },
    { key: "pest-control", label: "Pest control", category: "pest-control", hint: "Termites, roaches, rodents", icon: Bug, tone: TONES.haldi },
  ],
};

export default function HomeServicesPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return <ProSection config={CONFIG} searchParams={searchParams} />;
}
