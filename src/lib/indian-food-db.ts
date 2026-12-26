import type { FoodAnalysisResult } from "@/types/nutrition";
import { resolveHealthAssessment } from "@/lib/nutrition-helpers";

/**
 * Curated Indian Food Composition Database
 * Compiled from ICMR-NIN Indian Food Composition Tables (IFCT 2017) & standard cooked recipe yields.
 * Used for deterministic in-code nutrition calculation when users edit thali items or household portions.
 */
export const INDIAN_FOOD_DB_VERSION = "IFCT-2017 / NIN-USDA v1.0";
export const INDIAN_FOOD_DB_SOURCE =
  "ICMR-NIN IFCT 2017 & Standard Home-Cooked Indian Yields";

export type HouseholdUnit =
  | "roti"
  | "katori"
  | "bowl"
  | "ladle"
  | "spoon"
  | "piece"
  | "cup"
  | "slice"
  | "plate"
  | "g";

export type OilGheeLevel = "none" | "light" | "medium" | "rich" | "unknown";

export const OIL_GHEE_OPTIONS: Array<{
  id: Exclude<OilGheeLevel, "unknown">;
  label: string;
  hiLabel: string;
  hint: string;
  extraGrams: number;
  extraKcal: number;
  extraSatFatG: number;
}> = [
  {
    id: "none",
    label: "None / Boiled",
    hiLabel: "बिना तेल",
    hint: "0 tsp",
    extraGrams: 0,
    extraKcal: 0,
    extraSatFatG: 0,
  },
  {
    id: "light",
    label: "Light",
    hiLabel: "हल्का (1 चम्मच)",
    hint: "~1 tsp (45 kcal)",
    extraGrams: 5,
    extraKcal: 45,
    extraSatFatG: 1.5,
  },
  {
    id: "medium",
    label: "Medium",
    hiLabel: "सामान्य (1 बड़ा चम्मच)",
    hint: "~1 tbsp (108 kcal)",
    extraGrams: 12,
    extraKcal: 108,
    extraSatFatG: 3.6,
  },
  {
    id: "rich",
    label: "Rich / Tadka",
    hiLabel: "ज्यादा घी/तेल",
    hint: "2+ tbsp (198 kcal)",
    extraGrams: 22,
    extraKcal: 198,
    extraSatFatG: 7.2,
  },
];

export interface IndianFoodDbEntry {
  id: string;
  name: string;
  hindiName?: string;
  state?: "raw" | "cooked";
  aliases: string[];
  category: string;
  householdUnit: HouseholdUnit;
  gramsPerUnit: number;
  approxCostInr: number;
  per100g: {
    kcal: number;
    protein: number;
    carbs: number;
    fat: number;
    fiber: number;
    sodiumMg: number;
    // Verified micronutrients per 100g; null = insufficient verified lab data ("Unknown")
    calciumMg: number | null;
    ironMg: number | null;
    magnesiumMg: number | null;
    zincMg: number | null;
    potassiumMg: number | null;
    vitB12Mcg: number | null;
    vitCMg: number | null;
  };
}

export const INDIAN_FOOD_DB: IndianFoodDbEntry[] = [
  {
    id: "roti_wheat",
    name: "Whole-Wheat Roti / Phulka",
    hindiName: "गेहूं की रोटी / फुल्का",
    state: "cooked",
    aliases: ["roti", "chapati", "phulka", "wheat roti", "tawa roti", "रोटी", "फुल्का", "चपाती", "गेहूं रोटी"],
    category: "Flatbread",
    householdUnit: "roti",
    gramsPerUnit: 35,
    approxCostInr: 4,
    per100g: {
      kcal: 245,
      protein: 8.2,
      carbs: 48.0,
      fat: 1.8,
      fiber: 6.4,
      sodiumMg: 140,
      calciumMg: 24,
      ironMg: 2.7,
      magnesiumMg: 78,
      zincMg: 1.8,
      potassiumMg: 210,
      vitB12Mcg: 0,
      vitCMg: 0,
    },
  },
  {
    id: "paratha_plain",
    name: "Tawa Paratha (Aloo / Plain)",
    hindiName: "तवा पराठा",
    state: "cooked",
    aliases: ["paratha", "aloo paratha", "gobhi paratha", "lachha", "पराठा", "आलू पराठा"],
    category: "Flatbread",
    householdUnit: "piece",
    gramsPerUnit: 85,
    approxCostInr: 15,
    per100g: {
      kcal: 295,
      protein: 6.4,
      carbs: 41.0,
      fat: 11.5,
      fiber: 4.5,
      sodiumMg: 290,
      calciumMg: 28,
      ironMg: 1.9,
      magnesiumMg: 54,
      zincMg: 1.2,
      potassiumMg: 240,
      vitB12Mcg: null,
      vitCMg: 4,
    },
  },
  {
    id: "dal_toor_tadka",
    name: "Yellow Toor / Moong Dal",
    hindiName: "तूर / अरहर दाल तड़का",
    state: "cooked",
    aliases: ["dal", "toor dal", "dal tadka", "moong dal", "masoor dal", "lentil", "दाल", "तूर दाल", "अरहर दाल", "दाल तड़का"],
    category: "Dal & Legumes",
    householdUnit: "katori",
    gramsPerUnit: 150,
    approxCostInr: 15,
    per100g: {
      kcal: 116,
      protein: 6.8,
      carbs: 15.2,
      fat: 3.1,
      fiber: 3.6,
      sodiumMg: 210,
      calciumMg: 22,
      ironMg: 1.8,
      magnesiumMg: 36,
      zincMg: 0.9,
      potassiumMg: 260,
      vitB12Mcg: 0,
      vitCMg: 2.5,
    },
  },
  {
    id: "rice_steamed",
    name: "Steamed Rice",
    hindiName: "उबले चावल / भात",
    state: "cooked",
    aliases: ["rice", "chawal", "steamed rice", "basmati", "jeera rice", "white rice", "चावल", "भात", "जीरा राइस"],
    category: "Grain",
    householdUnit: "katori",
    gramsPerUnit: 130,
    approxCostInr: 10,
    per100g: {
      kcal: 130,
      protein: 2.7,
      carbs: 28.2,
      fat: 0.3,
      fiber: 0.4,
      sodiumMg: 4,
      calciumMg: 10,
      ironMg: 0.2,
      magnesiumMg: 12,
      zincMg: 0.5,
      potassiumMg: 35,
      vitB12Mcg: 0,
      vitCMg: 0,
    },
  },
  {
    id: "mixed_veg_sabzi",
    name: "Seasonal Mixed Veg Sabzi",
    hindiName: "मिक्स वेज सब्जी",
    state: "cooked",
    aliases: ["sabzi", "subzi", "mixed veg", "aloo gobhi", "bhindi", "bhaji", "vegetable", "सब्जी", "भाजी"],
    category: "Cooked Vegetables",
    householdUnit: "katori",
    gramsPerUnit: 120,
    approxCostInr: 18,
    per100g: {
      kcal: 98,
      protein: 2.4,
      carbs: 11.2,
      fat: 4.8,
      fiber: 3.4,
      sodiumMg: 240,
      calciumMg: 34,
      ironMg: 1.1,
      magnesiumMg: 28,
      zincMg: 0.4,
      potassiumMg: 235,
      vitB12Mcg: 0,
      vitCMg: 18,
    },
  },
  {
    id: "paneer_dish",
    name: "Paneer Tikka / Paneer Sabzi",
    hindiName: "पनीर सब्जी / पनीर टिक्का",
    state: "cooked",
    aliases: ["paneer", "paneer tikka", "palak paneer", "kadai paneer", "matar paneer", "cottage cheese", "पनीर", "मटर पनीर"],
    category: "High-Protein Dairy",
    householdUnit: "katori",
    gramsPerUnit: 140,
    approxCostInr: 45,
    per100g: {
      kcal: 215,
      protein: 12.6,
      carbs: 6.5,
      fat: 15.2,
      fiber: 1.2,
      sodiumMg: 340,
      calciumMg: 205,
      ironMg: 0.9,
      magnesiumMg: 24,
      zincMg: 1.6,
      potassiumMg: 170,
      vitB12Mcg: 0.85,
      vitCMg: 4,
    },
  },
  {
    id: "curd_raita",
    name: "Plain Dahi / Curd / Raita",
    hindiName: "ताज़ा दही / रायता",
    state: "cooked",
    aliases: ["curd", "dahi", "raita", "yogurt", "दही", "रायता", "छाछ"],
    category: "Probiotic Dairy",
    householdUnit: "katori",
    gramsPerUnit: 110,
    approxCostInr: 12,
    per100g: {
      kcal: 62,
      protein: 3.5,
      carbs: 4.7,
      fat: 3.2,
      fiber: 0,
      sodiumMg: 46,
      calciumMg: 149,
      ironMg: 0.1,
      magnesiumMg: 14,
      zincMg: 0.6,
      potassiumMg: 155,
      vitB12Mcg: 0.45,
      vitCMg: 1,
    },
  },
  {
    id: "salad_kachumber",
    name: "Kachumber / Fresh Salad",
    hindiName: "कचूमर सलाद / खीरा-टमाटर",
    state: "raw",
    aliases: ["salad", "kachumber", "cucumber", "tomato salad", "greens", "कचूमर", "सलाद", "खीरा"],
    category: "Raw Produce",
    householdUnit: "katori",
    gramsPerUnit: 90,
    approxCostInr: 10,
    per100g: {
      kcal: 24,
      protein: 1.1,
      carbs: 4.8,
      fat: 0.2,
      fiber: 1.8,
      sodiumMg: 18,
      calciumMg: 18,
      ironMg: 0.5,
      magnesiumMg: 15,
      zincMg: 0.2,
      potassiumMg: 175,
      vitB12Mcg: 0,
      vitCMg: 22,
    },
  },
  {
    id: "masala_dosa",
    name: "Masala Dosa",
    aliases: ["dosa", "masala dosa", "plain dosa", "rava dosa"],
    category: "South Indian",
    householdUnit: "piece",
    gramsPerUnit: 180,
    approxCostInr: 40,
    per100g: {
      kcal: 192,
      protein: 4.4,
      carbs: 29.8,
      fat: 6.1,
      fiber: 2.3,
      sodiumMg: 295,
      calciumMg: 20,
      ironMg: 1.0,
      magnesiumMg: 26,
      zincMg: 0.6,
      potassiumMg: 185,
      vitB12Mcg: null,
      vitCMg: 5,
    },
  },
  {
    id: "idli",
    name: "Steamed Idli",
    aliases: ["idli", "steamed idli", "rava idli"],
    category: "South Indian",
    householdUnit: "piece",
    gramsPerUnit: 60,
    approxCostInr: 10,
    per100g: {
      kcal: 146,
      protein: 4.2,
      carbs: 30.2,
      fat: 0.8,
      fiber: 1.5,
      sodiumMg: 210,
      calciumMg: 18,
      ironMg: 0.8,
      magnesiumMg: 20,
      zincMg: 0.5,
      potassiumMg: 95,
      vitB12Mcg: null,
      vitCMg: 0,
    },
  },
  {
    id: "sambar",
    name: "Drumstick Sambar",
    aliases: ["sambar", "sambhar"],
    category: "South Indian",
    householdUnit: "katori",
    gramsPerUnit: 150,
    approxCostInr: 15,
    per100g: {
      kcal: 64,
      protein: 2.9,
      carbs: 9.2,
      fat: 1.6,
      fiber: 2.6,
      sodiumMg: 245,
      calciumMg: 28,
      ironMg: 1.1,
      magnesiumMg: 22,
      zincMg: 0.4,
      potassiumMg: 210,
      vitB12Mcg: 0,
      vitCMg: 14,
    },
  },
  {
    id: "moong_chilla",
    name: "Moong Dal Chilla",
    aliases: ["chilla", "moong chilla", "besan chilla", "cheela"],
    category: "Protein Pancakes",
    householdUnit: "piece",
    gramsPerUnit: 95,
    approxCostInr: 18,
    per100g: {
      kcal: 162,
      protein: 9.4,
      carbs: 19.6,
      fat: 4.8,
      fiber: 4.2,
      sodiumMg: 220,
      calciumMg: 32,
      ironMg: 2.1,
      magnesiumMg: 48,
      zincMg: 1.1,
      potassiumMg: 310,
      vitB12Mcg: 0,
      vitCMg: 6,
    },
  },
  {
    id: "rajma_curry",
    name: "Rajma / Chole Curry (Cooked)",
    hindiName: "पका हुआ राजमा / छोले",
    state: "cooked",
    aliases: ["rajma", "chole", "chana", "kidney beans", "chickpeas", "राजमा", "छोले"],
    category: "Legumes",
    householdUnit: "katori",
    gramsPerUnit: 160,
    approxCostInr: 22,
    per100g: {
      kcal: 138,
      protein: 6.4,
      carbs: 19.2,
      fat: 3.8,
      fiber: 5.5,
      sodiumMg: 290,
      calciumMg: 36,
      ironMg: 2.2,
      magnesiumMg: 45,
      zincMg: 1.1,
      potassiumMg: 320,
      vitB12Mcg: 0,
      vitCMg: 3,
    },
  },
  {
    id: "poha",
    name: "Kanda / Veg Poha",
    aliases: ["poha", "upma", "dalia"],
    category: "Breakfast",
    householdUnit: "bowl",
    gramsPerUnit: 180,
    approxCostInr: 15,
    per100g: {
      kcal: 145,
      protein: 3.1,
      carbs: 26.5,
      fat: 3.2,
      fiber: 2.1,
      sodiumMg: 215,
      calciumMg: 16,
      ironMg: 2.6,
      magnesiumMg: 30,
      zincMg: 0.7,
      potassiumMg: 140,
      vitB12Mcg: 0,
      vitCMg: 7,
    },
  },
  {
    id: "chicken_grilled",
    name: "Tandoori / Grilled Chicken",
    aliases: ["chicken", "tandoori chicken", "grilled chicken", "chicken breast", "chicken curry"],
    category: "Lean Meat",
    householdUnit: "piece",
    gramsPerUnit: 120,
    approxCostInr: 65,
    per100g: {
      kcal: 168,
      protein: 26.0,
      carbs: 1.8,
      fat: 6.2,
      fiber: 0,
      sodiumMg: 310,
      calciumMg: 15,
      ironMg: 1.1,
      magnesiumMg: 28,
      zincMg: 1.5,
      potassiumMg: 290,
      vitB12Mcg: 0.35,
      vitCMg: 0,
    },
  },
  {
    id: "boiled_egg",
    name: "Boiled Egg / Omelette",
    aliases: ["egg", "eggs", "boiled egg", "omelette", "bhurji"],
    category: "Eggs",
    householdUnit: "piece",
    gramsPerUnit: 50,
    approxCostInr: 8,
    per100g: {
      kcal: 155,
      protein: 12.6,
      carbs: 1.1,
      fat: 10.6,
      fiber: 0,
      sodiumMg: 124,
      calciumMg: 50,
      ironMg: 1.8,
      magnesiumMg: 10,
      zincMg: 1.1,
      potassiumMg: 126,
      vitB12Mcg: 1.1,
      vitCMg: 0,
    },
  },
  {
    id: "samosa",
    name: "Fried Samosa",
    aliases: ["samosa", "kachori", "pakora", "vada"],
    category: "Fried Snack",
    householdUnit: "piece",
    gramsPerUnit: 85,
    approxCostInr: 15,
    per100g: {
      kcal: 308,
      protein: 5.2,
      carbs: 34.5,
      fat: 16.5,
      fiber: 2.8,
      sodiumMg: 480,
      calciumMg: 22,
      ironMg: 1.4,
      magnesiumMg: 24,
      zincMg: 0.5,
      potassiumMg: 210,
      vitB12Mcg: 0,
      vitCMg: 5,
    },
  },
  {
    id: "fresh_fruit",
    name: "Fresh Whole Fruit (Apple / Banana / Mango / Papaya)",
    aliases: ["apple", "banana", "mango", "papaya", "orange", "guava", "fruit", "pomegranate"],
    category: "Fresh Fruit",
    householdUnit: "piece",
    gramsPerUnit: 140,
    approxCostInr: 15,
    per100g: {
      kcal: 64,
      protein: 0.7,
      carbs: 15.6,
      fat: 0.2,
      fiber: 2.4,
      sodiumMg: 2,
      calciumMg: 12,
      ironMg: 0.3,
      magnesiumMg: 16,
      zincMg: 0.15,
      potassiumMg: 220,
      vitB12Mcg: 0,
      vitCMg: 28,
    },
  },
  {
    id: "ghee_oil_spoon",
    name: "Added Ghee / Cooking Oil",
    hindiName: "तेल / देसी घी",
    state: "raw",
    aliases: ["ghee", "butter", "oil", "tel", "sarso tel", "घी", "तेल", "सरसों का तेल", "मक्खन"],
    category: "Fats & Oils",
    householdUnit: "spoon",
    gramsPerUnit: 5,
    approxCostInr: 4,
    per100g: {
      kcal: 890,
      protein: 0,
      carbs: 0,
      fat: 99.5,
      fiber: 0,
      sodiumMg: 0,
      calciumMg: 0,
      ironMg: 0,
      magnesiumMg: 0,
      zincMg: 0,
      potassiumMg: 0,
      vitB12Mcg: 0,
      vitCMg: 0,
    },
  },
];

export const RAW_KITCHEN_INGREDIENTS: IndianFoodDbEntry[] = [
  {
    id: "raw_rajma_dry",
    name: "Dry Rajma / Red Kidney Beans (Raw)",
    hindiName: "कच्चा राजमा (सूखा)",
    state: "raw",
    aliases: ["rajma raw", "dry rajma", "rajma", "kidney beans", "राजमा", "कच्चा राजमा", "लाल राजमा"],
    category: "Raw Pulses",
    householdUnit: "g",
    gramsPerUnit: 1,
    approxCostInr: 18,
    per100g: {
      kcal: 333,
      protein: 23.6,
      carbs: 60.0,
      fat: 0.8,
      fiber: 15.2,
      sodiumMg: 12,
      calciumMg: 143,
      ironMg: 8.2,
      magnesiumMg: 140,
      zincMg: 2.8,
      potassiumMg: 1406,
      vitB12Mcg: 0,
      vitCMg: 0,
    },
  },
  {
    id: "raw_onion",
    name: "Onion (Raw)",
    hindiName: "प्याज (कच्चा)",
    state: "raw",
    aliases: ["onion", "pyaaz", "pyaz", "kanda", "प्याज", "कांदा"],
    category: "Raw Vegetables",
    householdUnit: "g",
    gramsPerUnit: 1,
    approxCostInr: 5,
    per100g: {
      kcal: 40,
      protein: 1.1,
      carbs: 9.3,
      fat: 0.1,
      fiber: 1.7,
      sodiumMg: 4,
      calciumMg: 23,
      ironMg: 0.2,
      magnesiumMg: 10,
      zincMg: 0.2,
      potassiumMg: 146,
      vitB12Mcg: 0,
      vitCMg: 7.4,
    },
  },
  {
    id: "raw_tomato",
    name: "Tomato (Raw)",
    hindiName: "टमाटर (कच्चा)",
    state: "raw",
    aliases: ["tomato", "tamatar", "टमाटर", "ताजा टमाटर"],
    category: "Raw Vegetables",
    householdUnit: "g",
    gramsPerUnit: 1,
    approxCostInr: 6,
    per100g: {
      kcal: 18,
      protein: 0.9,
      carbs: 3.9,
      fat: 0.2,
      fiber: 1.2,
      sodiumMg: 5,
      calciumMg: 10,
      ironMg: 0.3,
      magnesiumMg: 11,
      zincMg: 0.2,
      potassiumMg: 237,
      vitB12Mcg: 0,
      vitCMg: 14,
    },
  },
  {
    id: "raw_cooking_oil",
    name: "Cooking Oil (Mustard / Sunflower / Groundnut)",
    hindiName: "खाना पकाने का तेल (सरसों / मूंगफली)",
    state: "raw",
    aliases: ["oil", "cooking oil", "mustard oil", "tel", "sarso tel", "तेल", "सरसों तेल", "रिफाइंड"],
    category: "Fats & Oils",
    householdUnit: "spoon",
    gramsPerUnit: 5,
    approxCostInr: 4,
    per100g: {
      kcal: 884,
      protein: 0,
      carbs: 0,
      fat: 100,
      fiber: 0,
      sodiumMg: 0,
      calciumMg: 0,
      ironMg: 0,
      magnesiumMg: 0,
      zincMg: 0,
      potassiumMg: 0,
      vitB12Mcg: 0,
      vitCMg: 0,
    },
  },
  {
    id: "raw_spices_ginger_garlic",
    name: "Ginger-Garlic Paste & Whole Spices",
    hindiName: "अदरक-लहसुन व गरम मसाला",
    state: "raw",
    aliases: ["spices", "masala", "ginger garlic", "adrak", "lehsun", "haldi", "jeera", "मसाला", "अदरक", "लहसुन", "हल्दी"],
    category: "Spices & Aromatics",
    householdUnit: "spoon",
    gramsPerUnit: 10,
    approxCostInr: 5,
    per100g: {
      kcal: 85,
      protein: 3.2,
      carbs: 16.0,
      fat: 1.2,
      fiber: 3.5,
      sodiumMg: 45,
      calciumMg: 45,
      ironMg: 3.2,
      magnesiumMg: 38,
      zincMg: 0.7,
      potassiumMg: 320,
      vitB12Mcg: 0,
      vitCMg: 8,
    },
  },
  {
    id: "raw_toor_moong_dal",
    name: "Dry Toor / Moong Dal (Raw)",
    hindiName: "कच्ची तूर / मूंग दाल",
    state: "raw",
    aliases: ["raw dal", "dry dal", "toor", "moong", "masoor", "arhar", "कच्ची दाल", "मूंग दाल", "तूर"],
    category: "Raw Pulses",
    householdUnit: "g",
    gramsPerUnit: 1,
    approxCostInr: 15,
    per100g: {
      kcal: 343,
      protein: 22.3,
      carbs: 60.0,
      fat: 1.5,
      fiber: 10.8,
      sodiumMg: 18,
      calciumMg: 73,
      ironMg: 5.8,
      magnesiumMg: 133,
      zincMg: 2.5,
      potassiumMg: 1200,
      vitB12Mcg: 0,
      vitCMg: 0,
    },
  },
  {
    id: "raw_chole_chickpeas",
    name: "Dry Kabuli Chana / Chole (Raw)",
    hindiName: "कच्चा छोले / काबुली चना",
    state: "raw",
    aliases: ["chole", "chana", "chickpeas", "kabuli chana", "kala chana", "छोले", "चना"],
    category: "Raw Pulses",
    householdUnit: "g",
    gramsPerUnit: 1,
    approxCostInr: 16,
    per100g: {
      kcal: 364,
      protein: 19.3,
      carbs: 61.0,
      fat: 6.0,
      fiber: 17.4,
      sodiumMg: 24,
      calciumMg: 105,
      ironMg: 6.2,
      magnesiumMg: 115,
      zincMg: 3.4,
      potassiumMg: 875,
      vitB12Mcg: 0,
      vitCMg: 4,
    },
  },
  {
    id: "raw_wheat_atta",
    name: "Whole Wheat Atta (Raw Flour)",
    hindiName: "गेहूं का आटा",
    state: "raw",
    aliases: ["atta", "aata", "wheat flour", "gehu", "chapati flour", "आटा", "गेहूं का आटा"],
    category: "Raw Flours",
    householdUnit: "katori",
    gramsPerUnit: 100,
    approxCostInr: 5,
    per100g: {
      kcal: 340,
      protein: 12.1,
      carbs: 69.4,
      fat: 1.7,
      fiber: 11.2,
      sodiumMg: 3,
      calciumMg: 48,
      ironMg: 4.9,
      magnesiumMg: 125,
      zincMg: 2.8,
      potassiumMg: 315,
      vitB12Mcg: 0,
      vitCMg: 0,
    },
  },
  {
    id: "raw_rice_dry",
    name: "Raw Basmati / White Rice (Dry)",
    hindiName: "कच्चा बासमती चावल",
    state: "raw",
    aliases: ["raw rice", "kacha chawal", "basmati", "dry rice", "कच्चा चावल", "बासमती"],
    category: "Raw Grains",
    householdUnit: "katori",
    gramsPerUnit: 120,
    approxCostInr: 10,
    per100g: {
      kcal: 356,
      protein: 7.5,
      carbs: 78.2,
      fat: 0.6,
      fiber: 1.0,
      sodiumMg: 5,
      calciumMg: 10,
      ironMg: 0.8,
      magnesiumMg: 35,
      zincMg: 1.2,
      potassiumMg: 115,
      vitB12Mcg: 0,
      vitCMg: 0,
    },
  },
  {
    id: "raw_paneer_fresh",
    name: "Fresh Paneer Blocks (Uncooked)",
    hindiName: "कच्चा ताज़ा पनीर",
    state: "raw",
    aliases: ["raw paneer", "fresh paneer", "cottage cheese", "ताजा पनीर", "पनीर"],
    category: "Raw Dairy & Protein",
    householdUnit: "g",
    gramsPerUnit: 1,
    approxCostInr: 45,
    per100g: {
      kcal: 265,
      protein: 18.3,
      carbs: 3.4,
      fat: 20.8,
      fiber: 0,
      sodiumMg: 25,
      calciumMg: 480,
      ironMg: 0.2,
      magnesiumMg: 18,
      zincMg: 2.2,
      potassiumMg: 104,
      vitB12Mcg: 1.1,
      vitCMg: 0,
    },
  },
  {
    id: "raw_soya_chunks",
    name: "Dry Soya Chunks / Badi",
    hindiName: "सूखी सोया बड़ी / चंक्स",
    state: "raw",
    aliases: ["soya", "soya chunks", "soyabean", "soya badi", "nutrela", "सोया बड़ी", "सोयाबीन"],
    category: "Raw High-Protein",
    householdUnit: "g",
    gramsPerUnit: 1,
    approxCostInr: 12,
    per100g: {
      kcal: 345,
      protein: 52.0,
      carbs: 33.0,
      fat: 0.5,
      fiber: 13.0,
      sodiumMg: 15,
      calciumMg: 350,
      ironMg: 20.0,
      magnesiumMg: 220,
      zincMg: 4.5,
      potassiumMg: 1790,
      vitB12Mcg: 0,
      vitCMg: 0,
    },
  },
  {
    id: "raw_potato",
    name: "Potato / Aloo (Raw)",
    hindiName: "कच्चा आलू",
    state: "raw",
    aliases: ["potato", "aloo", "alu", "batata", "आलू"],
    category: "Raw Vegetables",
    householdUnit: "piece",
    gramsPerUnit: 120,
    approxCostInr: 4,
    per100g: {
      kcal: 77,
      protein: 2.0,
      carbs: 17.5,
      fat: 0.1,
      fiber: 2.2,
      sodiumMg: 6,
      calciumMg: 12,
      ironMg: 0.8,
      magnesiumMg: 23,
      zincMg: 0.3,
      potassiumMg: 421,
      vitB12Mcg: 0,
      vitCMg: 19.7,
    },
  },
  {
    id: "raw_palak",
    name: "Spinach / Palak (Raw Leaves)",
    hindiName: "हरा पालक",
    state: "raw",
    aliases: ["palak", "spinach", "saag", "पालक", "साग"],
    category: "Raw Vegetables",
    householdUnit: "g",
    gramsPerUnit: 1,
    approxCostInr: 8,
    per100g: {
      kcal: 23,
      protein: 2.9,
      carbs: 3.6,
      fat: 0.4,
      fiber: 2.2,
      sodiumMg: 79,
      calciumMg: 99,
      ironMg: 2.7,
      magnesiumMg: 79,
      zincMg: 0.5,
      potassiumMg: 558,
      vitB12Mcg: 0,
      vitCMg: 28,
    },
  },
  {
    id: "raw_besan",
    name: "Besan / Chickpea Flour (Raw)",
    hindiName: "बेसन",
    state: "raw",
    aliases: ["besan", "gram flour", "chickpea flour", "बेसन", "चने का आटा"],
    category: "Raw Flours",
    householdUnit: "katori",
    gramsPerUnit: 95,
    approxCostInr: 12,
    per100g: {
      kcal: 387,
      protein: 22.4,
      carbs: 57.8,
      fat: 6.7,
      fiber: 10.8,
      sodiumMg: 64,
      calciumMg: 45,
      ironMg: 4.9,
      magnesiumMg: 166,
      zincMg: 2.8,
      potassiumMg: 846,
      vitB12Mcg: 0,
      vitCMg: 0,
    },
  },
  {
    id: "raw_peanuts",
    name: "Peanuts / Mungfali",
    hindiName: "मूंगफली",
    state: "raw",
    aliases: ["peanut", "peanuts", "mungfali", "moongfali", "singdana", "मूंगफली"],
    category: "Nuts & Seeds",
    householdUnit: "spoon",
    gramsPerUnit: 15,
    approxCostInr: 8,
    per100g: {
      kcal: 567,
      protein: 25.8,
      carbs: 16.1,
      fat: 49.2,
      fiber: 8.5,
      sodiumMg: 18,
      calciumMg: 92,
      ironMg: 4.6,
      magnesiumMg: 168,
      zincMg: 3.3,
      potassiumMg: 705,
      vitB12Mcg: 0,
      vitCMg: 0,
    },
  },
];

export const ALL_KITCHEN_INGREDIENTS: IndianFoodDbEntry[] = [
  ...RAW_KITCHEN_INGREDIENTS,
  ...INDIAN_FOOD_DB,
];

export function findKitchenIngredientById(id: string | null | undefined): IndianFoodDbEntry | null {
  if (!id) return null;
  return ALL_KITCHEN_INGREDIENTS.find((e) => e.id === id) ?? null;
}

export function searchKitchenIngredients(query: string): IndianFoodDbEntry[] {
  const q = query.toLowerCase().trim();
  if (!q) return ALL_KITCHEN_INGREDIENTS;
  return ALL_KITCHEN_INGREDIENTS.filter((entry) => {
    if (entry.name.toLowerCase().includes(q)) return true;
    if (entry.hindiName && entry.hindiName.toLowerCase().includes(q)) return true;
    if (entry.category.toLowerCase().includes(q)) return true;
    return entry.aliases.some((a) => a.toLowerCase().includes(q));
  });
}

export function matchIndianFoodDbItem(name: string): IndianFoodDbEntry | null {
  const lower = name.toLowerCase().trim();
  if (!lower) return null;
  let best: IndianFoodDbEntry | null = null;
  let bestScore = 0;

  for (const entry of ALL_KITCHEN_INGREDIENTS) {
    for (const alias of entry.aliases) {
      if (lower === alias) return entry;
      if (lower.includes(alias) && alias.length > bestScore) {
        best = entry;
        bestScore = alias.length;
      }
    }
  }
  return best;
}

export interface EditablePlateItem {
  id: string;
  name: string;
  category: string;
  quantity: number;
  householdUnit: string;
  gramsPerUnit: number;
  dbFoodId: string | null;
  confidence: number;
  confidenceLabel: "high" | "medium" | "low";
  visualCues: string;
  // Fallback per100g if user kept a custom/unlisted dish item
  fallbackPer100g?: {
    kcal: number;
    protein: number;
    carbs: number;
    fat: number;
    fiber: number;
    sodiumMg: number;
  };
}

/**
 * Extracts editable plate items from any FoodAnalysisResult, linking matched dishes
 * to the curated Indian Food DB for deterministic recalculation.
 */
export function extractEditableItems(
  analysis: FoodAnalysisResult
): EditablePlateItem[] {
  const baseTotalGrams = Math.max(
    40,
    analysis.estimatedServingSize.gramsEstimate || 300
  );
  const count = Math.max(1, analysis.identifiedFoods.length);
  const fallbackShareGrams = Math.round(baseTotalGrams / count);

  const fallbackPer100g = {
    kcal: (analysis.macros.calories.value / baseTotalGrams) * 100,
    protein: (analysis.macros.proteinGrams.value / baseTotalGrams) * 100,
    carbs: (analysis.macros.carbohydratesGrams.value / baseTotalGrams) * 100,
    fat: (analysis.macros.fatGrams.value / baseTotalGrams) * 100,
    fiber: (analysis.macros.fiberGrams.value / baseTotalGrams) * 100,
    sodiumMg: ((analysis.macros.sodiumMg?.value ?? 320) / baseTotalGrams) * 100,
  };

  return analysis.identifiedFoods.map((item, idx) => {
    const dbMatch =
      (item.dbFoodId
        ? findKitchenIngredientById(item.dbFoodId)
        : null) ?? matchIndianFoodDbItem(item.name);

    const gramsPerUnit =
      item.gramsPerUnit ?? dbMatch?.gramsPerUnit ?? Math.max(30, fallbackShareGrams);
    const quantity =
      item.quantity ??
      (item.totalGrams
        ? Math.max(0.5, Math.round((item.totalGrams / gramsPerUnit) * 2) / 2)
        : 1);
    const householdUnit =
      item.householdUnit || dbMatch?.householdUnit || "serving";

    return {
      id: `${idx}-${item.name.slice(0, 18)}`,
      name: item.name,
      category: item.category || dbMatch?.category || "Meal Item",
      quantity,
      householdUnit,
      gramsPerUnit,
      dbFoodId: dbMatch?.id ?? null,
      confidence: item.confidence,
      confidenceLabel: item.confidenceLabel,
      visualCues: item.visualCues,
      fallbackPer100g,
    };
  });
}

const DAILY_VALUES = {
  calciumMg: 1000,
  ironMg: 18,
  magnesiumMg: 400,
  zincMg: 11,
  potassiumMg: 3500,
  vitB12Mcg: 2.4,
  vitCMg: 90,
};

/**
 * Deterministically recalculates total calories, macros, micronutrients (with honest Unknowns),
 * serving weight, and health score in code without re-calling the AI model.
 */
export function recalculateAnalysisFromItems(opts: {
  baseAnalysis: FoodAnalysisResult;
  items: EditablePlateItem[];
  oilLevel: OilGheeLevel;
}): FoodAnalysisResult {
  const { baseAnalysis, items, oilLevel } = opts;

  let totalGrams = 0;
  let totalKcal = 0;
  let totalProtein = 0;
  let totalCarbs = 0;
  let totalFat = 0;
  let totalFiber = 0;
  let totalSodium = 0;

  let matchedDbCount = 0;

  let caSum = 0;
  let caKnown = false;
  let feSum = 0;
  let feKnown = false;
  let mgSum = 0;
  let mgKnown = false;
  let znSum = 0;
  let znKnown = false;
  let kSum = 0;
  let kKnown = false;
  let b12Sum = 0;
  let b12Known = false;
  let cSum = 0;
  let cKnown = false;

  for (const item of items) {
    const grams = Math.max(0, item.quantity * item.gramsPerUnit);
    if (grams <= 0) continue;
    totalGrams += grams;
    const f = grams / 100;

    const db = item.dbFoodId
      ? findKitchenIngredientById(item.dbFoodId)
      : matchIndianFoodDbItem(item.name);

    if (db) {
      matchedDbCount++;
      totalKcal += db.per100g.kcal * f;
      totalProtein += db.per100g.protein * f;
      totalCarbs += db.per100g.carbs * f;
      totalFat += db.per100g.fat * f;
      totalFiber += db.per100g.fiber * f;
      totalSodium += db.per100g.sodiumMg * f;

      if (db.per100g.calciumMg !== null) {
        caSum += db.per100g.calciumMg * f;
        caKnown = true;
      }
      if (db.per100g.ironMg !== null) {
        feSum += db.per100g.ironMg * f;
        feKnown = true;
      }
      if (db.per100g.magnesiumMg !== null) {
        mgSum += db.per100g.magnesiumMg * f;
        mgKnown = true;
      }
      if (db.per100g.zincMg !== null) {
        znSum += db.per100g.zincMg * f;
        znKnown = true;
      }
      if (db.per100g.potassiumMg !== null) {
        kSum += db.per100g.potassiumMg * f;
        kKnown = true;
      }
      if (db.per100g.vitB12Mcg !== null) {
        b12Sum += db.per100g.vitB12Mcg * f;
        b12Known = true;
      }
      if (db.per100g.vitCMg !== null) {
        cSum += db.per100g.vitCMg * f;
        cKnown = true;
      }
    } else if (item.fallbackPer100g) {
      totalKcal += item.fallbackPer100g.kcal * f;
      totalProtein += item.fallbackPer100g.protein * f;
      totalCarbs += item.fallbackPer100g.carbs * f;
      totalFat += item.fallbackPer100g.fat * f;
      totalFiber += item.fallbackPer100g.fiber * f;
      totalSodium += item.fallbackPer100g.sodiumMg * f;
    }
  }

  // Apply explicit hidden oil / ghee adjustment cleanly
  const oilOption = OIL_GHEE_OPTIONS.find((o) => o.id === oilLevel);
  const oilGrams = oilOption?.extraGrams ?? 0;
  const oilKcal = oilOption?.extraKcal ?? 0;

  totalGrams += oilGrams;
  totalKcal += oilKcal;
  totalFat += oilGrams;

  const r0 = (n: number) => Math.max(0, Math.round(n));
  const r1 = (n: number) => Math.max(0, Math.round(n * 10) / 10);

  const calVal = r0(totalKcal);
  const pVal = r1(totalProtein);
  const cVal = r1(totalCarbs);
  const fVal = r1(totalFat);
  const fibVal = r1(totalFiber);
  const naVal = r0(totalSodium);
  const gramsRounded = Math.max(1, r0(totalGrams));

  const basis: "verified_reference" | "estimated" =
    matchedDbCount > 0 && matchedDbCount === items.length
      ? "verified_reference"
      : "estimated";

  const makeRange = (val: number, spread = 0.1, roundInt = false) => {
    const min = val * (1 - spread);
    const max = val * (1 + spread);
    return {
      value: roundInt ? r0(val) : r1(val),
      min: roundInt ? r0(min) : r1(min),
      max: roundInt ? r0(max) : r1(max),
    };
  };

  // Verified micronutrients from DB; unverified ones clearly mark null ("Unknown")
  const vitaminsAndMinerals: FoodAnalysisResult["vitaminsAndMinerals"] = [
    {
      name: "Vitamin B12",
      amount: b12Known ? r1(b12Sum) : 0,
      unit: "mcg",
      percentDailyValueEstimate: b12Known
        ? Math.min(300, r0((b12Sum / DAILY_VALUES.vitB12Mcg) * 100))
        : null,
      roleSummary: b12Known
        ? "Supports nerve signaling & red blood cells."
        : "Unknown — depends on dairy/animal fortification.",
      basis: b12Known ? "verified_reference" : "estimated",
    },
    {
      name: "Calcium",
      amount: caKnown ? r0(caSum) : 0,
      unit: "mg",
      percentDailyValueEstimate: caKnown
        ? Math.min(300, r0((caSum / DAILY_VALUES.calciumMg) * 100))
        : null,
      roleSummary: caKnown
        ? "Supports bone matrix & muscle contraction."
        : "Unknown — insufficient DB data for unlisted dish.",
      basis: caKnown ? "verified_reference" : "estimated",
    },
    {
      name: "Iron",
      amount: feKnown ? r1(feSum) : 0,
      unit: "mg",
      percentDailyValueEstimate: feKnown
        ? Math.min(300, r0((feSum / DAILY_VALUES.ironMg) * 100))
        : null,
      roleSummary: feKnown
        ? "Oxygen transport & cellular energy pathways."
        : "Unknown — insufficient verified DB coverage.",
      basis: feKnown ? "verified_reference" : "estimated",
    },
    {
      name: "Magnesium",
      amount: mgKnown ? r0(mgSum) : 0,
      unit: "mg",
      percentDailyValueEstimate: mgKnown
        ? Math.min(300, r0((mgSum / DAILY_VALUES.magnesiumMg) * 100))
        : null,
      roleSummary: mgKnown
        ? "Aids muscle relaxation & energy enzymes."
        : "Unknown — depends on grain/seed ingredients.",
      basis: mgKnown ? "verified_reference" : "estimated",
    },
    {
      name: "Zinc",
      amount: znKnown ? r1(znSum) : 0,
      unit: "mg",
      percentDailyValueEstimate: znKnown
        ? Math.min(300, r0((znSum / DAILY_VALUES.zincMg) * 100))
        : null,
      roleSummary: znKnown
        ? "Supports immune defense & protein repair."
        : "Unknown — insufficient verified DB coverage.",
      basis: znKnown ? "verified_reference" : "estimated",
    },
    {
      name: "Potassium",
      amount: kKnown ? r0(kSum) : 0,
      unit: "mg",
      percentDailyValueEstimate: kKnown
        ? Math.min(300, r0((kSum / DAILY_VALUES.potassiumMg) * 100))
        : null,
      roleSummary: kKnown
        ? "Fluid balance & normal cardiac rhythm."
        : "Unknown — depends on cooking method.",
      basis: kKnown ? "verified_reference" : "estimated",
    },
  ];

  // If fresh fruit / vit C rich food, swap Potassium/VitB12 slot cleanly to show Vit C accurately
  if (cKnown && cSum >= 8) {
    vitaminsAndMinerals[0] = {
      name: "Vitamin C",
      amount: r1(cSum),
      unit: "mg",
      percentDailyValueEstimate: Math.min(
        300,
        r0((cSum / DAILY_VALUES.vitCMg) * 100)
      ),
      roleSummary: "Supports collagen synthesis & iron absorption.",
      basis: "verified_reference",
    };
  }

  const nextDraft: FoodAnalysisResult = {
    ...baseAnalysis,
    nutritionDbVersion: INDIAN_FOOD_DB_VERSION,
    oilGheeLevel: oilLevel,
    primaryFood:
      items.length === 1
        ? `${items[0].name}`
        : items
            .slice(0, 3)
            .map((i) => `${i.quantity} ${i.householdUnit} ${i.name.split(" ")[0]}`)
            .join(" + ") + (items.length > 3 ? ` (+${items.length - 3} more)` : ""),
    identifiedFoods: items.map((item) => ({
      name: item.name,
      confidence: item.confidence,
      confidenceLabel: item.confidenceLabel,
      category: item.category,
      visualCues: `${item.quantity} ${item.householdUnit} (~${r0(item.quantity * item.gramsPerUnit)} g)`,
      quantity: item.quantity,
      householdUnit: item.householdUnit,
      gramsPerUnit: item.gramsPerUnit,
      totalGrams: r0(item.quantity * item.gramsPerUnit),
      dbFoodId: item.dbFoodId,
    })),
    estimatedServingSize: {
      description: `${items.length} item${items.length === 1 ? "" : "s"}${oilGrams > 0 ? ` + ${oilLevel} oil/ghee` : ""}`,
      gramsEstimate: gramsRounded,
      minGrams: Math.max(1, r0(gramsRounded * 0.9)),
      maxGrams: Math.max(2, r0(gramsRounded * 1.1)),
      isRoughEstimate: basis === "estimated",
    },
    macros: {
      calories: { ...makeRange(calVal, 0.1, true), unit: "kcal", basis },
      proteinGrams: { ...makeRange(pVal, 0.08), unit: "g", basis },
      carbohydratesGrams: { ...makeRange(cVal, 0.09), unit: "g", basis },
      fatGrams: { ...makeRange(fVal, 0.12), unit: "g", basis },
      fiberGrams: { ...makeRange(fibVal, 0.12), unit: "g", basis },
      sodiumMg: { ...makeRange(naVal, 0.15, true), unit: "mg", basis },
    },
    vitaminsAndMinerals:
      matchedDbCount > 0 ? vitaminsAndMinerals : baseAnalysis.vitaminsAndMinerals,
  };

  nextDraft.healthAssessment = resolveHealthAssessment(nextDraft);
  return nextDraft;
}
