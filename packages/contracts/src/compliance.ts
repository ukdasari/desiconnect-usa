// Rules that keep listings on the right side of fair housing, equal employment and immigration-practice laws,
// plus the short safety notices shown on sensitive categories. Shared by the API (enforcement) and the apps (copy).

const GROUPS = [
  "indians?", "desis?", "hindus?", "muslims?", "christians?", "sikhs?", "jains?", "parsis?", "jews?", "jewish", "buddhists?",
  "telugus?", "tamils?", "tamilians?", "gujaratis?", "punjabis?", "bengalis?", "marathis?", "kannadigas?", "malayalis?", "malayalees?",
  "biharis?", "rajasthanis?", "sindhis?", "odias?", "kashmiris?", "nepalis?", "nepalese", "pakistanis?", "bangladeshis?", "sri lankans?",
  "north indians?", "south indians?", "asians?", "south asians?", "americans?", "whites?", "blacks?", "hispanics?", "latinos?", "arabs?",
  "brahmins?", "kammas?", "reddys?", "reddis?", "kapus?", "velamas?", "dalits?", "caste",
  "males?", "females?", "men", "women", "ladies", "gents", "girls?", "boys?",
  "bachelors?", "spinsters?", "married couples?", "families", "family", "couples?", "singles?",
  "h-?1b(?: holders?)?", "h-?4(?: holders?)?", "green card(?: holders?)?", "citizens?", "us citizens?", "u\\.s\\. citizens?", "f-?1 students?", "opt",
];

const G = `(?:${GROUPS.join("|")})`;

/** Phrases that state who may or may not apply. "Vegetarian only" or "non-smokers" are fine: those aren't protected classes. */
const WHO = "(?:\\s+(?:candidates?|applicants?|tenants?|families|family|people|persons?|working professionals|professionals?|students?|couples?|roommates?|employees?|workers?|staff))?";
const PATTERNS: RegExp[] = [
  new RegExp(`\\b${G}${WHO}\\s+(?:only|preferred|preference|wanted|needed)\\b`, "i"),
  new RegExp(`\\bonly\\s+(?:for\\s+)?${G}\\b`, "i"),
  new RegExp(`\\b(?:prefer(?:red|ence)?|looking for)(?:\\s+(?:tenants?|candidates?|applicants?))?:?\\s+(?:an?\\s+)?${G}\\b`, "i"),
  new RegExp(`\\b(?:no|not for)\\s+${G}\\b`, "i"),
  /\bno\s+(?:kids|children|pets and kids|families with (?:kids|children))\b/i,
  /\b(?:adults|working professionals) only\b/i,
  /\b(?:same|our) (?:caste|community|religion) (?:only|preferred)\b/i,
];

export type ScreenedKind = "rental" | "sale" | "roommate" | "job";

/**
 * Returns the phrases in a rental, home-sale or job listing that limit who can apply by a protected trait
 * (national origin, religion, race, caste, sex, family status or citizenship status). Roommate ads for a shared
 * home are exempt from most fair housing rules, so they aren't screened.
 */
export function findDiscriminatoryPhrases(text: string, kind: ScreenedKind): string[] {
  if (kind === "roommate" || !text) return [];
  const hits = new Set<string>();
  for (const re of PATTERNS) {
    const g = new RegExp(re.source, "gi");
    for (const m of text.matchAll(g)) hits.add(m[0].trim());
  }
  // Family-status phrases only matter for housing; an employer may hire "adults only" for some roles.
  if (kind === "job") for (const h of [...hits]) if (/kids|children|families|adults only/i.test(h)) hits.delete(h);
  return [...hits];
}

export const FAIR_HOUSING_NOTICE =
  "Housing ads can't say who may or may not live there based on race, religion, national origin, caste, sex, disability or family status (for example “Indians only” or “no kids”). Describe the home and your house rules instead. Roommate ads for a shared home are exempt.";

export const EQUAL_EMPLOYMENT_NOTICE =
  "Job ads can't limit applicants by national origin, religion, race, caste, sex, age or citizenship or visa status (for example “H-1B only” or “Telugu candidates preferred”). List the skills, languages and work authorization the job truly needs.";

export function discriminationMessage(kind: ScreenedKind, hits: string[]): string {
  const list = hits.map((h) => `“${h}”`).join(", ");
  return `Please reword ${list}. ${kind === "job" ? EQUAL_EMPLOYMENT_NOTICE : FAIR_HOUSING_NOTICE}`;
}

/** Categories where only licensed attorneys (a verified bar admission) may list, because they give legal advice. */
export const ATTORNEY_ONLY_TOP_LEVEL = new Set(["immigration", "lawyers"]);

/** Short safety notices shown on these categories and their listings. */
export const CATEGORY_NOTICES: Record<string, { title: string; body: string }> = {
  "visa-services": {
    title: "Paperwork help, not legal advice",
    body: "Businesses here help with forms, photos, OCI, passports and courier. Only a licensed attorney or a DOJ-accredited representative may give immigration legal advice. For visas, green cards or citizenship, see Immigration attorneys.",
  },
  nannies: {
    title: "Check before you hire",
    body: "1StopDesi doesn't run background checks. Ask for references, check identity, and consider a background check before anyone cares for your child.",
  },
  "postpartum-care": {
    title: "Check before you hire",
    body: "1StopDesi doesn't run background checks. Ask for references and certifications, and consider a background check before hiring.",
  },
  childcare: {
    title: "Check the license",
    body: "1StopDesi doesn't inspect daycares or run background checks. Look up any Texas daycare's license and inspection history on the Texas HHS Search Child Care site before you enroll.",
  },
  "after-school": {
    title: "Check before you enroll",
    body: "1StopDesi doesn't run background checks or inspect programs. Ask about staff screening and licensing before you enroll.",
  },
  "child-therapy": {
    title: "Check the license",
    body: "Ask for the therapist's state license number and confirm it with the state licensing board. 1StopDesi doesn't verify clinical care.",
  },
};

export const AI_DISCLAIMER = "Desi AI can make mistakes. It isn't legal, immigration, medical, tax or financial advice, so check anything important with a professional.";
