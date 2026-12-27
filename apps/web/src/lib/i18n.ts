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


  "home.changeCity": { en: "Change city", te: "నగరం మార్చండి", hi: "शहर बदलें" },
  "home.whatNeed": { en: "What do you need?", te: "మీకు ఏమి కావాలి?", hi: "आपको क्या चाहिए?" },
  "home.whichCity": { en: "Near which city or ZIP code?", te: "ఏ నగరం లేదా ZIP కోడ్ సమీపంలో?", hi: "किस शहर या ZIP कोड के पास?" },
  "home.catsDown": { en: "Categories are unavailable right now. Search and the emergency page still work.", te: "వర్గాలు ప్రస్తుతం అందుబాటులో లేవు. శోధన మరియు అత్యవసర పేజీ పనిచేస్తాయి.", hi: "श्रेणियाँ अभी उपलब्ध नहीं हैं। खोज और आपातकाल पेज काम कर रहे हैं।" },
  "home.moreCategories": { en: "More categories", te: "మరిన్ని వర్గాలు", hi: "और श्रेणियाँ" },
  "home.comingUp": { en: "Coming up near {place}", te: "{place} సమీపంలో రాబోయే ఈవెంట్లు", hi: "{place} के पास आने वाले कार्यक्रम" },
  "home.allEvents": { en: "All events", te: "అన్ని ఈవెంట్లు", hi: "सभी कार्यक्रम" },
  "home.restaurantsIn": { en: "Desi restaurants in {place}", te: "{place}లో దేశీ రెస్టారెంట్లు", hi: "{place} में देसी रेस्टोरेंट" },
  "home.restaurantsSub": { en: "Featured places first, then the best matches near you", te: "ముందు ప్రత్యేక స్థలాలు, తర్వాత మీ దగ్గరి ఉత్తమ ఫలితాలు", hi: "पहले चुनिंदा जगहें, फिर आपके पास के सबसे अच्छे विकल्प" },
  "home.allRestaurants": { en: "All restaurants", te: "అన్ని రెస్టారెంట్లు", hi: "सभी रेस्टोरेंट" },
  "home.weddingsKicker": { en: "Weddings & events", te: "పెళ్లిళ్లు & వేడుకలు", hi: "शादी और इवेंट" },
  "home.weddingsTitle": { en: "Plan the whole wedding in one place", te: "పెళ్లి మొత్తాన్ని ఒకే చోట ప్లాన్ చేయండి", hi: "पूरी शादी की योजना एक ही जगह बनाएं" },
  "home.weddingsSub": { en: "From Nischitartham to the reception: vendors for every ritual, filtered by the event you’re planning.", te: "నిశ్చితార్థం నుండి రిసెప్షన్ వరకు: ప్రతి వేడుకకు వెండర్లు, మీరు ప్లాన్ చేస్తున్న కార్యక్రమం ప్రకారం.", hi: "सगाई से रिसेप्शन तक: हर रस्म के लिए वेंडर, आपके कार्यक्रम के अनुसार।" },
  "home.allWedding": { en: "See all 30 wedding services", te: "మొత్తం 30 పెళ్లి సేవలు చూడండి", hi: "सभी 30 शादी सेवाएं देखें" },
  "home.newOn": { en: "New on 1StopDesi", te: "1StopDesiలో కొత్తవి", hi: "1StopDesi पर नया" },
  "home.recent": { en: "Recently added", te: "ఇటీవల జోడించినవి", hi: "हाल ही में जोड़े गए" },
  "home.seeMore": { en: "See more", te: "మరిన్ని చూడండి", hi: "और देखें" },
  "home.newJobs": { en: "New jobs", te: "కొత్త ఉద్యోగాలు", hi: "नई नौकरियां" },
  "home.allJobs": { en: "All jobs", te: "అన్ని ఉద్యోగాలు", hi: "सभी नौकरियां" },
  "home.noJobs": { en: "No jobs posted near you yet.", te: "మీ దగ్గర ఇంకా ఉద్యోగాలు పోస్ట్ చేయలేదు.", hi: "आपके पास अभी कोई नौकरी पोस्ट नहीं हुई है।" },
  "home.postJob": { en: "Post a job", te: "ఉద్యోగం పోస్ట్ చేయండి", hi: "नौकरी पोस्ट करें" },
  "home.homes": { en: "Homes and rooms", te: "ఇళ్లు మరియు గదులు", hi: "घर और कमरे" },
  "home.allListings": { en: "All listings", te: "అన్ని జాబితాలు", hi: "सभी लिस्टिंग" },
  "home.noHomes": { en: "No homes listed near you yet.", te: "మీ దగ్గర ఇంకా ఇళ్లు జాబితాలో లేవు.", hi: "आपके पास अभी कोई घर सूचीबद्ध नहीं है।" },
  "home.byCity": { en: "Explore by city", te: "నగరం వారీగా చూడండి", hi: "शहर के अनुसार देखें" },
  "home.byCitySub": { en: "{count} cities, each with its own listings and events", te: "{count} నగరాలు, ప్రతి దానికి సొంత జాబితాలు మరియు ఈవెంట్లు", hi: "{count} शहर, हर एक की अपनी लिस्टिंग और कार्यक्रम" },
  "home.allCities": { en: "All cities", te: "అన్ని నగరాలు", hi: "सभी शहर" },
  "home.media": { en: "Media partners", te: "మీడియా భాగస్వాములు", hi: "मीडिया पार्टनर" },
  "home.mediaSub": { en: "News, radio and community media that cover 1StopDesi", te: "1StopDesi గురించి ప్రచారం చేసే వార్తా, రేడియో మరియు కమ్యూనిటీ మీడియా", hi: "1StopDesi को कवर करने वाले समाचार, रेडियो और सामुदायिक मीडिया" },
  "home.getMore": { en: "Get more from 1StopDesi", te: "1StopDesi నుండి మరిన్ని పొందండి", hi: "1StopDesi से और पाएं" },
  "home.bizTitle": { en: "Run a Desi business?", te: "దేశీ వ్యాపారం నడుపుతున్నారా?", hi: "देसी व्यवसाय चलाते हैं?" },
  "home.bizSub": { en: "Create a free profile, get verified, and receive requests from people looking for you.", te: "ఉచిత ప్రొఫైల్ సృష్టించండి, ధృవీకరణ పొందండి, మీ కోసం వెతుకుతున్నవారి నుండి అభ్యర్థనలు అందుకోండి.", hi: "मुफ़्त प्रोफ़ाइल बनाएं, सत्यापित हों, और आपको खोज रहे लोगों से अनुरोध पाएं।" },
  "home.listBiz": { en: "List your business", te: "మీ వ్యాపారాన్ని జోడించండి", hi: "अपना व्यवसाय जोड़ें" },
  "home.appTitle": { en: "1StopDesi on your phone", te: "మీ ఫోన్‌లో 1StopDesi", hi: "आपके फ़ोन पर 1StopDesi" },
  "home.appSub": { en: "Saved places, event reminders and messages, everywhere you go. Free on the App Store.", te: "సేవ్ చేసిన స్థలాలు, ఈవెంట్ రిమైండర్లు, సందేశాలు, మీరు ఎక్కడికి వెళ్లినా. App Storeలో ఉచితం.", hi: "सेव की गई जगहें, कार्यक्रम रिमाइंडर और संदेश, आप जहां भी जाएं। App Store पर मुफ़्त।" },
  "home.askAi": { en: "Ask Desi AI", te: "Desi AIని అడగండి", hi: "Desi AI से पूछें" },
  "home.aiSub": { en: "Describe what you need in your own words, like “a pediatrician near {town} who speaks Tamil.” Answers come only from 1StopDesi listings.", te: "మీకు కావలసింది మీ మాటల్లో చెప్పండి, ఉదా. “{town} దగ్గర తమిళం మాట్లాడే పిల్లల డాక్టర్.” సమాధానాలు 1StopDesi జాబితాల నుండి మాత్రమే.", hi: "अपनी ज़रूरत अपने शब्दों में बताएं, जैसे “{town} के पास तमिल बोलने वाले बच्चों के डॉक्टर।” जवाब सिर्फ़ 1StopDesi लिस्टिंग से आते हैं।" },
  "home.danger": { en: "If someone is in danger, call 911.", te: "ఎవరైనా ప్రమాదంలో ఉంటే, 911కి కాల్ చేయండి.", hi: "अगर कोई खतरे में है, तो 911 पर कॉल करें।" },
  "home.distress": { en: "Emotional distress or suicidal thoughts: call or text 988, free and 24/7.", te: "మానసిక ఒత్తిడి లేదా ఆత్మహత్య ఆలోచనలు: 988కి కాల్ లేదా టెక్స్ట్ చేయండి, ఉచితం, 24/7.", hi: "भावनात्मक परेशानी या आत्महत्या के विचार: 988 पर कॉल या टेक्स्ट करें, मुफ़्त और 24/7।" },
  "home.moreHelp": { en: "More help", te: "మరింత సహాయం", hi: "और सहायता" },
  "search.nothing": { en: "Nothing here yet", te: "ఇక్కడ ఇంకా ఏమీ లేదు", hi: "यहाँ अभी कुछ नहीं है" },
  "search.across": { en: "across the USA", te: "అమెరికా అంతటా", hi: "पूरे अमेरिका में" },
  "search.within100": { en: "Search within 100 miles", te: "100 మైళ్ల లోపు వెతకండి", hi: "100 मील के अंदर खोजें" },
  "search.wholeUsa": { en: "Search the whole USA", te: "అమెరికా మొత్తం వెతకండి", hi: "पूरे अमेरिका में खोजें" },
  "search.clearKeywords": { en: "Clear keywords", te: "కీవర్డ్లు తొలగించండి", hi: "कीवर्ड हटाएं" },
  "search.tryWider": { en: "Try a wider distance or fewer keywords. We only show real, reviewed listings.", te: "ఎక్కువ దూరం లేదా తక్కువ కీవర్డ్లతో ప్రయత్నించండి. మేము నిజమైన, సమీక్షించిన జాబితాలను మాత్రమే చూపిస్తాము.", hi: "ज़्यादा दूरी या कम कीवर्ड आज़माएं। हम सिर्फ़ असली, जांची गई लिस्टिंग दिखाते हैं।" },
  "search.noneUsa": { en: "Nothing matches anywhere in the USA yet. Try fewer keywords, or check back soon: new listings are reviewed every day.", te: "అమెరికాలో ఇంకా ఏదీ సరిపోలలేదు. తక్కువ కీవర్డ్లతో ప్రయత్నించండి, లేదా త్వరలో మళ్లీ చూడండి: కొత్త జాబితాలను ప్రతిరోజూ సమీక్షిస్తాము.", hi: "अभी पूरे अमेरिका में कुछ मेल नहीं खाता। कम कीवर्ड आज़माएं या जल्द फिर देखें: नई लिस्टिंग रोज़ जांची जाती हैं।" },
  "search.previous": { en: "Previous", te: "మునుపటి", hi: "पिछला" },
  "search.next": { en: "Next", te: "తదుపరి", hi: "अगला" },
  "search.pageOf": { en: "Page {page} of {total}", te: "{total}లో పేజీ {page}", hi: "पेज {page} / {total}" },
  "cat.all": { en: "All", te: "అన్నీ", hi: "सभी" },
  "cat.listYour": { en: "List your business", te: "మీ వ్యాపారాన్ని జోడించండి", hi: "अपना व्यवसाय जोड़ें" },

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

/** Server components: `const t = await getT(); t("nav.events")`, or t("home.comingUp", { place: "Plano" }). */
export async function getT() {
  const lang = await getLang();
  const t = (key: MessageKey, vars?: Record<string, string | number>) => {
    let out = translate(lang, key);
    for (const [k, v] of Object.entries(vars ?? {})) out = out.replaceAll(`{${k}}`, String(v));
    return out;
  };
  return Object.assign(t, { lang, cat: (slug: string, fallback: string) => catName(lang, slug, fallback) });
}

/** Category and subcategory names (slugs from @desiconnect/contracts). Missing entries fall back to English. */
const CAT_NAMES: Record<string, { te: string; hi: string }> = {
  events: { te: "ఈవెంట్లు", hi: "कार्यक्रम" },
  "event-services": { te: "పెళ్లిళ్లు & వేడుకలు", hi: "शादी और इवेंट" },
  jobs: { te: "ఉద్యోగాలు", hi: "नौकरियां" },
  "real-estate": { te: "రియల్ ఎస్టేట్", hi: "रियल एस्टेट" },
  realtors: { te: "రియల్టర్లు", hi: "रियल्टर" },
  insurance: { te: "బీమా", hi: "बीमा" },
  lawyers: { te: "న్యాయవాదులు", hi: "वकील" },
  immigration: { te: "ఇమ్మిగ్రేషన్", hi: "आप्रवासन" },
  shopping: { te: "షాపింగ్", hi: "शॉपिंग" },
  emergency: { te: "అత్యవసరం", hi: "आपातकाल" },
  healthcare: { te: "ఆరోగ్య సంరక్షణ", hi: "स्वास्थ्य सेवा" },
  food: { te: "ఆహారం", hi: "खाना" },
  travel: { te: "ప్రయాణం", hi: "यात्रा" },
  education: { te: "విద్య", hi: "शिक्षा" },
  kids: { te: "పిల్లలు & కుటుంబం", hi: "बच्चे और परिवार" },
  "home-services": { te: "ఇంటి సేవలు", hi: "घरेलू सेवाएं" },
  auto: { te: "కార్ సేవలు", hi: "कार सेवाएं" },
  beauty: { te: "అందం & వ్యక్తిగత సంరక్షణ", hi: "सौंदर्य और देखभाल" },
  "tech-services": { te: "టెక్ సహాయం", hi: "टेक सहायता" },
  pets: { te: "పెంపుడు జంతువులు", hi: "पालतू जानवर" },
  "finance-taxes": { te: "ఫైనాన్స్ & పన్నులు", hi: "वित्त और टैक्स" },
  community: { te: "సమాజం", hi: "समुदाय" },
  "nri-services": { te: "ఇండియా & NRI సేవలు", hi: "भारत और NRI सेवाएं" },
  "parents-seniors": { te: "తల్లిదండ్రులు & వృద్ధులు", hi: "माता-पिता और वरिष्ठ" },
  "business-services": { te: "వ్యాపార సేవలు", hi: "व्यावसायिक सेवाएं" },
  restaurants: { te: "రెస్టారెంట్లు", hi: "रेस्टोरेंट" },
  festivals: { te: "పండుగలు", hi: "त्योहार" },
  concerts: { te: "కచేరీలు & ప్రదర్శనలు", hi: "कॉन्सर्ट और शो" },
  religious: { te: "ఆధ్యాత్మికం & భక్తి", hi: "धार्मिक और आध्यात्मिक" },
  networking: { te: "నెట్‌వర్కింగ్", hi: "नेटवर्किंग" },
  "kids-family": { te: "పిల్లలు & కుటుంబం", hi: "बच्चे और परिवार" },
};

export function catName(lang: Lang, slug: string, fallback: string): string {
  return lang === "en" ? fallback : CAT_NAMES[slug]?.[lang] ?? fallback;
}

export const HTML_LANG: Record<Lang, string> = { en: "en", te: "te", hi: "hi" };
