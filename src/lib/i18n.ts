export type AppLanguage = "en" | "hi";

export interface AppCopy {
  nav: {
    scan: string;
    results: string;
    anatomy3d: string;
    compare: string;
    feedback: string;
    more: string;
    searchPlaceholder: string;
    listening: string;
    guest: string;
    localProfile: string;
    cloudSynced: string;
    switchAccount: string;
    proLabel: string;
    dockScan: string;
    dockResults: string;
    dockBody: string;
    dockExpiry: string;
    dockGetApp: string;
  };
  welcome: {
    eyebrow: string;
    title: string;
    subtitle: string;
    chooseLangLabel: string;
    hindiLabel: string;
    hindiHint: string;
    englishLabel: string;
    englishHint: string;
    continueGuest: string;
    continueGuestHint: string;
    googleBtn: string;
    signInOrJoin: string;
    signInTab: string;
    createTab: string;
    magicTab: string;
    backToChoice: string;
    emailPlaceholder: string;
    passwordPlaceholder: string;
    namePlaceholder: string;
    submitSignIn: string;
    submitCreate: string;
    submitMagic: string;
    trustLine: string;
  };
  scanner: {
    lensBadge: string;
    cameraBtn: string;
    closeCam: string;
    galleryBtn: string;
    captureBtn: string;
    retakeBtn: string;
    snapTitle: string;
    snapDesc: string;
    openCam: string;
    uploadPhoto: string;
    samplesLabel: string;
    resultsLink: string;
    scanHeading: string;
    scanSub: string;
    aiBadge: string;
    inputPlaceholder: string;
    mealTimeLabel: string;
    weightLabel: string;
    weightPlaceholder: string;
    breakfast: string;
    lunch: string;
    dinner: string;
    snack: string;
    capHealthTitle: string;
    capHealthDesc: string;
    capFreshTitle: string;
    capFreshDesc: string;
    capBodyTitle: string;
    capBodyDesc: string;
    ctaAnalyze: string;
    footerHint: string;
    presets: [string, string, string, string];
  };
  overview: {
    tabMeal: string;
    tabHealth: string;
    tabVitamins: string;
    tabHealthyBtn: string;
    tabVitaminsBtn: string;
    liveScan: string;
    sampleProfile: string;
    tapItems: string;
    dailyCaloriesSuffix: string;
    aboutRange: string;
    protein: string;
    carbs: string;
    fats: string;
    fiber: string;
    packaged: string;
    freshFood: string;
    checkExpirySwaps: string;
    fullDetails: string;
    isHealthyEyebrow: string;
    yesHealthy: string;
    limitFood: string;
    benefitsTitle: string;
    risksTitle: string;
    swapLabel: string;
    bodyEffectsLabel: string;
    goodTag: string;
    harmfulTag: string;
    eduNote: string;
    viewVitamins: string;
    see3DBody: string;
    microTitle: string;
    microSub: string;
    filterAll: string;
    filterMinerals: string;
    filterVitamins: string;
    dailyNeed: string;
    anatomyScanTitle: string;
    anatomyPlaceholder: string;
    anatomyBtn: string;
    anatomyHintGood: string;
    anatomyHintBad: string;
    anatomyHintTap: string;
    backToOverview: string;
    isoImpact: string;
    isoGreen: string;
    isoRed: string;
    isoFull: string;
  };
  proModal: {
    badge: string;
    title: string;
    subtitle: string;
    freeTitle: string;
    freePrice: string;
    freePoints: string[];
    proTitle: string;
    proPrice: string;
    proPoints: string[];
    waitlistBtn: string;
    waitlistDone: string;
    closeBtn: string;
  };
}

export const COPY_BY_LANG: Record<AppLanguage, AppCopy> = {
  en: {
    nav: {
      scan: "Scan",
      results: "Results",
      anatomy3d: "3D Body",
      compare: "Compare",
      feedback: "Feedback",
      more: "More",
      searchPlaceholder: "Search meals or ingredients...",
      listening: "Listening for dish name...",
      guest: "Guest",
      localProfile: "Guest mode • Local",
      cloudSynced: "Cloud synced",
      switchAccount: "Sign in / Switch",
      proLabel: "Pro",
      dockScan: "Scan",
      dockResults: "Results",
      dockBody: "3D Body",
      dockExpiry: "Expiry",
      dockGetApp: "Get App",
    },
    welcome: {
      eyebrow: "AI FOOD & 3D BODY INTELLIGENCE",
      title: "Eat smarter with instant clarity",
      subtitle:
        "Choose your comfortable language and start scanning Indian meals or food packets in seconds.",
      chooseLangLabel: "1. Choose Language / अपनी भाषा चुनें",
      hindiLabel: "हिंदी (Hindi)",
      hindiHint: "सरल हिंदी में भोजन, स्वास्थ्य और 3D रिपोर्ट",
      englishLabel: "English",
      englishHint: "Nutrition, expiry & 3D organ view in English",
      continueGuest: "Continue as Guest",
      continueGuestHint: "Instant access • No signup needed",
      googleBtn: "Continue with Google",
      signInOrJoin: "Sign In with Email or Create Account",
      signInTab: "Sign In",
      createTab: "Create Account",
      magicTab: "Email Link",
      backToChoice: "Back",
      emailPlaceholder: "you@example.com",
      passwordPlaceholder: "Password (min 6 chars)",
      namePlaceholder: "Your Name",
      submitSignIn: "Sign In & Enter App",
      submitCreate: "Create Account & Enter",
      submitMagic: "Send Magic Login Link",
      trustLine: "Free meal scanner • Switch language anytime • Pro cloud plans ready",
    },
    scanner: {
      lensBadge: "Optical Lens",
      cameraBtn: "Camera",
      closeCam: "Close Cam",
      galleryBtn: "Gallery",
      captureBtn: "Capture & Scan Meal",
      retakeBtn: "Retake",
      snapTitle: "Snap a Plate or Food Label",
      snapDesc:
        "Instant calories, health %, expiry date & 3D body mapping — or type below.",
      openCam: "Open Camera",
      uploadPhoto: "Upload Photo",
      samplesLabel: "Samples:",
      resultsLink: "Results",
      scanHeading: "Scan Any Meal",
      scanSub:
        "Type a meal, speak it, or snap a photo for instant nutrition & 3D body insights.",
      aiBadge: "AI Vision",
      inputPlaceholder: "e.g. 2 rotis dal tadka, samosa, or paneer tikka…",
      mealTimeLabel: "Meal Time",
      weightLabel: "Weight (opt)",
      weightPlaceholder: "e.g. 350g",
      breakfast: "Breakfast",
      lunch: "Lunch",
      dinner: "Dinner",
      snack: "Snack",
      capHealthTitle: "Score & Balance",
      capHealthDesc: "Nutrient balance & safety guidance",
      capFreshTitle: "Fresh / EXP",
      capFreshDesc: "Pack expiry or safe hours",
      capBodyTitle: "3D Body",
      capBodyDesc: "Green helps • Red strains",
      ctaAnalyze: "Check Meal Health & Nutrition",
      footerHint: "Works with photos, labels or text",
      presets: [
        "2 rotis, dal tadka & salad",
        "Masala dosa with sambar",
        "Rajma chawal & onion",
        "Fried samosa & jalebi",
      ],
    },
    overview: {
      tabMeal: "Meal & Macros",
      tabHealth: "Health & Risks",
      tabVitamins: "Vitamins",
      tabHealthyBtn: "Healthy? Benefits & Risks",
      tabVitaminsBtn: "Vitamins & Minerals",
      liveScan: "Live Scan",
      sampleProfile: "Indian Meal Profile",
      tapItems: "Tap Items",
      dailyCaloriesSuffix: "% of daily calories",
      aboutRange: "About",
      protein: "Protein",
      carbs: "Carbs",
      fats: "Fats",
      fiber: "Fiber",
      packaged: "Packaged",
      freshFood: "Fresh Food",
      checkExpirySwaps: "Check Expiry & Swaps",
      fullDetails: "Full Details",
      isHealthyEyebrow: "Is This Meal Healthy?",
      yesHealthy: "Yes, Healthy Choice",
      limitFood: "Eat Sparingly / Limit",
      benefitsTitle: "Health Benefits",
      risksTitle: "Nutrient Balance & Considerations",
      swapLabel: "Better Swap:",
      bodyEffectsLabel: "3D Body Effects:",
      goodTag: "Supports",
      harmfulTag: "Moderation",
      eduNote: "Educational nutrition & risk guide — not medical diagnosis.",
      viewVitamins: "View Vitamins →",
      see3DBody: "See on 3D Body →",
      microTitle: "Key Vitamins & Minerals",
      microSub:
        "How much of your daily vitamin & mineral need this meal gives — tap any ring to see where it helps in your body",
      filterAll: "All",
      filterMinerals: "Minerals",
      filterVitamins: "Vitamins",
      dailyNeed: "Daily Need",
      anatomyScanTitle: "3D Scan Effect:",
      anatomyPlaceholder: "Test food on 3D (e.g. Fried Samosa)...",
      anatomyBtn: "Show on 3D Body",
      anatomyHintGood: "Green",
      anatomyHintBad: "Red",
      anatomyHintTap:
        "Tap any muscle, bone, or organ below to see what foods keep it healthier.",
      backToOverview: "← Back to Overview",
      isoImpact: "Impact Only",
      isoGreen: "Green (Supports)",
      isoRed: "Amber (Moderation)",
      isoFull: "Full Body",
    },
    proModal: {
      badge: "NUTRIVISION PRO",
      title: "Ongoing Value Worth ₹149/month",
      subtitle:
        "Safety checks, portion edits, basic labels & 3D body guide stay 100% Free — Pro unlocks adaptive weekly planning powered by your real meal logs.",
      freeTitle: "Free Forever",
      freePrice: "₹0 / mo",
      freePoints: [
        "Fair daily allowance (5 dish/packet scans/day) + editable portions",
        "Basic label checks, safety warnings & Best Before/Use By guide",
        "Daily food log, basic nutrient summary & 3D viewer",
        "Local device scan history",
      ],
      proTitle: "NutriVision Pro",
      proPrice: "₹149 / mo",
      proPoints: [
        "Adaptive 7-day Indian meal plan tuned to your preferences, budget & actual logs",
        "Weekly trends + auto-built Indian shopping list & recipe substitutions",
        "Higher fair-use scan allowance (up to 30 scans/day)",
        "Cloud backup, multi-device sync & optional family profiles",
      ],
      waitlistBtn: "Try Weekly Plan Beta (₹149/mo)",
      waitlistDone: "Saved! You're on the NutriVision Pro early-access list.",
      closeBtn: "Continue Free",
    },
  },
  hi: {
    nav: {
      scan: "स्कैन",
      results: "रिपोर्ट",
      anatomy3d: "3D शरीर",
      compare: "तुलना",
      feedback: "सुझाव",
      more: "अधिक",
      searchPlaceholder: "खाना या सामग्री लिखें...",
      listening: "बोलिए, हम सुन रहे हैं...",
      guest: "अतिथि",
      localProfile: "अतिथि मोड • लोकल",
      cloudSynced: "क्लाउड सेव",
      switchAccount: "लॉगिन / बदलें",
      proLabel: "Pro",
      dockScan: "स्कैन",
      dockResults: "रिपोर्ट",
      dockBody: "3D शरीर",
      dockExpiry: "एक्सपायरी",
      dockGetApp: "ऐप लें",
    },
    welcome: {
      eyebrow: "AI भोजन और 3D स्वास्थ्य गाइड",
      title: "सही खान-पान की तुरंत और आसान पहचान",
      subtitle:
        "अपनी पसंद की भाषा चुनें और भारतीय खाने या पैकेट की जांच सेकंडों में शुरू करें।",
      chooseLangLabel: "1. भाषा चुनें / Choose Language",
      hindiLabel: "हिंदी (Hindi)",
      hindiHint: "सरल हिंदी में कैलोरी, स्वास्थ्य और 3D शरीर रिपोर्ट",
      englishLabel: "English",
      englishHint: "View nutrition, expiry & 3D organs in English",
      continueGuest: "अतिथि के रूप में शुरू करें",
      continueGuestHint: "तुरंत उपयोग करें • बिना लॉगिन",
      googleBtn: "Google से लॉगिन करें",
      signInOrJoin: "ईमेल से लॉगिन या मुफ़्त खाता बनाएं",
      signInTab: "लॉगिन",
      createTab: "नया खाता",
      magicTab: "ईमेल लिंक",
      backToChoice: "वापस",
      emailPlaceholder: "aapka@email.com",
      passwordPlaceholder: "पासवर्ड (कम से कम 6 अक्षर)",
      namePlaceholder: "आपका पूरा नाम",
      submitSignIn: "लॉगिन करें और आगे बढ़ें",
      submitCreate: "खाता बनाएं और शुरू करें",
      submitMagic: "लॉगिन लिंक ईमेल करें",
      trustLine: "मुफ़्त फ़ूड स्कैनर • कभी भी भाषा बदलें • प्रो प्लान तैयार",
    },
    scanner: {
      lensBadge: "ऑप्टिकल लेंस",
      cameraBtn: "कैमरा",
      closeCam: "बंद करें",
      galleryBtn: "गैलरी",
      captureBtn: "फ़ोटो खींचें और जांचें",
      retakeBtn: "दोबारा लें",
      snapTitle: "थाली या खाने के पैकेट की फ़ोटो लें",
      snapDesc:
        "तुरंत कैलोरी, सेहत %, एक्सपायरी तारीख और 3D असर जानें — या नीचे लिखें।",
      openCam: "कैमरा खोलें",
      uploadPhoto: "फ़ोटो अपलोड करें",
      samplesLabel: "उदाहरण:",
      resultsLink: "रिपोर्ट देखें",
      scanHeading: "कोई भी भोजन स्कैन करें",
      scanSub:
        "खाने का नाम लिखें, बोलें या फ़ोटो लें — तुरंत स्वास्थ्य और 3D असर देखें।",
      aiBadge: "AI विज़न",
      inputPlaceholder: "जैसे: 2 रोटी दाल तड़का, समोसा, या पनीर टिक्का…",
      mealTimeLabel: "भोजन का समय",
      weightLabel: "वज़न (वैकल्पिक)",
      weightPlaceholder: "जैसे 350g",
      breakfast: "नाश्ता",
      lunch: "दोपहर",
      dinner: "रात",
      snack: "स्नैक",
      capHealthTitle: "स्कोर और संतुलन",
      capHealthDesc: "पोषण संतुलन और सुरक्षा गाइड",
      capFreshTitle: "ताज़गी / EXP",
      capFreshDesc: "पैकेट एक्सपायरी या सुरक्षित समय",
      capBodyTitle: "3D शरीर",
      capBodyDesc: "हरा = अच्छा • लाल = नुकसान",
      ctaAnalyze: "भोजन की सेहत और पोषण जांचें",
      footerHint: "फ़ोटो, लेबल या नाम से काम करता है",
      presets: [
        "2 रोटी, दाल तड़का और सलाद",
        "मसाला डोसा और सांभर",
        "राजमा चावल और प्याज",
        "तला हुआ समोसा और जलेबी",
      ],
    },
    overview: {
      tabMeal: "भोजन और मैक्रो",
      tabHealth: "सेहत और खतरे",
      tabVitamins: "विटामिन",
      tabHealthyBtn: "स्वस्थ? लाभ और खतरे",
      tabVitaminsBtn: "विटामिन और मिनरल्स",
      liveScan: "लाइव स्कैन",
      sampleProfile: "भारतीय थाली उदाहरण",
      tapItems: "आइटम देखें",
      dailyCaloriesSuffix: "% दैनिक कैलोरी का",
      aboutRange: "लगभग",
      protein: "प्रोटीन",
      carbs: "कार्ब्स",
      fats: "फैट",
      fiber: "फाइबर",
      packaged: "पैकेट बंद",
      freshFood: "ताज़ा भोजन",
      checkExpirySwaps: "एक्सपायरी और विकल्प देखें",
      fullDetails: "पूरी जानकारी",
      isHealthyEyebrow: "क्या यह भोजन स्वस्थ है?",
      yesHealthy: "हाँ, यह स्वस्थ विकल्प है",
      limitFood: "कम मात्रा में खाएं / सावधानी",
      benefitsTitle: "स्वास्थ्य लाभ (Benefits)",
      risksTitle: "पोषण संतुलन और सावधानियाँ",
      swapLabel: "बेहतर विकल्प:",
      bodyEffectsLabel: "3D शरीर पर असर:",
      goodTag: "सहायक",
      harmfulTag: "संयम",
      eduNote: "शैक्षिक पोषण जानकारी — यह डॉक्टरी सलाह नहीं है।",
      viewVitamins: "विटामिन देखें →",
      see3DBody: "3D शरीर पर देखें →",
      microTitle: "मुख्य विटामिन और मिनरल्स",
      microSub:
        "यह भोजन आपकी रोज़ की कितनी जरूरत पूरी करता है — 3D शरीर पर देखने के लिए किसी भी रिंग पर टैप करें",
      filterAll: "सभी",
      filterMinerals: "मिनरल्स",
      filterVitamins: "विटामिन",
      dailyNeed: "दैनिक जरूरत",
      anatomyScanTitle: "3D जांच असर:",
      anatomyPlaceholder: "3D पर कोई खाना जांचें (जैसे समोसा)...",
      anatomyBtn: "3D शरीर पर दिखाएं",
      anatomyHintGood: "हरा रंग",
      anatomyHintBad: "लाल रंग",
      anatomyHintTap:
        "यह जानने के लिए कि किस अंग के लिए क्या खाएं, नीचे किसी भी हिस्से पर टैप करें।",
      backToOverview: "← रिपोर्ट पर वापस जाएं",
      isoImpact: "मुख्य असर",
      isoGreen: "हरा (सहायक)",
      isoRed: "संतुलन (Moderation)",
      isoFull: "पूरा शरीर",
    },
    proModal: {
      badge: "NUTRIVISION PRO",
      title: "₹149/माह — सही साप्ताहिक प्लान",
      subtitle:
        "बुनियादी सुरक्षा जांच, मात्रा बदलना, लेबल और 3D व्यू हमेशा मुफ़्त है — Pro आपके असली मील लॉग से साप्ताहिक डाइट प्लान बनाता है।",
      freeTitle: "हमेशा मुफ़्त",
      freePrice: "₹0 / माह",
      freePoints: [
        "रोज़ाना 5 मुफ़्त फ़ूड व पैकेट स्कैन + मात्रा बदलने की सुविधा",
        "बुनियादी सुरक्षा जानकारी और Best Before / Use By गाइड",
        "दैनिक लॉग, पोषण सारांश और 3D व्यूअर",
        "लोकल डिवाइस इतिहास",
      ],
      proTitle: "NutriVision Pro",
      proPrice: "₹149 / माह",
      proPoints: [
        "आपकी पसंद, बजट और असली लॉग पर आधारित साप्ताहिक भारतीय डाइट प्लान",
        "साप्ताहिक ट्रेंड, राशन शॉपिंग लिस्ट और आसान देसी विकल्प",
        "अधिक फेयर-यूज़ स्कैन (रोज़ाना 30 स्कैन तक)",
        "क्लाउड बैकअप और मल्टी-डिवाइस सिंक",
      ],
      waitlistBtn: "साप्ताहिक प्लान बीटा आज़माएं (₹149/माह)",
      waitlistDone: "धन्यवाद! आप NutriVision Pro की अर्ली-एक्सेस सूची में जुड़ गए हैं।",
      closeBtn: "मुफ़्त जारी रखें",
    },
  },
};
