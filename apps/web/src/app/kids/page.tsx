import type { Metadata } from "next";
import { Baby, BookOpen, Calculator, Cpu, Flower2, HeartHandshake, Languages, MessageCircle, Mic, Music, Palette, PartyPopper, School, Shield, Sun, Trophy, Waves, Users } from "lucide-react";
import { ProSection, TONES, type ProSectionConfig } from "@/components/pro-section";

export const metadata: Metadata = { title: "Kids & Family" };

const CONFIG: ProSectionConfig = {
  path: "/kids",
  title: "Kids & Family",
  icon: Baby,
  blurb: "Nannies, daycare, newborn care, cricket and sports, Bharatanatyam and music, Telugu and Hindi classes, tutoring, abacus, camps and birthday parties: everything for your kids across {area}.",
  countNoun: "kids' programs listed",
  areaHeading: "What are you looking for?",
  areaLabel: "Kids activity",
  aiPrompt: "Find a Bharatanatyam class and a cricket academy for my 8-year-old near {town}",
  listCta: "List your program",
  alertTopic: "kids",
  license: {
    default: {
      lead: "Keep kids safe.",
      body: "1StopDesi doesn\u2019t run background checks, so ask coaches, tutors and nannies about theirs. Child care centers must be licensed by the state, and you can find your state\u2019s child care search on",
      linkLabel: "ChildCare.gov",
      href: "https://childcare.gov/state-resources",
    },
    TX: {
      lead: "Keep kids safe.",
      body: "1StopDesi doesn\u2019t run background checks, so ask coaches, tutors and nannies about theirs. Daycares and after-school programs in Texas must be licensed, and you can check any of them on the",
      linkLabel: "Texas Health and Human Services website (child care search)",
      href: "https://www.hhs.texas.gov/",
    },
    NJ: {
      lead: "Keep kids safe.",
      body: "1StopDesi doesn\u2019t run background checks, so ask coaches, tutors and nannies about theirs. Child care centers in New Jersey must be licensed, and you can check any of them on the",
      linkLabel: "Child Care New Jersey website (child care search)",
      href: "https://www.childcarenj.gov/Parents/Search",
    },
  },
  relatedLabel: "Also for families:",
  related: [
    { href: "/medical?area=pediatrics", label: "Pediatricians" },
    { href: "/events?category=kids-family", label: "Family events" },
        { href: "/medical?area=dentists", label: "Kids' dentists" },
  ],
  areas: [
    { key: "", label: "All kids' programs", category: "kids,music-dance,languages,tutoring", hint: "Everything for kids", icon: Baby, tone: TONES.peacock },
    { key: "nannies", label: "Nannies & babysitters", category: "nannies", hint: "Full-time, part-time, date nights", icon: HeartHandshake, tone: TONES.kumkum },
    { key: "childcare", label: "Daycare & preschool", category: "childcare", hint: "Infant care, preschool, Montessori", icon: Users, tone: TONES.peacock },
    { key: "postpartum-care", label: "Newborn care", category: "postpartum-care", hint: "Japa, ayah, night nurse, doula", icon: Baby, tone: TONES.haldi },
    { key: "cricket-academies", label: "Cricket", category: "cricket-academies", hint: "Academies, coaching, leagues", icon: Trophy, tone: TONES.leaf },
    { key: "kids-sports", label: "Sports & swimming", category: "kids-sports", hint: "Soccer, badminton, swimming, tennis", icon: Waves, tone: TONES.peacock },
    { key: "music-dance", label: "Dance & music", category: "music-dance", hint: "Bharatanatyam, Carnatic, tabla", icon: Music, tone: TONES.kumkum },
    { key: "languages", label: "Language classes", category: "languages", hint: "Hindi, Telugu, Tamil, Urdu", icon: Languages, tone: TONES.haldi },
    { key: "tutoring", label: "Tutoring & test prep", category: "tutoring", hint: "Math, reading, GT test, SAT", icon: BookOpen, tone: TONES.peacock },
    { key: "chess-stem", label: "Chess & coding", category: "chess-stem", hint: "Chess, coding, robotics", icon: Cpu, tone: TONES.leaf },
    { key: "bal-vihar", label: "Culture & Bal Vihar", category: "bal-vihar", hint: "Shlokas, values, festivals", icon: Flower2, tone: TONES.haldi },
    { key: "camps", label: "Camps", category: "camps", hint: "Summer, winter, spring break", icon: Sun, tone: TONES.haldi },
    { key: "after-school", label: "After-school", category: "after-school", hint: "Pickup, homework help", icon: School, tone: TONES.leaf },
    { key: "martial-arts", label: "Martial arts", category: "martial-arts", hint: "Karate, taekwondo, self-defense", icon: Shield, tone: TONES.kumkum },
    { key: "art-classes", label: "Art & craft", category: "art-classes", hint: "Drawing, painting, pottery", icon: Palette, tone: TONES.haldi },
    { key: "abacus", label: "Abacus & math", category: "abacus", hint: "Abacus, Vedic math, mental math", icon: Calculator, tone: TONES.peacock },
    { key: "public-speaking", label: "Speaking & competitions", category: "public-speaking", hint: "Debate, spelling bee, math contests", icon: Mic, tone: TONES.leaf },
    { key: "child-therapy", label: "Speech & therapy", category: "child-therapy", hint: "Speech, OT, ABA, autism support", icon: MessageCircle, tone: TONES.kumkum },
    { key: "birthday-parties", label: "Birthday parties", category: "birthday-parties", hint: "Venues, magicians, bounce houses", icon: PartyPopper, tone: TONES.haldi },
  ],
};

export default function KidsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return <ProSection config={CONFIG} searchParams={searchParams} />;
}
