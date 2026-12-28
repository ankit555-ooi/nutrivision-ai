import type { FoodAnalysisResult, FoodScanRecord, MealType, UserProfile } from "@/types/nutrition";
import type { CloudAwareScan } from "@/lib/data-store";
import type { StoredFoodScan } from "@/lib/local-store";
import {
  INDIAN_FOOD_DB,
  INDIAN_FOOD_DB_VERSION,
  recalculateAnalysisFromItems,
  type EditablePlateItem,
  type OilGheeLevel,
} from "@/lib/indian-food-db";
import { DEMO_FOOD_ANALYSIS } from "@/lib/demo-data";

export type CoachDietType = "vegetarian" | "vegan" | "egg" | "non_veg";
export type CoachLocation = "home" | "hostel" | "office" | "travel";
export type CoachCookTime = "no_cook" | "quick" | "full";
export type CoachRegion = "all" | "north" | "south" | "east_west";
export type CoachLanguage = "en" | "hi" | "hinglish";

export interface CoachPreferences {
  diet: CoachDietType;
  location: CoachLocation;
  dailyBudgetInr: number; // 60 | 120 | 250 | 500 (500 = flexible)
  cookTime: CoachCookTime;
  region: CoachRegion;
  availableIngredients: string[];
  language: CoachLanguage;
}

const COACH_PREFS_KEY = "nutrivision_coach_prefs_v1";

export const DEFAULT_COACH_PREFS: CoachPreferences = {
  diet: "vegetarian",
  location: "home",
  dailyBudgetInr: 120,
  cookTime: "quick",
  region: "all",
  availableIngredients: [],
  language: "en",
};

export const AVAILABLE_INGREDIENT_CHIPS = [
  "Soya Chunks",
  "Curd / Dahi",
  "Roasted Chana",
  "Dal",
  "Paneer",
  "Roti / Atta",
  "Rice",
  "Eggs",
  "Oats / Poha",
  "Sattu",
] as const;

export function getStoredCoachPrefs(): CoachPreferences {
  if (typeof window === "undefined") return DEFAULT_COACH_PREFS;
  try {
    const raw = window.localStorage.getItem(COACH_PREFS_KEY);
    if (!raw) return DEFAULT_COACH_PREFS;
    return { ...DEFAULT_COACH_PREFS, ...(JSON.parse(raw) as Partial<CoachPreferences>) };
  } catch {
    return DEFAULT_COACH_PREFS;
  }
}

export function saveStoredCoachPrefs(prefs: CoachPreferences): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(COACH_PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota errors
  }
}

interface CoachCatalogTemplate {
  id: string;
  titles: { en: string; hi: string; hinglish: string };
  dietFit: CoachDietType[];
  locations: CoachLocation[];
  maxCookTime: CoachCookTime;
  region: CoachRegion;
  budgetCapInr: number;
  allergens: string[];
  ingredients: string[];
  tags: string[];
  oilLevel: OilGheeLevel;
  dbItems: Array<{ dbId: string; qty: number }>;
  customMacroBonus?: { kcal: number; protein: number; carbs: number; fat: number; fiber: number; grams: number };
  whyFitsProtein: { en: string; hi: string; hinglish: string };
}

const COACH_MEAL_CATALOG: CoachCatalogTemplate[] = [
  {
    id: "soya-chunks-roti",
    titles: {
      en: "Masala Soya Chunks + 2 Wheat Rotis",
      hi: "मसाला सोया चंक्स + 2 गेहूं की रोटी",
      hinglish: "Masala Soya Chunks + 2 Wheat Roti",
    },
    dietFit: ["vegetarian", "vegan", "egg", "non_veg"],
    locations: ["home", "hostel", "office"],
    maxCookTime: "quick",
    region: "north",
    budgetCapInr: 60,
    allergens: ["Soy", "Wheat / Gluten"],
    ingredients: ["Soya Chunks", "Roti / Atta"],
    tags: ["High Protein", "Budget-friendly", "Vegetarian / Vegan"],
    oilLevel: "light",
    dbItems: [
      { dbId: "roti_wheat", qty: 2 },
      { dbId: "rajma_curry", qty: 1 },
    ],
    // Soya chunks (50g dry boiled ~172 kcal, 26g P, 16g C, 0.3g F, 6.5g Fib) + 2 rotis added cleanly in code:
    customMacroBonus: { kcal: 345, protein: 31, carbs: 49, fat: 3, fiber: 11, grams: 220 },
    whyFitsProtein: {
      en: "Soya chunks provide dense plant protein (~26g per dry 50g cup) at very low ingredient cost.",
      hi: "सोया चंक्स कम खर्च में भरपूर प्रोटीन देते हैं — दिन की प्रोटीन कमी पूरी करने के लिए बेहतरीन।",
      hinglish: "Soya chunks kam budget mein solid protein dete hain — dinner ya lunch ke liye best hai.",
    },
  },
  {
    id: "curd-roasted-chana",
    titles: {
      en: "Plain Curd + Roasted Chana Bowl",
      hi: "दही + भुना चना (क्विक बाउल)",
      hinglish: "Dahi + Bhuna Chana (Quick Option)",
    },
    dietFit: ["vegetarian", "egg", "non_veg"],
    locations: ["home", "hostel", "office", "travel"],
    maxCookTime: "no_cook",
    region: "all",
    budgetCapInr: 60,
    allergens: ["Dairy / Lactose"],
    ingredients: ["Curd / Dahi", "Roasted Chana"],
    tags: ["Quick Alternative", "No-Cook (3 min)", "Hostel / Travel Ready"],
    oilLevel: "none",
    dbItems: [{ dbId: "curd_raita", qty: 1.5 }],
    customMacroBonus: { kcal: 248, protein: 14, carbs: 32, fat: 7, fiber: 6, grams: 215 },
    whyFitsProtein: {
      en: "Zero cooking needed — combines probiotic curd with fiber-rich roasted black chana.",
      hi: "बिना गैस जलाए 3 मिनट में तैयार — दही और भुने चने से तुरंत प्रोटीन व फाइबर मिलता है।",
      hinglish: "Bina cooking ke 3 min mein ready — dahi aur bhune chane se protein + fiber dono milte hain.",
    },
  },
  {
    id: "dal-roti-salad",
    titles: {
      en: "Yellow Toor/Moong Dal + 2 Rotis + Salad",
      hi: "तूर/मूंग दाल + 2 रोटी + सलाद",
      hinglish: "Toor/Moong Dal + 2 Roti + Kachumber Salad",
    },
    dietFit: ["vegetarian", "vegan", "egg", "non_veg"],
    locations: ["home", "hostel", "office"],
    maxCookTime: "quick",
    region: "north",
    budgetCapInr: 60,
    allergens: ["Wheat / Gluten"],
    ingredients: ["Dal", "Roti / Atta"],
    tags: ["Everyday Home Staple", "Balanced Protein + Fiber"],
    oilLevel: "light",
    dbItems: [
      { dbId: "dal_toor_tadka", qty: 1.5 },
      { dbId: "roti_wheat", qty: 2 },
      { dbId: "salad_kachumber", qty: 1 },
    ],
    whyFitsProtein: {
      en: "Classic cereal + legume pairing per ICMR-NIN guidance for steady energy & gut fiber.",
      hi: "दाल और रोटी का संतुलित भारतीय मेल — पचने में आसान और रोज़ के लिए बढ़िया।",
      hinglish: "Dal aur roti ka balanced combo — daily protein aur fiber target ke liye steady choice.",
    },
  },
  {
    id: "sattu-lemon-peanut",
    titles: {
      en: "Roasted Sattu Drink / Chana + Banana (Vegan)",
      hi: "भुना सत्तू + केला (बिना पकाए)",
      hinglish: "Roasted Sattu Sharbat + Banana (No-Cook)",
    },
    dietFit: ["vegetarian", "vegan", "egg", "non_veg"],
    locations: ["home", "hostel", "office", "travel"],
    maxCookTime: "no_cook",
    region: "east_west",
    budgetCapInr: 60,
    allergens: [],
    ingredients: ["Sattu", "Roasted Chana"],
    tags: ["Vegan Friendly", "No-Cook", "Travel & Hostel"],
    oilLevel: "none",
    dbItems: [{ dbId: "fresh_fruit", qty: 1 }],
    customMacroBonus: { kcal: 270, protein: 12, carbs: 46, fat: 4, fiber: 7, grams: 240 },
    whyFitsProtein: {
      en: "100% dairy-free roasted Bengal gram protein ready with just water, lemon & black salt.",
      hi: "सिर्फ पानी और नींबू में मिलाकर तैयार — पूरी तरह प्लांट-बेस्ड और सफर/हॉस्टल के लिए आसान।",
      hinglish: "Sirf paani aur nimbu mein mix karo — 100% vegan, sasta aur hostel/travel best option.",
    },
  },
  {
    id: "idli-sambar-extra",
    titles: {
      en: "3 Steamed Idlis + Extra Drumstick Sambar",
      hi: "3 इडली + एक्स्ट्रा ड्रमस्टिक सांभर",
      hinglish: "3 Steamed Idli + Extra Sambar",
    },
    dietFit: ["vegetarian", "vegan", "egg", "non_veg"],
    locations: ["home", "hostel", "office", "travel"],
    maxCookTime: "quick",
    region: "south",
    budgetCapInr: 120,
    allergens: [],
    ingredients: ["Dal", "Rice"],
    tags: ["South Indian", "Low Oil", "Gut-Friendly"],
    oilLevel: "none",
    dbItems: [
      { dbId: "idli", qty: 3 },
      { dbId: "sambar", qty: 1.5 },
    ],
    whyFitsProtein: {
      en: "Steamed fermented batter + lentil-rich sambar improves mineral absorption with minimal fat.",
      hi: "बिना तले भाप में पकी इडली और दाल वाला सांभर हल्का और पोषक है।",
      hinglish: "Low oil steamed idli aur dal-rich sambar — light digestion ke saath decent protein.",
    },
  },
  {
    id: "paneer-bhurji-roti",
    titles: {
      en: "Low-Oil Paneer Bhurji + 2 Phulkas",
      hi: "कम तेल पनीर भुर्जी + 2 फुल्का",
      hinglish: "Low-Oil Paneer Bhurji + 2 Roti",
    },
    dietFit: ["vegetarian", "egg", "non_veg"],
    locations: ["home", "office"],
    maxCookTime: "quick",
    region: "north",
    budgetCapInr: 120,
    allergens: ["Dairy / Lactose", "Wheat / Gluten"],
    ingredients: ["Paneer", "Roti / Atta"],
    tags: ["High Protein + Calcium", "Vegetarian"],
    oilLevel: "light",
    dbItems: [
      { dbId: "paneer_dish", qty: 1 },
      { dbId: "roti_wheat", qty: 2 },
    ],
    whyFitsProtein: {
      en: "Delivers bioavailable calcium and slow-digesting dairy protein for evening satiety.",
      hi: "पनीर से अच्छी मात्रा में प्रोटीन और हड्डियों के लिए कैल्शियम मिलता है।",
      hinglish: "Paneer se accha protein aur calcium milta hai — shaam ya dinner ke liye filling hai.",
    },
  },
  {
    id: "eggs-poha-curd",
    titles: {
      en: "2 Boiled Eggs + Veg Kanda Poha",
      hi: "2 उबले अंडे + वेज कांदा पोहा",
      hinglish: "2 Boiled Eggs + Veg Poha",
    },
    dietFit: ["egg", "non_veg"],
    locations: ["home", "hostel", "office", "travel"],
    maxCookTime: "quick",
    region: "east_west",
    budgetCapInr: 60,
    allergens: ["Eggs"],
    ingredients: ["Eggs", "Oats / Poha"],
    tags: ["Eggitarian", "Budget-Friendly", "High Bioavailability"],
    oilLevel: "light",
    dbItems: [
      { dbId: "boiled_egg", qty: 2 },
      { dbId: "poha", qty: 1 },
    ],
    whyFitsProtein: {
      en: "2 boiled eggs add ~12.6 g complete protein alongside iron-fortified flattened rice.",
      hi: "2 उबले अंडे पोहे के साथ पूरा अमीनो एसिड प्रोटीन और ऊर्जा देते हैं।",
      hinglish: "2 boiled eggs poha ke saath ~18g protein dete hain — fast aur hostel-friendly.",
    },
  },
  {
    id: "grilled-chicken-dal-roti",
    titles: {
      en: "Tandoori/Grilled Chicken (120g) + Dal + 1 Roti",
      hi: "ग्रिल्ड चिकन (120g) + दाल + 1 रोटी",
      hinglish: "Grilled Chicken (120g) + Dal + 1 Roti",
    },
    dietFit: ["non_veg"],
    locations: ["home", "office"],
    maxCookTime: "full",
    region: "north",
    budgetCapInr: 250,
    allergens: ["Wheat / Gluten"],
    ingredients: ["Dal", "Roti / Atta"],
    tags: ["Highest Lean Protein", "Non-Vegetarian"],
    oilLevel: "light",
    dbItems: [
      { dbId: "chicken_grilled", qty: 1 },
      { dbId: "dal_toor_tadka", qty: 1 },
      { dbId: "roti_wheat", qty: 1 },
    ],
    whyFitsProtein: {
      en: "Lean chicken breast/tikka rapidly closes larger remaining protein gaps with controlled calories.",
      hi: "ग्रिल्ड चिकन कम कैलोरी में सबसे ज्यादा लीन प्रोटीन देता है।",
      hinglish: "Grilled chicken se kam calories mein sabse zyada lean protein milta hai.",
    },
  },
  {
    id: "moong-chilla-curd",
    titles: {
      en: "2 Sprouted Moong Dal Chillas + ½ Bowl Dahi",
      hi: "2 मूंग दाल चीला + आधा कटोरी दही",
      hinglish: "2 Moong Dal Chilla + Half Bowl Dahi",
    },
    dietFit: ["vegetarian", "egg", "non_veg"],
    locations: ["home"],
    maxCookTime: "quick",
    region: "all",
    budgetCapInr: 60,
    allergens: ["Dairy / Lactose"],
    ingredients: ["Dal", "Curd / Dahi"],
    tags: ["Vegetarian", "High Fiber + Protein"],
    oilLevel: "light",
    dbItems: [
      { dbId: "moong_chilla", qty: 2 },
      { dbId: "curd_raita", qty: 0.5 },
    ],
    whyFitsProtein: {
      en: "Whole green moong boosts fiber and keeps post-meal blood glucose steady.",
      hi: "साबुत मूंग दाल का चीला फाइबर और प्लांट प्रोटीन का बेहतरीन स्रोत है।",
      hinglish: "Moong dal chilla aur dahi se steady energy, fiber aur ~20g protein milta hai.",
    },
  },
];

export interface CoachRecommendationItem {
  id: string;
  title: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG: number;
  tags: string[];
  reason: string;
  portionAdvice: string;
  queryForScanner: string;
  analysis: FoodAnalysisResult;
  totalGrams: number;
}

export interface DailyCoachBrief {
  greetingTitle: string;
  streakDays: number;
  todayMealsCount: number;
  isLogIncomplete: boolean;
  incompleteLogNote: string;
  eatenCalories: number;
  targetCalories: number;
  remainingCalories: number;
  eatenProtein: number;
  targetProtein: number;
  proteinPct: number;
  remainingProtein: number;
  eatenFiber: number;
  targetFiber: number;
  remainingFiber: number;
  nextMealLabel: string;
  nextMealType: MealType;
  coachHeadline: string;
  coachSummary: string;
  quickSuggestionTitle: string;
  quickSuggestionReason: string;
  suggestedQuickQuery: string;
  recommendations: CoachRecommendationItem[];
  actionChips: string[];
}

function getLocalDayNum(iso: string): number {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return -1;
  return Math.floor(
    new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() /
      (24 * 60 * 60 * 1000)
  );
}

export function calculateStreakDays(
  scans: Array<CloudAwareScan | FoodScanRecord | StoredFoodScan>
): number {
  if (scans.length === 0) return 0;
  const uniqueDays = Array.from(
    new Set(scans.map((s) => getLocalDayNum(s.created_at)).filter((n) => n > 0))
  ).sort((a, b) => b - a);
  if (uniqueDays.length === 0) return 0;

  const todayNum = getLocalDayNum(new Date().toISOString());
  if (uniqueDays[0] < todayNum - 1) return 0;

  let streak = 1;
  for (let i = 1; i < uniqueDays.length; i++) {
    if (uniqueDays[i] === uniqueDays[i - 1] - 1) streak++;
    else break;
  }
  return streak;
}

function computeTemplateNutrition(tpl: CoachCatalogTemplate): {
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG: number;
  totalGrams: number;
  analysis: FoodAnalysisResult;
} {
  if (tpl.customMacroBonus) {
    const b = tpl.customMacroBonus;
    const baseItems: EditablePlateItem[] = tpl.dbItems.map((di, idx) => {
      const db = INDIAN_FOOD_DB.find((x) => x.id === di.dbId) ?? INDIAN_FOOD_DB[0];
      return {
        id: `coach-${tpl.id}-${idx}`,
        name: db.name,
        category: db.category,
        quantity: di.qty,
        householdUnit: db.householdUnit,
        gramsPerUnit: db.gramsPerUnit,
        dbFoodId: db.id,
        confidence: 100,
        confidenceLabel: "high",
        visualCues: `Daily Coach template (${INDIAN_FOOD_DB_VERSION})`,
      };
    });
    const base = recalculateAnalysisFromItems({
      baseAnalysis: DEMO_FOOD_ANALYSIS,
      items: baseItems,
      oilLevel: tpl.oilLevel,
    });
    const analysis: FoodAnalysisResult = {
      ...base,
      primaryFood: tpl.titles.en,
      estimatedServingSize: {
        description: `${tpl.titles.en} (~${b.grams} g)`,
        gramsEstimate: b.grams,
        minGrams: Math.round(b.grams * 0.9),
        maxGrams: Math.round(b.grams * 1.1),
        isRoughEstimate: true,
      },
      macros: {
        calories: { value: b.kcal, min: Math.round(b.kcal * 0.9), max: Math.round(b.kcal * 1.1), unit: "kcal", basis: "verified_reference" },
        proteinGrams: { value: b.protein, min: Math.round(b.protein * 0.9), max: Math.round(b.protein * 1.1), unit: "g", basis: "verified_reference" },
        carbohydratesGrams: { value: b.carbs, min: Math.round(b.carbs * 0.9), max: Math.round(b.carbs * 1.1), unit: "g", basis: "verified_reference" },
        fatGrams: { value: b.fat, min: Math.round(b.fat * 0.85), max: Math.round(b.fat * 1.15), unit: "g", basis: "verified_reference" },
        fiberGrams: { value: b.fiber, min: Math.round(b.fiber * 0.9), max: Math.round(b.fiber * 1.1), unit: "g", basis: "verified_reference" },
      },
    };
    return {
      calories: b.kcal,
      proteinG: b.protein,
      carbsG: b.carbs,
      fatG: b.fat,
      fiberG: b.fiber,
      totalGrams: b.grams,
      analysis,
    };
  }

  const plateItems: EditablePlateItem[] = tpl.dbItems.map((di, idx) => {
    const db = INDIAN_FOOD_DB.find((x) => x.id === di.dbId) ?? INDIAN_FOOD_DB[0];
    return {
      id: `coach-${tpl.id}-${idx}`,
      name: db.name,
      category: db.category,
      quantity: di.qty,
      householdUnit: db.householdUnit,
      gramsPerUnit: db.gramsPerUnit,
      dbFoodId: db.id,
      confidence: 100,
      confidenceLabel: "high",
      visualCues: `Verified DB portion (${di.qty} ${db.householdUnit})`,
    };
  });

  const calc = recalculateAnalysisFromItems({
    baseAnalysis: DEMO_FOOD_ANALYSIS,
    items: plateItems,
    oilLevel: tpl.oilLevel,
  });

  return {
    calories: Math.round(calc.macros.calories.value),
    proteinG: Math.round(calc.macros.proteinGrams.value * 10) / 10,
    carbsG: Math.round(calc.macros.carbohydratesGrams.value * 10) / 10,
    fatG: Math.round(calc.macros.fatGrams.value * 10) / 10,
    fiberG: Math.round(calc.macros.fiberGrams.value * 10) / 10,
    totalGrams: Math.round(calc.estimatedServingSize.gramsEstimate),
    analysis: { ...calc, primaryFood: tpl.titles.en },
  };
}

export function buildDailyCoachBrief(opts: {
  profile: UserProfile;
  scans: Array<CloudAwareScan | FoodScanRecord | StoredFoodScan>;
  prefs?: CoachPreferences;
  nowHour?: number;
}): DailyCoachBrief {
  const { profile, scans, prefs = DEFAULT_COACH_PREFS } = opts;
  const hour = opts.nowHour ?? new Date().getHours();
  const todayStr = new Date().toDateString();

  const todaysScans = scans.filter(
    (s) => new Date(s.created_at).toDateString() === todayStr
  );

  let eatenCal = 0;
  let eatenProt = 0;
  let eatenFib = 0;
  let highSodiumToday = false;

  for (const s of todaysScans) {
    const m = s.analysis?.macros;
    if (!m) continue;
    eatenCal += m.calories.value;
    eatenProt += m.proteinGrams.value;
    eatenFib += m.fiberGrams.value;
    if ((m.sodiumMg?.value ?? 0) > 700) highSodiumToday = true;
  }

  eatenCal = Math.round(eatenCal);
  eatenProt = Math.round(eatenProt);
  eatenFib = Math.round(eatenFib);

  const calTarget = profile.daily_calorie_target || 2000;
  const protTarget = profile.daily_protein_target || 65;
  const fibTarget = profile.daily_fiber_target || 30;

  const remCal = Math.max(0, calTarget - eatenCal);
  const remProt = Math.max(0, protTarget - eatenProt);
  const remFib = Math.max(0, fibTarget - eatenFib);
  const proteinPct = Math.min(100, Math.round((eatenProt / Math.max(1, protTarget)) * 100));
  const streakDays = calculateStreakDays(scans);

  const lang = prefs.language;

  // Accounting honestly for incomplete logs
  const isLogIncomplete = todaysScans.length < 2;
  const incompleteLogNote =
    lang === "hi"
      ? todaysScans.length === 0
        ? "आज अभी कोई भोजन लॉग नहीं हुआ है — पहले अपना खाया हुआ खाना जोड़ें या नीचे सुझाव चुनें।"
        : `अभी तक आज का केवल ${todaysScans.length} भोजन लॉग है। यदि आपने बीच में चाय/नाश्ता किया है तो लक्ष्य अपने हिसाब से देखें।`
      : lang === "hinglish"
        ? todaysScans.length === 0
          ? "Aaj abhi 0 meals logged hain — pehle breakfast/lunch log karein ya niche option dekhein."
          : `Abhi tak aaj sirf ${todaysScans.length} meal log hua hai (incomplete log). Unlogged snacks ko dhyan mein rakh kar portion adjust karein.`
        : todaysScans.length === 0
          ? "No meals logged today yet — log what you ate or preview smart next-meal options below."
          : `Only ${todaysScans.length} meal logged so far today (partial log). If you had unlogged tea, milk, or snacks, adjust your next portion accordingly.`;

  let nextMealLabel = "Dinner Guidance";
  let nextMealType: MealType = "dinner";
  let greetingTitle =
    lang === "hi"
      ? "शाम का स्मार्ट मार्गदर्शन"
      : lang === "hinglish"
        ? "Evening Smart Guidance"
        : "Personalized Evening Guidance";

  if (hour < 11) {
    nextMealLabel = "Breakfast Guidance";
    nextMealType = "breakfast";
    greetingTitle =
      lang === "hi"
        ? "सुबह का पोषण कोच"
        : lang === "hinglish"
          ? "Morning Fuel Coach"
          : "Personalized Morning Guidance";
  } else if (hour < 16) {
    nextMealLabel = "Lunch Guidance";
    nextMealType = "lunch";
    greetingTitle =
      lang === "hi"
        ? "दोपहर के खाने का कोच"
        : lang === "hinglish"
          ? "Midday Lunch Coach"
          : "Personalized Lunch Guidance";
  } else if (hour < 19) {
    nextMealLabel = "Snack / Evening Coach";
    nextMealType = "snack";
    greetingTitle =
      lang === "hi"
        ? "शाम का स्मार्ट नाश्ता"
        : lang === "hinglish"
          ? "Evening Guidance"
          : "Personalized Evening Guidance";
  }

  const timeRank: Record<CoachCookTime, number> = { no_cook: 0, quick: 1, full: 2 };
  const allergiesLower = new Set(profile.food_allergies.map((a) => a.toLowerCase()));

  // Filter & score curated meal templates against actual preferences, location, budget, cookTime, ingredients, and allergies
  const scored = COACH_MEAL_CATALOG.filter((tpl) => {
    if (!tpl.dietFit.includes(prefs.diet)) return false;
    if (tpl.budgetCapInr > prefs.dailyBudgetInr) return false;
    if (timeRank[tpl.maxCookTime] > timeRank[prefs.cookTime]) return false;
    // Strict allergy exclusion
    const hitsAllergy = tpl.allergens.some(
      (al) =>
        allergiesLower.has(al.toLowerCase()) ||
        profile.food_allergies.some((ua) =>
          al.toLowerCase().includes(ua.toLowerCase())
        )
    );
    if (hitsAllergy) return false;
    return true;
  })
    .map((tpl) => {
      const nut = computeTemplateNutrition(tpl);
      let score = 0;
      if (tpl.locations.includes(prefs.location)) score += 30;
      if (prefs.region === "all" || tpl.region === prefs.region || tpl.region === "all") {
        score += 18;
      }
      // Prefer recipes matching pantry ingredients the user actually has
      const ingMatches = tpl.ingredients.filter((i) =>
        prefs.availableIngredients.includes(i)
      ).length;
      score += ingMatches * 22;

      // Nutrient gap priority: protein gap > fiber gap > lighter kcal
      if (remProt >= 18) score += Math.min(40, nut.proteinG * 1.4);
      if (remCal > 0 && nut.calories <= remCal + 120) score += 15;
      else if (remCal < 350 && nut.calories <= 320) score += 25;

      return { tpl, nut, score };
    })
    .sort((a, b) => b.score - a.score);

  // Always return at least 2 fallback allergy-safe options even if overly strict filters return <2
  const pool =
    scored.length >= 2
      ? scored.slice(0, 3)
      : COACH_MEAL_CATALOG.filter(
          (tpl) =>
            tpl.dietFit.includes(prefs.diet) &&
            !tpl.allergens.some((al) => allergiesLower.has(al.toLowerCase()))
        )
          .slice(0, 3)
          .map((tpl) => ({ tpl, nut: computeTemplateNutrition(tpl), score: 1 }));

  const recommendations: CoachRecommendationItem[] = pool.map(({ tpl, nut }, idx) => {
    const portionAdvice =
      lang === "hi"
        ? `बाकी बचे लक्ष्य (${remCal} kcal, ${remProt}g प्रोटीन) के अनुसार मात्रा चुनें।`
        : lang === "hinglish"
          ? `Baaki bache target (${remCal} kcal, ${remProt}g protein) ke hisab se portion adjust karein.`
          : idx === 0
            ? `Adjust portion to your remaining targets (${remCal} kcal • ${remProt}g protein left).`
            : "Quick alternative — zero heavy prep needed.";

    return {
      id: tpl.id,
      title: tpl.titles[lang],
      calories: nut.calories,
      proteinG: nut.proteinG,
      carbsG: nut.carbsG,
      fatG: nut.fatG,
      fiberG: nut.fiberG,
      tags: tpl.tags,
      reason: tpl.whyFitsProtein[lang],
      portionAdvice,
      queryForScanner: tpl.titles.en,
      analysis: nut.analysis,
      totalGrams: nut.totalGrams,
    };
  });

  const lowProteinFlag =
    todaysScans.length >= 2 && remProt > Math.round(protTarget * 0.35);

  const coachHeadline =
    todaysScans.length === 0
      ? lang === "hi"
        ? "आज का पहला भोजन लॉग करके शुरुआत करें — स्कैन करें या नीचे दिए विकल्पों में से चुनें।"
        : lang === "hinglish"
          ? "Aaj ka pehla meal log karke shuruat karein — upar Scan dabayein ya niche option dekhein."
          : "Start by logging your first meal — tap Scan or pick one of the Indian meal ideas below."
      : todaysScans.length === 1
        ? lang === "hi"
          ? `अब तक लॉग किए गए 1 भोजन (${eatenCal} kcal, ${eatenProt}g प्रोटीन) के आधार पर — बाकी भोजन जोड़ने तक आपका दैनिक अनुमान अधूरा है।`
          : lang === "hinglish"
            ? `Abhi tak ke 1 logged meal (${eatenCal} kcal, ${eatenProt}g protein) ke aadhar par — baaki meals add hone tak daily estimate adhura hai.`
            : `Based on your logged meal so far (${eatenCal} kcal, ${eatenProt}g protein) — your daily estimate is incomplete until your remaining meals are logged.`
        : lang === "hi"
          ? lowProteinFlag
            ? `आपका वर्तमान अनुमानित सेवन ${eatenCal} / ${calTarget} kcal और ${eatenProt} / ${protTarget} g प्रोटीन है — अगले भोजन में प्रोटीन स्रोत जोड़ें।`
            : `आपका वर्तमान अनुमानित सेवन ${eatenCal} / ${calTarget} kcal और ${eatenProt} / ${protTarget} g प्रोटीन है — संतुलित प्रगति जारी है।`
          : lang === "hinglish"
            ? lowProteinFlag
              ? `Aapka current estimated intake ${eatenCal} / ${calTarget} kcal aur ${eatenProt} / ${protTarget} g protein hai — next meal mein protein add karein.`
              : `Aapka current estimated intake ${eatenCal} / ${calTarget} kcal aur ${eatenProt} / ${protTarget} g protein hai — track balance accha hai.`
            : lowProteinFlag
              ? `Your current estimated intake is ${eatenCal} / ${calTarget} kcal and ${eatenProt} / ${protTarget} g protein (${proteinPct}%). Consider adding a protein source in your next meal.`
              : `Your current estimated intake is ${eatenCal} / ${calTarget} kcal and ${eatenProt} / ${protTarget} g protein. Tracking cleanly across today's meals.`;

  const topRec = recommendations[0];
  const coachSummary =
    todaysScans.length === 0
      ? `Target today: ${calTarget} kcal • ${protTarget}g protein • ${fibTarget}g fiber.`
      : `Logged ${todaysScans.length} meal${todaysScans.length === 1 ? "" : "s"} (${eatenCal} kcal, ${eatenProt}g protein). Remaining: ${remCal} kcal & ${remProt}g protein.`;

  const actionChips: string[] = [];
  if (highSodiumToday) actionChips.push("Hydrate well to offset higher earlier sodium");
  if (remProt > 15) actionChips.push(`Prioritize ~${Math.min(35, remProt)}g protein next`);
  if (remFib > 6) actionChips.push("Add raw kachumber / cucumber side (+fiber)");
  if (actionChips.length === 0) actionChips.push("On track with daily targets");

  return {
    greetingTitle,
    streakDays,
    todayMealsCount: todaysScans.length,
    isLogIncomplete,
    incompleteLogNote,
    eatenCalories: eatenCal,
    targetCalories: calTarget,
    remainingCalories: remCal,
    eatenProtein: eatenProt,
    targetProtein: protTarget,
    proteinPct,
    remainingProtein: remProt,
    eatenFiber: eatenFib,
    targetFiber: fibTarget,
    remainingFiber: remFib,
    nextMealLabel,
    nextMealType,
    coachHeadline,
    coachSummary,
    quickSuggestionTitle: topRec?.title || "Dal + 2 Wheat Phulkas + Dahi",
    quickSuggestionReason: topRec?.reason || "Balanced protein and steady complex carbs.",
    suggestedQuickQuery: topRec?.queryForScanner || "1 katori dal, 2 wheat rotis, curd",
    recommendations,
    actionChips,
  };
}
