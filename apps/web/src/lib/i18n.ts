import { cookies } from "next/headers";

/**
 * Interface languages. Listings stay in the language their owners wrote them in; this translates the site's
 * own navigation, home page and search screens. Telugu and Hindi strings should be reviewed by a native
 * speaker before a wide launch; anything missing falls back to English.
 */
export const LANGS = { en: "English", te: "తెలుగు", hi: "हिन्दी" } as const;
export type Lang = keyof typeof LANGS;
export const LANG_COOKIE = "lang";

const STRINGS = {
  "nav.explore": { en: "Explore", te: "అన్వేషించండి", hi: "खोजें" },
  "nav.restaurants": { en: "Restaurants", te: "రెస్టారెంట్లు", hi: "रेस्टोरेंट" },
  "nav.services": { en: "Services", te: "సేవలు", hi: "सेवाएं" },
  "nav.events": { en: "Events", te: "ఈవెంట్లు", hi: "कार्यक्रम" },
  "nav.jobs": { en: "Jobs", te: "ఉద్యోగాలు", hi: "नौकरियां" },
  "nav.realEstate": { en: "Real estate", te: "రియల్ ఎస్టేట్", hi: "रियल एस्टेट" },
  "nav.emergency": { en: "Emergency", te: "అత్యవసరం", hi: "आपातकाल" },
  "nav.attorneys": { en: "Attorneys", te: "న్యాయవాదులు", hi: "वकील" },
  "nav.attorneys.hint": { en: "Immigration, family, business law", te: "ఇమ్మిగ్రేషన్, కుటుంబ, వ్యాపార చట్టం", hi: "आप्रवासन, पारिवारिक और व्यावसायिक कानून" },
  "nav.realtors": { en: "Realtors", te: "రియల్టర్లు", hi: "रियल्टर" },
  "nav.realtors.hint": { en: "Buy, sell, lease, invest", te: "కొనడం, అమ్మడం, అద్దె, పెట్టుబడి", hi: "खरीदें, बेचें, किराया, निवेश" },
  "nav.medical": { en: "Medical", te: "వైద్యం", hi: "चिकित्सा" },
  "nav.medical.hint": { en: "Doctors, dentists, therapists", te: "డాక్టర్లు, దంత వైద్యులు, థెరపిస్టులు", hi: "डॉक्टर, दंत चिकित्सक, थेरेपिस्ट" },
  "nav.eventManagement": { en: "Weddings & events", te: "పెళ్లిళ్లు & వేడుకలు", hi: "शादी और इवेंट" },
  "nav.eventManagement.hint": { en: "Venues, decor, catering, priests, DJs", te: "వేదికలు, అలంకరణ, కేటరింగ్, పురోహితులు, DJలు", hi: "वेन्यू, सजावट, कैटरिंग, पंडित, डीजे" },
  "nav.homeServices": { en: "Home repair", te: "ఇంటి మరమ్మతులు", hi: "घर की मरम्मत" },
  "nav.homeServices.hint": { en: "Roofing, plumbing, AC, remodeling, lawn", te: "పైకప్పు, ప్లంబింగ్, AC, పునర్నిర్మాణం, లాన్", hi: "छत, प्लंबिंग, AC, रीमॉडलिंग, लॉन" },
  "nav.auto": { en: "Auto services", te: "కార్ సేవలు", hi: "कार सेवाएं" },
  "nav.nriServices": { en: "India & NRI services", te: "ఇండియా & NRI సేవలు", hi: "भारत और NRI सेवाएं" },
  "nav.marketplace": { en: "Buy, sell & free", te: "కొనండి, అమ్మండి & ఉచితం", hi: "खरीदें, बेचें और मुफ़्त" },
  "nav.marketplace.hint": { en: "Furniture, kids' things, clothes, cars", te: "ఫర్నిచర్, పిల్లల వస్తువులు, బట్టలు, కార్లు", hi: "फ़र्नीचर, बच्चों का सामान, कपड़े, कारें" },
  "nav.rentals": { en: "Party rentals", te: "పార్టీ అద్దెలు", hi: "पार्टी रेंटल" },
  "nav.rentals.hint": { en: "Chairs, tables, decor, stands, DJ and sound", te: "కుర్చీలు, టేబుళ్లు, అలంకరణ, స్టాండ్‌లు, DJ & సౌండ్", hi: "कुर्सियाँ, टेबल, सजावट, स्टैंड, DJ और साउंड" },
  "nav.parentsSeniors": { en: "Parents & seniors", te: "తల్లిదండ్రులు & వృద్ధులు", hi: "माता-पिता और वरिष्ठ" },
  "nav.nriServices.hint": { en: "OCI, passport renewal, PAN and Aadhaar help, NRI tax", te: "OCI, పాస్‌పోర్ట్ రెన్యూవల్, PAN, ఆధార్ సహాయం, NRI పన్ను", hi: "OCI, पासपोर्ट नवीनीकरण, PAN और आधार सहायता, NRI टैक्स" },
  "nav.parentsSeniors.hint": { en: "Travel companions, airport help, adult day care, caregivers", te: "ప్రయాణ సహచరులు, విమానాశ్రయ సహాయం, పెద్దల డే కేర్, సంరక్షకులు", hi: "यात्रा साथी, एयरपोर्ट सहायता, वयस्क डे केयर, देखभालकर्ता" },
  "nav.auto.hint": { en: "Mechanics, body shops, tires, towing", te: "మెకానిక్‌లు, బాడీ షాపులు, టైర్లు, టోయింగ్", hi: "मैकेनिक, बॉडी शॉप, टायर, टोइंग" },
  "nav.kids": { en: "Kids & family", te: "పిల్లలు & కుటుంబం", hi: "बच्चे और परिवार" },
  "nav.kids.hint": { en: "Sports, classes, camps, childcare", te: "క్రీడలు, తరగతులు, క్యాంపులు, శిశు సంరక్షణ", hi: "खेल, कक्षाएं, कैंप, बच्चों की देखभाल" },
  "nav.community": { en: "Community", te: "సమాజం", hi: "समुदाय" },
  "nav.community.hint": { en: "Associations, temples, groups", te: "సంఘాలు, దేవాలయాలు, బృందాలు", hi: "संघ, मंदिर, समूह" },
  "nav.signIn": { en: "Sign in", te: "సైన్ ఇన్", hi: "साइन इन" },
  "nav.language": { en: "Language", te: "భాష", hi: "भाषा" },

  "home.title": {
    en: "Everything Desi in your city, from biryani and sarees to tonight’s garba.",
    te: "మీ నగరంలో దేశీ అంతా ఒకే చోట: బిర్యానీ, చీరల నుండి ఈ రాత్రి గర్బా వరకు.",
    hi: "आपके शहर का सब कुछ देसी, एक ही जगह: बिरयानी और साड़ियों से लेकर आज रात के गरबा तक।",
  },
  "home.subtitle": {
    en: "Restaurants, groceries, temples, pandits, dance classes, events, jobs and homes near you, all in one place. Save your favorites, RSVP to events and contact businesses directly.",
    te: "మీ దగ్గరి రెస్టారెంట్లు, కిరాణా దుకాణాలు, దేవాలయాలు, పూజారులు, డ్యాన్స్ క్లాసులు, ఈవెంట్లు, ఉద్యోగాలు మరియు ఇళ్లు ఒకే చోట. ఇష్టమైనవి సేవ్ చేయండి, ఈవెంట్లకు RSVP చేయండి, వ్యాపారాలను నేరుగా సంప్రదించండి.",
    hi: "आपके पास के रेस्टोरेंट, किराना, मंदिर, पंडित, डांस क्लास, कार्यक्रम, नौकरियां और घर, सब एक ही जगह। पसंदीदा सेव करें, कार्यक्रमों में RSVP करें और व्यवसायों से सीधे संपर्क करें।",
  },
  "home.need": { en: "I need", te: "నాకు కావాలి", hi: "मुझे चाहिए" },
  "home.needPlaceholder": { en: "a Telugu-speaking immigration lawyer", te: "తెలుగు మాట్లాడే ఇమ్మిగ్రేషన్ లాయర్", hi: "हिंदी बोलने वाला इमिग्रेशन वकील" },
  "home.near": { en: "near", te: "సమీపంలో", hi: "के पास" },
  "home.search": { en: "Search", te: "వెతకండి", hi: "खोजें" },
  "home.popular": { en: "Popular:", te: "ప్రసిద్ధమైనవి:", hi: "लोकप्रिय:" },
  "home.popular.immigration": { en: "Immigration attorneys", te: "ఇమ్మిగ్రేషన్ న్యాయవాదులు", hi: "इमिग्रेशन वकील" },
  "home.popular.tiffin": { en: "Tiffin services", te: "టిఫిన్ సేవలు", hi: "टिफिन सेवाएं" },
  "home.popular.tax": { en: "Tax preparers", te: "టాక్స్ ప్రిపేరర్లు", hi: "टैक्स प्रिपेयरर" },
  "home.popular.rentals": { en: "Rentals under $2,500", te: "$2,500 లోపు అద్దె ఇళ్లు", hi: "$2,500 से कम किराये" },
  "home.popular.events": { en: "This month's events", te: "ఈ నెల ఈవెంట్లు", hi: "इस महीने के कार्यक्रम" },
  "home.browse": { en: "Browse by what you need", te: "మీకు కావలసిన దాని ప్రకారం చూడండి", hi: "अपनी ज़रूरत के हिसाब से देखें" },
  "home.searchEverything": { en: "Search everything", te: "అన్నింటిలో వెతకండి", hi: "सब कुछ खोजें" },
  "home.listed": { en: "listed", te: "జాబితాలో", hi: "सूचीबद्ध" },

  "search.filters": { en: "Filters", te: "ఫిల్టర్లు", hi: "फ़िल्टर" },
  "search.keywords": { en: "Keywords", te: "కీవర్డ్లు", hi: "कीवर्ड" },
  "search.category": { en: "Category", te: "వర్గం", hi: "श्रेणी" },
  "search.location": { en: "Location", te: "ప్రాంతం", hi: "स्थान" },
  "search.language": { en: "Language spoken", te: "మాట్లాడే భాష", hi: "बोली जाने वाली भाषा" },
  "search.sort": { en: "Sort by", te: "క్రమం", hi: "क्रम" },
  "search.show": { en: "Show results", te: "ఫలితాలు చూపించు", hi: "परिणाम दिखाएं" },
  "search.reset": { en: "Reset", te: "రీసెట్", hi: "रीसेट" },
  "search.results": { en: "results", te: "ఫలితాలు", hi: "परिणाम" },
  "search.result": { en: "result", te: "ఫలితం", hi: "परिणाम" },
  "search.verifiedOnly": { en: "Verified providers only", te: "ధృవీకరించిన ప్రొవైడర్లు మాత్రమే", hi: "केवल सत्यापित प्रदाता" },

  "footer.browse": { en: "Browse", te: "చూడండి", hi: "देखें" },
  "footer.more": { en: "More", te: "మరిన్ని", hi: "और" },
  "footer.business": { en: "For businesses", te: "వ్యాపారాల కోసం", hi: "व्यवसायों के लिए" },
  "footer.contact": { en: "Contact us", te: "మమ్మల్ని సంప్రదించండి", hi: "संपर्क करें" },
  "footer.privacy": { en: "Privacy policy", te: "గోప్యతా విధానం", hi: "गोपनीयता नीति" },
  "footer.terms": { en: "Terms of service", te: "సేవా నిబంధనలు", hi: "सेवा की शर्तें" },
} as const;

export type MessageKey = keyof typeof STRINGS;

export function translate(lang: Lang, key: MessageKey): string {
  const entry = STRINGS[key] as Record<Lang, string>;
  return entry[lang] ?? entry.en;
}

export async function getLang(): Promise<Lang> {
  const v = (await cookies()).get(LANG_COOKIE)?.value;
  return v === "te" || v === "hi" ? v : "en";
}

/** Server components: `const t = await getT(); t("nav.events")`. */
export async function getT() {
  const lang = await getLang();
  return Object.assign((key: MessageKey) => translate(lang, key), { lang });
}

export const HTML_LANG: Record<Lang, string> = { en: "en", te: "te", hi: "hi" };
