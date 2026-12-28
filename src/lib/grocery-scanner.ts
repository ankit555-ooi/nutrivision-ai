"use client";

import type { FoodAnalysisResult, NutrientEstimate } from "@/types/nutrition";
import { resolveHealthAssessment } from "@/lib/nutrition-helpers";

export type GroceryRecordCategory =
  | "verified_product"
  | "user_entered"
  | "illustrative_template";

export interface GroceryProduct {
  id: string;
  barcode?: string;
  name: string;
  brand?: string;
  recordCategory?: GroceryRecordCategory;
  servingGrams: number;
  packGrams?: number | null;
  packPriceInr?: number | null;
  caloriesPerServing: number;
  proteinPerServing: number;
  carbsPerServing: number;
  fatPerServing: number;
  fiberPerServing: number;
  sugarPerServing: number;
  sodiumMgPerServing: number;
  ingredients?: string;
  allergenSummary?: string | null;
  dateLabelKind?: "best_before" | "use_by" | "not_visible";
  dateLabelText?: string | null;
  sourceProvenance: string;
  lastVerifiedDate?: string | null;
  confidenceScore?: number | null;
  verifiedByUser: boolean;
  isHypotheticalExample?: boolean;
  createdAt: string;
}

/**
 * Intentionally empty until brand labels undergo signed FSSAI catalog verification.
 * Illustrative templates NEVER populate verified or barcode lookup results.
 */
export const VERIFIED_GROCERY_PRODUCTS: GroceryProduct[] = [];

const STORAGE_KEY = "nutrivision_saved_grocery_v1";

/**
 * Exact illustrative comparison example (not a real brand claim).
 * Snack A vs Snack B per 30 g serving.
 */
export const HYPOTHETICAL_SNACK_A: GroceryProduct = {
  id: "hypothetical-snack-a",
  barcode: "EXAMPLE-A-30G",
  name: "Snack A (Hypothetical Fried Savoury Snack)",
  brand: "Illustrative Example",
  servingGrams: 30,
  packGrams: 90,
  packPriceInr: 20,
  caloriesPerServing: 160,
  proteinPerServing: 2,
  carbsPerServing: 18,
  fatPerServing: 9,
  fiberPerServing: 1,
  sugarPerServing: 1.5,
  sodiumMgPerServing: 180,
  ingredients: "Refined grain flour, edible vegetable oil, seasoning mix, iodised salt (illustrative)",
  dateLabelKind: "best_before",
  dateLabelText: "Sample label",
  sourceProvenance:
    "Hypothetical comparison example (illustrative values — actual nutrition depends on your packet label)",
  verifiedByUser: false,
  isHypotheticalExample: true,
  createdAt: "2026-01-01T00:00:00.000Z",
};

export const HYPOTHETICAL_SNACK_B: GroceryProduct = {
  id: "hypothetical-snack-b",
  barcode: "EXAMPLE-B-30G",
  name: "Snack B (Hypothetical Roasted Chana / Seed Blend)",
  brand: "Illustrative Example",
  servingGrams: 30,
  packGrams: 90,
  packPriceInr: 30,
  caloriesPerServing: 120,
  proteinPerServing: 6,
  carbsPerServing: 16,
  fatPerServing: 3,
  fiberPerServing: 5,
  sugarPerServing: 1,
  sodiumMgPerServing: 90,
  ingredients: "Roasted Bengal gram (chana), spices, rock salt (illustrative)",
  dateLabelKind: "best_before",
  dateLabelText: "Sample label",
  sourceProvenance:
    "Hypothetical comparison example (illustrative values — actual nutrition depends on your packet label)",
  verifiedByUser: false,
  isHypotheticalExample: true,
  createdAt: "2026-01-01T00:00:00.000Z",
};

/**
 * Illustrative demo templates for testing shop workflows.
 * Barcodes are intentionally omitted so demo records NEVER masquerade as real EAN/UPC matches.
 */
export const INDIAN_PANTRY_REFERENCE_PRODUCTS: GroceryProduct[] = [
  {
    id: "tpl-roasted-chana-pack",
    name: "Roasted Chana Salted (Illustrative Template)",
    brand: "Illustrative Sample Only",
    recordCategory: "illustrative_template",
    servingGrams: 30,
    packGrams: 150,
    packPriceInr: 45,
    caloriesPerServing: 115,
    proteinPerServing: 6.2,
    carbsPerServing: 17.4,
    fatPerServing: 2.3,
    fiberPerServing: 4.8,
    sugarPerServing: 1.2,
    sodiumMgPerServing: 115,
    ingredients: "Bengal gram (chana), common edible salt, turmeric",
    allergenSummary: "Packed in facility handling peanuts/tree nuts (check pack)",
    dateLabelKind: "best_before",
    dateLabelText: null,
    sourceProvenance:
      "Illustrative category template (NOT a barcode match) — replace with physical packet values",
    lastVerifiedDate: null,
    confidenceScore: null,
    verifiedByUser: false,
    createdAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "tpl-masala-makhana",
    name: "Roasted Foxnuts / Makhana (Illustrative Template)",
    brand: "Illustrative Sample Only",
    recordCategory: "illustrative_template",
    servingGrams: 25,
    packGrams: 75,
    packPriceInr: 90,
    caloriesPerServing: 96,
    proteinPerServing: 2.4,
    carbsPerServing: 16.2,
    fatPerServing: 2.4,
    fiberPerServing: 2.2,
    sugarPerServing: 0.4,
    sodiumMgPerServing: 145,
    ingredients: "Popped lotus seeds (makhana), cold-pressed oil, spice blend, salt",
    allergenSummary: "Check flavoring spice/milk solids declaration on pack",
    dateLabelKind: "best_before",
    dateLabelText: null,
    sourceProvenance:
      "Illustrative category template (NOT a barcode match) — replace with physical packet values",
    lastVerifiedDate: null,
    confidenceScore: null,
    verifiedByUser: false,
    createdAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "tpl-toned-curd-cup",
    name: "Plain Toned Dahi / Curd Cup (Illustrative Template)",
    brand: "Illustrative Sample Only",
    recordCategory: "illustrative_template",
    servingGrams: 100,
    packGrams: 200,
    packPriceInr: 25,
    caloriesPerServing: 61,
    proteinPerServing: 3.4,
    carbsPerServing: 4.9,
    fatPerServing: 3.1,
    fiberPerServing: 0,
    sugarPerServing: 4.6,
    sodiumMgPerServing: 48,
    ingredients: "Pasteurized toned milk, active lactic cultures",
    allergenSummary: "Contains Milk / Dairy (Lactose)",
    dateLabelKind: "use_by",
    dateLabelText: null,
    sourceProvenance:
      "Illustrative dairy template (NOT a barcode match) — verify Use By date on physical cup lid",
    lastVerifiedDate: null,
    confidenceScore: null,
    verifiedByUser: false,
    createdAt: "2026-01-01T00:00:00.000Z",
  },
];

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function computePricePerServingInr(product: GroceryProduct): {
  pricePerServingInr: number | null;
  servingsPerPack: number | null;
  pricePer100gInr: number | null;
} {
  const price = product.packPriceInr;
  const packG = product.packGrams;
  const servG = product.servingGrams;
  if (!price || price <= 0 || !packG || packG <= 0 || servG <= 0) {
    return {
      pricePerServingInr: null,
      servingsPerPack: null,
      pricePer100gInr: null,
    };
  }
  const servingsPerPack = round1(packG / servG);
  const pricePerServingInr = round2(price * (servG / packG));
  const pricePer100gInr = round2(price * (100 / packG));
  return {
    pricePerServingInr,
    servingsPerPack,
    pricePer100gInr,
  };
}

export function scaleProductMetrics(
  product: GroceryProduct,
  targetGrams: number
): {
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG: number;
  sugarG: number;
  sodiumMg: number;
  costInr: number | null;
} {
  const safeServing = Math.max(1, product.servingGrams || 30);
  const factor = Math.max(0.05, targetGrams / safeServing);
  const { pricePerServingInr } = computePricePerServingInr(product);

  return {
    calories: Math.round(product.caloriesPerServing * factor),
    proteinG: round1(product.proteinPerServing * factor),
    carbsG: round1(product.carbsPerServing * factor),
    fatG: round1(product.fatPerServing * factor),
    fiberG: round1(product.fiberPerServing * factor),
    sugarG: round1(product.sugarPerServing * factor),
    sodiumMg: Math.round(product.sodiumMgPerServing * factor),
    costInr: pricePerServingInr != null ? round2(pricePerServingInr * factor) : null,
  };
}

export function getSavedGroceryProducts(): GroceryProduct[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as GroceryProduct[]) : [];
  } catch {
    return [];
  }
}

export function saveGroceryProduct(product: GroceryProduct): GroceryProduct[] {
  const existing = getSavedGroceryProducts();
  const normalizedBarcode = product.barcode?.trim().toLowerCase();
  const filtered = existing.filter((item) => {
    if (item.id === product.id) return false;
    if (
      normalizedBarcode &&
      item.barcode?.trim().toLowerCase() === normalizedBarcode &&
      item.name.trim().toLowerCase() === product.name.trim().toLowerCase()
    ) {
      return false;
    }
    return true;
  });

  const record: GroceryProduct = {
    ...product,
    id: product.id || `grocery-${Date.now()}`,
    createdAt: product.createdAt || new Date().toISOString(),
  };

  const next = [record, ...filtered].slice(0, 80);
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore quota exceeded errors cleanly
    }
  }
  return next;
}

export function deleteGroceryProduct(id: string): GroceryProduct[] {
  const existing = getSavedGroceryProducts();
  const next = existing.filter((item) => item.id !== id);
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore quota errors
    }
  }
  return next;
}

export function lookupSavedGroceryByBarcodeOrQuery(
  query: string,
  savedOverride?: GroceryProduct[]
): {
  verifiedMatches: GroceryProduct[];
  savedMatches: GroceryProduct[];
  templateMatches: GroceryProduct[];
  isUnrecognizedBarcode: boolean;
} {
  const q = query.trim().toLowerCase();
  const saved = savedOverride ?? getSavedGroceryProducts();
  if (!q) {
    return {
      verifiedMatches: VERIFIED_GROCERY_PRODUCTS,
      savedMatches: saved,
      templateMatches: [],
      isUnrecognizedBarcode: false,
    };
  }

  const matches = (item: GroceryProduct) =>
    item.barcode?.toLowerCase() === q ||
    item.barcode?.toLowerCase().includes(q) ||
    item.name.toLowerCase().includes(q) ||
    (item.brand?.toLowerCase().includes(q) ?? false);

  const verifiedMatches = VERIFIED_GROCERY_PRODUCTS.filter(matches);
  const savedMatches = saved.filter(matches);
  const looksLikeBarcode = /^\d{6,14}$/.test(q);
  const isUnrecognizedBarcode =
    looksLikeBarcode && verifiedMatches.length === 0 && savedMatches.length === 0;

  return {
    verifiedMatches,
    savedMatches,
    templateMatches: looksLikeBarcode
      ? []
      : INDIAN_PANTRY_REFERENCE_PRODUCTS.filter(matches),
    isUnrecognizedBarcode,
  };
}

function makePacketNutrientEstimate(
  value: number,
  unit: string,
  verified: boolean
): NutrientEstimate {
  const clean = Math.max(0, round1(value));
  return {
    value: clean,
    min: clean,
    max: clean,
    unit,
    basis: verified ? "verified_reference" : "estimated",
  };
}

/**
 * Converts a user-confirmed packaged grocery item into a full FoodAnalysisResult
 * so it can be logged cleanly into Today's nutrition diary without fabricating
 * unprinted micronutrients.
 */
export function buildFoodAnalysisFromGroceryProduct(
  product: GroceryProduct,
  servings = 1
): FoodAnalysisResult {
  const safeServings = Math.max(0.25, servings);
  const totalGrams = Math.round(product.servingGrams * safeServings);
  const cal = Math.round(product.caloriesPerServing * safeServings);
  const protein = round1(product.proteinPerServing * safeServings);
  const carbs = round1(product.carbsPerServing * safeServings);
  const fat = round1(product.fatPerServing * safeServings);
  const fiber = round1(product.fiberPerServing * safeServings);
  const sugar = round1(product.sugarPerServing * safeServings);
  const sodium = Math.round(product.sodiumMgPerServing * safeServings);

  const per100Factor = 100 / Math.max(1, product.servingGrams);
  const verified = Boolean(product.verifiedByUser);

  const base: FoodAnalysisResult = {
    identifiedFoods: [
      {
        name: product.brand ? `${product.brand} — ${product.name}` : product.name,
        confidence: verified ? 98 : 85,
        confidenceLabel: "high",
        category: "Packaged Grocery",
        visualCues: product.barcode
          ? `Confirmed grocery label (Barcode: ${product.barcode})`
          : "User-confirmed packaged nutrition label",
        quantity: safeServings,
        householdUnit: `serving (${product.servingGrams} g)`,
        gramsPerUnit: product.servingGrams,
        totalGrams,
      },
    ],
    nutritionDbVersion: product.sourceProvenance,
    packetLabelData: {
      isPackagedProduct: true,
      brandOrProductName: product.brand
        ? `${product.brand} ${product.name}`
        : product.name,
      servingSizeText: `${product.servingGrams} g`,
      servingSizeValue: product.servingGrams,
      servingSizeUnit: "g",
      perServing: {
        calories: product.caloriesPerServing,
        proteinG: product.proteinPerServing,
        carbsG: product.carbsPerServing,
        sugarG: product.sugarPerServing,
        satFatG: null,
        sodiumMg: product.sodiumMgPerServing,
      },
      per100g: {
        calories: Math.round(product.caloriesPerServing * per100Factor),
        proteinG: round1(product.proteinPerServing * per100Factor),
        carbsG: round1(product.carbsPerServing * per100Factor),
        sugarG: round1(product.sugarPerServing * per100Factor),
        satFatG: null,
        sodiumMg: Math.round(product.sodiumMgPerServing * per100Factor),
      },
      ingredientsText: product.ingredients || "",
      dateLabelType: product.dateLabelKind || "not_visible",
      extractedDateText: product.dateLabelText ?? null,
      needsUserConfirmation: !verified,
    },
    primaryFood: product.name,
    alternativeIdentifications: [],
    estimatedServingSize: {
      description: `${safeServings} serving (${totalGrams} g)`,
      gramsEstimate: totalGrams,
      minGrams: totalGrams,
      maxGrams: totalGrams,
      isRoughEstimate: !verified,
    },
    macros: {
      calories: makePacketNutrientEstimate(cal, "kcal", verified),
      proteinGrams: makePacketNutrientEstimate(protein, "g", verified),
      carbohydratesGrams: makePacketNutrientEstimate(carbs, "g", verified),
      fatGrams: makePacketNutrientEstimate(fat, "g", verified),
      fiberGrams: makePacketNutrientEstimate(fiber, "g", verified),
      sugarGrams: makePacketNutrientEstimate(sugar, "g", verified),
      sodiumMg: makePacketNutrientEstimate(sodium, "mg", verified),
    },
    expiryAndLabelInfo: {
      labelType: "labelled_packaged",
      dateLabelKind:
        product.dateLabelKind === "best_before"
          ? "best_before"
          : product.dateLabelKind === "use_by"
            ? "use_by"
            : "unclear",
      manufacturingDate: null,
      expiryDate: product.dateLabelText ?? null,
      expiryStatus: product.dateLabelText ? "fresh_safe" : "date_not_visible",
      shelfLifeWindow:
        product.dateLabelKind === "use_by"
          ? "Use By: strict safety cutoff — consume on or before printed date"
          : "Best Before: quality peak marker — inspect seal and aroma if close to date",
      guidanceNote:
        "Verify printed MRP, Best Before / Use By date, and allergen statement on the physical packet before eating.",
    },
    // Intentionally empty: unprinted vitamins/minerals are unknown unless printed on label.
    vitaminsAndMinerals: [],
    potentialBenefits: [
      ...(protein >= 5
        ? [
            {
              title: "Helpful protein contribution per serving",
              description: `Delivers ${protein} g protein in this portion (${totalGrams} g) to support normal daily protein intake.`,
              evidenceLevel: "established" as const,
            },
          ]
        : []),
      ...(fiber >= 3
        ? [
            {
              title: "Supports satiety & digestive regularity",
              description: `Provides ${fiber} g dietary fiber per portion, helping slow digestion and maintain fullness.`,
              evidenceLevel: "established" as const,
            },
          ]
        : []),
    ],
    dietaryLimitations: [
      ...(sodium >= 200
        ? [
            {
              category: "Sodium intake awareness",
              description: `${sodium} mg sodium in this portion (~${Math.round((sodium / 2000) * 100)}% of a 2,000 mg daily sodium budget). Balance with fresh unseasoned foods.`,
              relevantProfiles: ["Blood pressure / sodium moderation"],
            },
          ]
        : []),
      ...(sugar >= 10
        ? [
            {
              category: "Added sugar awareness",
              description: `${sugar} g sugars in this portion — check ingredients for added sugar, syrups, or jaggery.`,
              relevantProfiles: ["Glycemic balance"],
            },
          ]
        : []),
    ],
    excessiveConsumptionRisks: [
      {
        title: "Eating multiple servings beyond label panel",
        description:
          "Packaged snacks frequently contain 2–5 servings per packet. Calories, sodium, and sugars multiply quickly if the whole packet is eaten at once.",
        thresholdContext: "Check pack weight vs. printed serving size",
      },
    ],
    suitableMealTimings: {
      bestTimings: ["Mid-morning or evening snack"],
      contextNotes:
        "Pair packaged dry snacks with water, fruit, or plain curd to round out hydration and micronutrients.",
      prePostWorkoutNote: "Adjust serving size to activity needs and remaining daily calorie budget.",
    },
    storageRecommendations: {
      roomTemp: "Reseal tightly in a dry airtight container after opening.",
      refrigeration:
        product.dateLabelKind === "use_by"
          ? "Keep refrigerated at 4°C or below if chilled dairy/perishable."
          : "Only needed for perishables or opened damp packs.",
      freezing: "Usually not recommended for crisp packaged snacks.",
      typicalShelfLifeRange: "Follow printed Best Before / Use By date on the pack.",
      packagingNotes: "Do not consume bloated, punctured, or damp packets.",
    },
    foodSafety: {
      generalGuidance:
        "Confirm serving size, sugar, sodium, allergens, and date printed directly on the packet rather than relying on barcode lookup alone.",
      spoilageSigns: [
        "Swollen or leaking foil/plastic pouch",
        "Rancid oil odor or clumped moist powder",
        "Past printed Use By date on perishable dairy",
      ],
      cannotDetectFromPhoto: [
        "Hidden storage heat damage before purchase",
        "Microbial contamination inside sealed packs",
      ],
      followUpQuestions: [
        "Is the pack's Use By / Best Before date still valid?",
        "Did you eat one serving or the entire packet?",
      ],
    },
    personalizedInsights: {
      summary: `${product.name} (${totalGrams} g): ${cal} kcal, ${protein} g protein, ${fiber} g fiber, ${sugar} g sugar, ${sodium} mg sodium.`,
      fitnessGoalAlignment: verified
        ? "Macros reflect your label-confirmed packet values."
        : "Confirm packet label numbers so your daily diary remains accurate.",
      allergyAndRestrictionCheck: product.ingredients
        ? `Check printed ingredients & allergen line: ${product.ingredients}`
        : "Check allergen box on physical packet.",
      sportsNutritionNote:
        "Use price-per-serving and protein-per-100g comparisons in the Grocery Scanner before stocking weekly pantry staples.",
      deficiencyAwarenessNote:
        "Unprinted vitamins and minerals are left blank rather than guessed from packaged food labels.",
      mealTimingSuggestion: "Log exact servings consumed so Daily Coach adjusts dinner targets.",
      disclaimer:
        "Educational nutrition guidance only. Label accuracy depends on the current batch printed on your packet.",
    },
    bodyImpact: [
      {
        organId: "stomach",
        organLabel: "Digestive System",
        category: fiber >= 3 ? "benefits" : "support",
        headline:
          fiber >= 3
            ? "Dietary fiber slows digestion steadily"
            : "Energy & refined carbs digest rapidly",
        explanation:
          fiber >= 3
            ? `${fiber} g fiber helps buffer digestion and supports satiety.`
            : "Lower-fiber snacks digest quickly; pairing with protein or curd slows post-meal hunger.",
        evidenceLevel: "established",
      },
      {
        organId: "muscles",
        organLabel: "Muscles",
        category: protein >= 5 ? "benefits" : "support",
        headline:
          protein >= 5
            ? `${protein} g protein supports daily tissue maintenance`
            : "Modest protein contribution",
        explanation:
          protein >= 5
            ? "Provides meaningful protein for a packaged snack portion."
            : "Pair with roasted chana, curd, or paneer if you need extra protein.",
        evidenceLevel: "established",
      },
    ],
    foodPairings: [
      {
        pairingName: "Plain Dahi or Spiced Buttermilk",
        reason: "Adds hydration, live cultures, and protein alongside packaged snacks.",
        nutrientSynergy: "Calcium + protein + cooling digestion",
      },
    ],
    smartAlternatives: [],
    knowledgeCard: {
      title: "Why Per-Serving Labels Trick Shoppers",
      fact: "Many snack packs list nutrients per 20g or 30g serving even when a ₹20–₹30 pack contains 55g–90g. Always compare per equal weight (e.g., per 30g or per 100g) AND per actual pack eaten.",
      compoundHighlight: `${sodium} mg sodium • ${sugar} g sugar`,
      sourceNote: product.sourceProvenance,
    },
    scientificExplanation: {
      mechanismSummary:
        "Packaged nutrition panels provide declared macro, sugar, and sodium values per 100 g / per serving when confirmed from the physical pack.",
      dataClassification: {
        estimatedFromPhoto: verified
          ? []
          : ["Label OCR or starter reference pending your manual check"],
        generalNutritionEvidence: [
          "ICMR-NIN & FSSAI nutrition labeling principles distinguish Best Before (quality) vs. Use By (safety).",
        ],
        aiPersonalizedSuggestions: [
          "Daily log integration scales confirmed serving values by your portion count.",
        ],
      },
      uncertaintiesAndLimitations: [
        "Formulations change by batch and region; barcodes alone do not guarantee label accuracy.",
        "Micronutrients not printed on FSSAI panels are intentionally omitted rather than guessed.",
      ],
      overallConfidence: verified ? 95 : 75,
      confidenceRationale: verified
        ? "Confirmed by shopper from the physical nutrition label."
        : "Pending confirmation against the physical packet.",
    },
  };

  return {
    ...base,
    healthAssessment: resolveHealthAssessment(base),
  };
}
