import type { Metadata } from "next";
import { Car, CarFront, GraduationCap, Sparkles, Truck, Wrench, Circle } from "lucide-react";
import { ProSection, TONES, type ProSectionConfig } from "@/components/pro-section";

export const metadata: Metadata = { title: "Auto Services" };

const CONFIG: ProSectionConfig = {
  path: "/auto",
  title: "Auto Services",
  icon: Car,
  blurb: "Mechanics, body shops, tires, detailing, towing, car dealers and driving schools across {area}.",
  countNoun: "auto services listed",
  areaHeading: "What does your car need?",
  areaLabel: "Auto service",
  aiPrompt: "Find a trusted mechanic near {town}",
  listCta: "List your shop",
  alertTopic: "auto",
  notePrefix: "After an accident, call 911 if anyone is hurt.",
  license: {
    default: {
      lead: "Ask about certification.",
      body: "Ask for a written estimate before repairs start, and whether the technicians are ASE certified. You can check a shop's complaint history on the",
      linkLabel: "Better Business Bureau",
      href: "https://www.bbb.org/",
    },
  },
  areas: [
    { key: "", label: "All auto services", category: "auto", hint: "Every auto service", icon: Car, tone: TONES.peacock },
    { key: "repair", label: "Car repair", category: "car-repair,oil-change", hint: "Mechanics, brakes, oil change", icon: Wrench, tone: TONES.kumkum },
    { key: "body-shop", label: "Body shop", category: "body-shop", hint: "Collision, dents, paint", icon: CarFront, tone: TONES.haldi },
    { key: "tires", label: "Tires", category: "tires", hint: "New tires, alignment", icon: Circle, tone: TONES.leaf },
    { key: "car-wash", label: "Car wash & detailing", category: "car-wash", hint: "Wash, wax, interior", icon: Sparkles, tone: TONES.peacock },
    { key: "towing", label: "Towing", category: "towing", hint: "Tows, jump starts, lockouts", icon: Truck, tone: TONES.kumkum },
    { key: "dealers", label: "Car dealers", category: "car-dealers", hint: "New and used cars", icon: CarFront, tone: TONES.haldi },
    { key: "driving-schools", label: "Driving schools", category: "driving-schools,drivers-license", hint: "Lessons, license help", icon: GraduationCap, tone: TONES.leaf },
  ],
};

export default function AutoPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return <ProSection config={CONFIG} searchParams={searchParams} />;
}
