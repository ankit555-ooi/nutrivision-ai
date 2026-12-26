import type { FoodAnalysisResult, OrganId } from "@/types/nutrition";
import { DEMO_FOOD_ANALYSIS } from "@/lib/demo-data";
import { getFilteredIndianSwaps } from "@/lib/indian-swaps";
import { INDIAN_FOOD_DB_VERSION, recalculateAnalysisFromItems } from "@/lib/indian-food-db";

export interface NutrientFingerprintBar {
  id: "protein" | "carbs" | "fiber" | "fat";
  labelEn: string;
  labelHi: string;
  grams: number;
  pct: number;
  accentHex: string;
}

export interface DnaBodyConnection {
  organId: OrganId;
  titleEn: string;
  titleHi: string;
  descEn: string;
  descHi: string;
}

export interface FoodDnaReport {
  dishName: string;
  servingLabelEn: string;
  servingLabelHi: string;
  calories: number;
  calMin: number;
  calMax: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG: number;
  confidencePct: number;
  fingerprint: NutrientFingerprintBar[];
  bodyConnections: DnaBodyConnection[];
  improvementEn: string;
  improvementHi: string;
  isIllustrativeExample?: boolean;
}

/**
 * Built-in illustrative Rajma Chawal analysis (540 kcal, 19g P, 12g Fiber)
 * strictly matching the educational Food DNA showcase without claiming lab accuracy.
 */
export const RAJMA_CHAWAL_SAMPLE_ANALYSIS: FoodAnalysisResult = (() => {
  const base = recalculateAnalysisFromItems({
    baseAnalysis: DEMO_FOOD_ANALYSIS,
    items: [
      {
        id: "rajma-bowl",
        name: "Rajma Curry (Red Kidney Beans)",
        category: "Legumes",
        quantity: 1.5,
        householdUnit: "katori",
        gramsPerUnit: 160,
        dbFoodId: "rajma_curry",
        confidence: 92,
        confidenceLabel: "high",
        visualCues: "1.5 katori home-cooked rajma gravy",
      },
      {
        id: "rice-plate",
        name: "Steamed Basmati Rice",
        category: "Grain",
        quantity: 1.2,
        householdUnit: "katori",
        gramsPerUnit: 130,
        dbFoodId: "rice_steamed",
        confidence: 94,
        confidenceLabel: "high",
        visualCues: "Steamed rice bed alongside rajma",
      },
    ],
    oilLevel: "light",
  });

  return {
    ...base,
    primaryFood: "Rajma Chawal",
    nutritionDbVersion: INDIAN_FOOD_DB_VERSION,
    estimatedServingSize: {
      description: "1 plate (~395 g)",
      gramsEstimate: 395,
      minGrams: 350,
      maxGrams: 440,
      isRoughEstimate: true,
    },
    macros: {
      ...base.macros,
      calories: { value: 540, min: 485, max: 605, unit: "kcal", basis: "estimated" },
      proteinGrams: { value: 19, min: 17, max: 21, unit: "g", basis: "estimated" },
      carbohydratesGrams: { value: 86, min: 78, max: 94, unit: "g", basis: "estimated" },
      fatGrams: { value: 12, min: 9, max: 15, unit: "g", basis: "estimated" },
      fiberGrams: { value: 12, min: 10, max: 14, unit: "g", basis: "estimated" },
    },
    scientificExplanation: {
      ...base.scientificExplanation,
      overallConfidence: 91,
      confidenceRationale:
        "Illustrative Rajma Chawal Food DNA profile combining kidney bean legume protein/fiber with steamed rice.",
    },
  };
})();

function clampPct(val: number): number {
  return Math.max(8, Math.min(100, Math.round(val)));
}

/**
 * Generates deterministic Nutrient Fingerprint bars, plain-English + Hindi Body Connections,
 * and a practical single improvement from any FoodAnalysisResult.
 */
export function buildFoodDnaReport(
  analysis: FoodAnalysisResult,
  opts: { isIllustrativeExample?: boolean } = {}
): FoodDnaReport {
  const cal = Math.round(analysis.macros.calories.value);
  const calMin = Math.round(analysis.macros.calories.min || cal * 0.9);
  const calMax = Math.round(analysis.macros.calories.max || cal * 1.1);
  const proteinG = Math.round(analysis.macros.proteinGrams.value * 10) / 10;
  const carbsG = Math.round(analysis.macros.carbohydratesGrams.value * 10) / 10;
  const fatG = Math.round(analysis.macros.fatGrams.value * 10) / 10;
  const fiberG = Math.round(analysis.macros.fiberGrams.value * 10) / 10;

  // Compute benchmark fingerprint percentages relative to balanced meal references
  // (Calibrated cleanly so ~19g P -> 38%, ~86g C -> 78%, ~12g Fiber -> 65%, ~12g Fat -> 27%)
  const pPct = clampPct((proteinG / 50) * 100);
  const cPct = clampPct((carbsG / 110) * 100);
  const fibPct = clampPct((fiberG / 18.5) * 100);
  const fPct = clampPct((fatG / 44) * 100);

  const fingerprint: NutrientFingerprintBar[] = [
    {
      id: "protein",
      labelEn: "Protein",
      labelHi: "प्रोटीन",
      grams: proteinG,
      pct: pPct,
      accentHex: "#34D399",
    },
    {
      id: "carbs",
      labelEn: "Carbohydrates",
      labelHi: "कार्बोहाइड्रेट",
      grams: carbsG,
      pct: cPct,
      accentHex: "#E5B869",
    },
    {
      id: "fiber",
      labelEn: "Fiber",
      labelHi: "फाइबर",
      grams: fiberG,
      pct: fibPct,
      accentHex: "#10B981",
    },
    {
      id: "fat",
      labelEn: "Fat",
      labelHi: "वसा (Fat)",
      grams: fatG,
      pct: fPct,
      accentHex: "#E07A5F",
    },
  ];

  const hasVegetables = analysis.identifiedFoods.some((f) =>
    /salad|sabzi|spinach|palak|veg|cucumber|tomato|kachumber/i.test(f.name)
  );

  const bodyConnections: DnaBodyConnection[] = [
    {
      organId: "muscles",
      titleEn: "Muscle maintenance",
      titleHi: "मांसपेशियों की देखभाल",
      descEn:
        proteinG >= 15
          ? `Protein (${proteinG} g) contributes to daily muscle & tissue maintenance.`
          : `Supplies ${proteinG} g protein toward baseline muscle maintenance.`,
      descHi:
        proteinG >= 15
          ? `प्रोटीन (${proteinG} g) मांसपेशियों व ऊतकों के रखरखाव में मदद करता है।`
          : `यह भोजन ${proteinG} g प्रोटीन देता है; अगली मील में दाल/दही जोड़ें।`,
    },
    {
      organId: "intestines",
      titleEn: "Digestive function",
      titleHi: "पाचन और आंतों का कार्य",
      descEn:
        fiberG >= 6
          ? `Dietary fiber (${fiberG} g) supports normal digestion & steady fullness.`
          : `Light fiber (${fiberG} g) — pair with whole vegetables or salad for smoother digestion.`,
      descHi:
        fiberG >= 6
          ? `डाइटरी फाइबर (${fiberG} g) सामान्य पाचन और पेट भरे रहने में मदद करता है।`
          : `फाइबर (${fiberG} g) कम है — बेहतर पाचन के लिए सलाद या हरी सब्जी साथ लें।`,
    },
  ];

  const swaps = getFilteredIndianSwaps(analysis, "all");
  let improvementEn = swaps[0]
    ? `${swaps[0].name} — ${swaps[0].actionSummary}`
    : "Add a fresh vegetable sabzi or kachumber salad on the side for more micronutrient variety.";
  let improvementHi = swaps[0]
    ? `सुझाव: ${swaps[0].name} शामिल करें — इससे पोषण और संतुलन बेहतर होता है।`
    : "विविधता और विटामिन बढ़ाने के लिए साथ में एक कटोरी ताज़ा सलाद या हरी सब्जी जोड़ें।";

  if (!hasVegetables && /rajma|rice|chawal/i.test(analysis.primaryFood)) {
    improvementEn = "Add a vegetable side (kachumber salad or seasonal sabzi) for more micronutrient variety.";
    improvementHi = "अधिक विटामिन और फाइबर विविधता के लिए साथ में ताज़ा सलाद या हरी सब्जी की एक कटोरी जोड़ें।";
  }

  return {
    dishName: analysis.primaryFood,
    servingLabelEn: `Estimated nutrition · ${analysis.estimatedServingSize.description}`,
    servingLabelHi: `अनुमानित पोषण · ~${Math.round(analysis.estimatedServingSize.gramsEstimate)} g हिस्सा`,
    calories: cal,
    calMin,
    calMax,
    proteinG,
    carbsG,
    fatG,
    fiberG,
    confidencePct: Math.round(analysis.scientificExplanation.overallConfidence || 88),
    fingerprint,
    bodyConnections,
    improvementEn,
    improvementHi,
    isIllustrativeExample: opts.isIllustrativeExample,
  };
}

interface PrivacySafeSharePayload {
  t: string; // primaryFood
  s: string; // serving description
  g: number; // gramsEstimate
  k: number; // calories
  kn: number; // min cal
  kx: number; // max cal
  p: number; // proteinG
  c: number; // carbsG
  f: number; // fatG
  fb: number; // fiberG
  cf: number; // confidence
  it: Array<{ n: string; q: number; u: string; gu: number; db?: string | null }>;
}

function utf8ToBase64Url(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function base64UrlToUtf8(b64: string): string {
  const norm = b64.replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(norm);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

/**
 * Encodes ONLY meal nutrition & portion weights into a public URL token.
 * Strictly strips user weight, allergies, medical notes, and profile fields.
 */
export function encodeFoodDnaShareToken(analysis: FoodAnalysisResult): string {
  const payload: PrivacySafeSharePayload = {
    t: analysis.primaryFood.slice(0, 90),
    s: analysis.estimatedServingSize.description.slice(0, 70),
    g: Math.round(analysis.estimatedServingSize.gramsEstimate || 300),
    k: Math.round(analysis.macros.calories.value),
    kn: Math.round(analysis.macros.calories.min),
    kx: Math.round(analysis.macros.calories.max),
    p: Math.round(analysis.macros.proteinGrams.value * 10) / 10,
    c: Math.round(analysis.macros.carbohydratesGrams.value * 10) / 10,
    f: Math.round(analysis.macros.fatGrams.value * 10) / 10,
    fb: Math.round(analysis.macros.fiberGrams.value * 10) / 10,
    cf: Math.round(analysis.scientificExplanation.overallConfidence || 88),
    it: analysis.identifiedFoods.slice(0, 6).map((x) => ({
      n: x.name.slice(0, 50),
      q: x.quantity ?? 1,
      u: x.householdUnit ?? "serving",
      gu: x.gramsPerUnit ?? 120,
      db: x.dbFoodId ?? null,
    })),
  };
  return utf8ToBase64Url(JSON.stringify(payload));
}

export function decodeFoodDnaShareToken(token: string): FoodAnalysisResult | null {
  try {
    const raw = JSON.parse(base64UrlToUtf8(token)) as PrivacySafeSharePayload;
    if (!raw || typeof raw.t !== "string" || typeof raw.k !== "number") return null;

    const base = DEMO_FOOD_ANALYSIS;
    return {
      ...base,
      primaryFood: raw.t,
      estimatedServingSize: {
        description: raw.s || `~${raw.g} g serving`,
        gramsEstimate: raw.g || 300,
        minGrams: Math.round((raw.g || 300) * 0.9),
        maxGrams: Math.round((raw.g || 300) * 1.1),
        isRoughEstimate: true,
      },
      identifiedFoods: Array.isArray(raw.it) && raw.it.length > 0
        ? raw.it.map((x) => ({
            name: x.n,
            confidence: raw.cf || 88,
            confidenceLabel: "high",
            category: "Meal Item",
            visualCues: `${x.q} ${x.u}`,
            quantity: x.q,
            householdUnit: x.u,
            gramsPerUnit: x.gu,
            dbFoodId: x.db ?? null,
          }))
        : base.identifiedFoods,
      macros: {
        ...base.macros,
        calories: { value: raw.k, min: raw.kn, max: raw.kx, unit: "kcal", basis: "estimated" },
        proteinGrams: { value: raw.p, min: Math.round(raw.p * 0.9), max: Math.round(raw.p * 1.1), unit: "g", basis: "estimated" },
        carbohydratesGrams: { value: raw.c, min: Math.round(raw.c * 0.9), max: Math.round(raw.c * 1.1), unit: "g", basis: "estimated" },
        fatGrams: { value: raw.f, min: Math.round(raw.f * 0.85), max: Math.round(raw.f * 1.15), unit: "g", basis: "estimated" },
        fiberGrams: { value: raw.fb, min: Math.round(raw.fb * 0.9), max: Math.round(raw.fb * 1.1), unit: "g", basis: "estimated" },
      },
      scientificExplanation: {
        ...base.scientificExplanation,
        overallConfidence: raw.cf || 88,
        confidenceRationale:
          "Shared NutriVision Food DNA summary — editable nutritional estimates with no personal profile data.",
      },
    };
  } catch {
    return null;
  }
}
