import crypto from "node:crypto";
import dns from "node:dns";
import { GoogleGenAI, ThinkingLevel } from "@google/genai";
import {
  FoodAnalysisSchema,
  FoodComparisonSchema,
  type FoodAnalysisResult,
  type FoodComparisonResult,
  type UserProfile,
} from "@/types/nutrition";
import {
  INDIAN_FOOD_DB_VERSION,
  matchIndianFoodDbItem,
} from "@/lib/indian-food-db";

// Avoid Node 24 IPv6 ConnectTimeoutError ("fetch failed") against Google APIs on Windows/dual-stack networks
dns.setDefaultResultOrder("ipv4first");

export const PRIMARY_MODEL = "gemini-3.1-flash-lite";
export const SECONDARY_MODEL = "gemini-3.5-flash-lite";
export const FALLBACK_MODEL = "gemini-3.5-flash";
export const TERTIARY_MODEL = "gemini-3.7-flash";

export const DEFAULT_GEMINI_TIMEOUT_MS = (() => {
  const envVal = Number(process.env.GEMINI_REQUEST_TIMEOUT_MS);
  if (Number.isFinite(envVal) && envVal >= 15000 && envVal <= 60000) {
    return envVal;
  }
  return 52000;
})();

const FOOD_ANALYSIS_MAX_OUTPUT_TOKENS = 3200;
const ANALYSIS_CACHE_TTL_MS = 20 * 60 * 1000;
const ANALYSIS_CACHE_MAX_ENTRIES = 64;
const analysisResponseCache = new Map<
  string,
  { expiresAt: number; analysis: FoodAnalysisResult; modelUsed: string }
>();
const comparisonResponseCache = new Map<
  string,
  { expiresAt: number; comparison: FoodComparisonResult }
>();

function makeAnalysisCacheKey(opts: {
  images?: Array<{ imageBase64: string; mimeType: string; angleLabel?: string }>;
  imageBase64?: string;
  mimeType?: string;
  scanMode?: "standard" | "packet_label" | "produce_360";
  profile: Partial<UserProfile> | null;
  foodCorrection?: string;
  servingGramsCorrection?: number;
  notes?: string;
  language?: "en" | "hi";
}): string {
  const hash = crypto.createHash("sha256");
  hash.update(opts.language ?? "en");
  hash.update("|");
  hash.update(opts.scanMode ?? "standard");
  hash.update("|");
  if (opts.images && opts.images.length > 0) {
    for (const img of opts.images) {
      hash.update(img.mimeType);
      hash.update("|");
      hash.update(img.imageBase64);
      hash.update("|");
    }
  } else {
    hash.update(opts.mimeType ?? "");
    hash.update("|");
    hash.update(opts.imageBase64 ?? "");
  }
  hash.update("|");
  hash.update((opts.foodCorrection ?? "").trim().toLowerCase());
  hash.update("|");
  hash.update(String(opts.servingGramsCorrection ?? ""));
  hash.update("|");
  hash.update((opts.notes ?? "").trim().toLowerCase());
  hash.update("|");
  hash.update(summarizeProfileForPrompt(opts.profile));
  return hash.digest("hex");
}

export interface GeminiTimingMetrics {
  geminiStartMs: number;
  timeToFirstResponseMs: number | null;
  geminiCompleteMs: number;
  jsonParseMs: number;
  modelUsed: string;
  attemptCount: number;
  streamed: boolean;
}

export interface PartialFoodPreview {
  primaryFood?: string;
  identifiedFoods?: FoodAnalysisResult["identifiedFoods"];
  estimatedServingSize?: FoodAnalysisResult["estimatedServingSize"];
  macros?: FoodAnalysisResult["macros"];
  healthAssessment?: FoodAnalysisResult["healthAssessment"];
  expiryAndLabelInfo?: FoodAnalysisResult["expiryAndLabelInfo"];
  personalizedInsights?: FoodAnalysisResult["personalizedInsights"];
}

export function getGeminiAI() {
  const apiKey = process.env.GOOGLE_API_KEY || process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GOOGLE_API_KEY environment variable is not configured.");
  }
  return new GoogleGenAI({ apiKey });
}

export function extractJsonFromText(raw: string): unknown {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = (fenced ? fenced[1] : trimmed).trim();
  try {
    return JSON.parse(candidate);
  } catch {
    // Attempt recovery if leading/trailing prose surrounds a JSON object
    const firstBrace = candidate.indexOf("{");
    const lastBrace = candidate.lastIndexOf("}");
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      return JSON.parse(candidate.slice(firstBrace, lastBrace + 1));
    }
    throw new Error("Invalid JSON syntax returned by Gemini.");
  }
}

const VALID_ORGAN_MAP: Record<string, FoodAnalysisResult["bodyImpact"][number]["organId"]> = {
  brain: "brain",
  neuro: "brain",
  nervous: "brain",
  heart: "heart",
  cardio: "heart",
  cardiovascular: "heart",
  liver: "liver",
  hepatic: "liver",
  stomach: "stomach",
  gastric: "stomach",
  intestines: "intestines",
  intestine: "intestines",
  gut: "intestines",
  digestive: "intestines",
  colon: "intestines",
  muscles: "muscles",
  muscle: "muscles",
  muscular: "muscles",
  bones: "bones",
  bone: "bones",
  skeletal: "bones",
  skeleton: "bones",
  skin: "skin",
  dermal: "skin",
  kidneys: "kidneys",
  kidney: "kidneys",
  renal: "kidneys",
};

/**
 * Normalizes minor LLM formatting variations (e.g. 0-1 confidence floats,
 * inverted min/max bounds, alias organIds, or non-food 0g servings) before Zod validation.
 */
function normalizeFoodAnalysisPayload(raw: unknown): unknown {
  if (!raw || typeof raw !== "object") return raw;
  const obj = structuredClone(raw) as Record<string, unknown>;

  const toStrArray = (v: unknown): string[] => {
    if (Array.isArray(v)) return v.map((x) => String(x).trim()).filter(Boolean);
    if (typeof v === "string" && v.trim()) {
      return v
        .split(/[;,]\s*/)
        .map((s) => s.trim())
        .filter(Boolean);
    }
    return [];
  };

  if (obj.alternativeIdentifications !== undefined) {
    obj.alternativeIdentifications = toStrArray(obj.alternativeIdentifications);
  }

  const clampEstimate = (est: unknown, fallbackUnit: string) => {
    const e = (est && typeof est === "object" ? est : {}) as Record<string, unknown>;
    const val = Math.max(0, Number(e.value ?? 0) || 0);
    let min = Math.max(0, Number(e.min ?? val) || 0);
    let max = Math.max(0, Number(e.max ?? val) || 0);
    if (min > max) [min, max] = [max, min];
    return {
      value: val,
      min,
      max,
      unit: typeof e.unit === "string" && e.unit ? e.unit : fallbackUnit,
      basis: e.basis === "verified_reference" ? "verified_reference" : "estimated",
    };
  };

  if (Array.isArray(obj.identifiedFoods)) {
    obj.identifiedFoods = obj.identifiedFoods
      .filter((x) => x && typeof x === "object")
      .map((item) => {
        const it = item as Record<string, unknown>;
        let conf = Number(it.confidence ?? 60) || 60;
        if (conf > 0 && conf <= 1) conf = Math.round(conf * 100);
        conf = Math.max(0, Math.min(100, Math.round(conf)));
        const confLabel =
          it.confidenceLabel === "high" ||
          it.confidenceLabel === "medium" ||
          it.confidenceLabel === "low"
            ? it.confidenceLabel
            : conf >= 75
              ? "high"
              : conf >= 45
                ? "medium"
                : "low";
        const dbMatch = matchIndianFoodDbItem(String(it.name || ""));
        const qtyRaw = Number(it.quantity);
        const gramsPerUnitRaw = Number(it.gramsPerUnit);
        const gramsPerUnit =
          Number.isFinite(gramsPerUnitRaw) && gramsPerUnitRaw >= 1
            ? Math.round(gramsPerUnitRaw)
            : dbMatch?.gramsPerUnit ?? 100;
        const quantity =
          Number.isFinite(qtyRaw) && qtyRaw > 0
            ? Math.round(qtyRaw * 2) / 2
            : 1;
        return {
          name: String(it.name || obj.primaryFood || "Identified Food"),
          confidence: conf,
          confidenceLabel: confLabel,
          category: String(it.category || dbMatch?.category || "Mixed Dish"),
          visualCues: String(it.visualCues || "Visual appearance from image."),
          quantity,
          householdUnit: String(
            it.householdUnit || dbMatch?.householdUnit || "serving"
          ),
          gramsPerUnit,
          totalGrams: Math.round(quantity * gramsPerUnit),
          dbFoodId: dbMatch?.id ?? null,
        };
      });
  }

  obj.nutritionDbVersion = INDIAN_FOOD_DB_VERSION;
  const validOilLevels = new Set(["none", "light", "medium", "rich", "unknown"]);
  obj.oilGheeLevel =
    typeof obj.oilGheeLevel === "string" && validOilLevels.has(obj.oilGheeLevel)
      ? obj.oilGheeLevel
      : "medium";

  if (!Array.isArray(obj.identifiedFoods) || obj.identifiedFoods.length === 0) {
    obj.identifiedFoods = [
      {
        name: String(obj.primaryFood || "Unrecognized Item"),
        confidence: 25,
        confidenceLabel: "low",
        category: "Visual Capture",
        visualCues: "Unclear or partial food visibility in captured frame.",
      },
    ];
  }

  if (obj.estimatedServingSize && typeof obj.estimatedServingSize === "object") {
    const srv = obj.estimatedServingSize as Record<string, unknown>;
    const grams = Math.max(1, Number(srv.gramsEstimate ?? 100) || 100);
    let minG = Math.max(1, Number(srv.minGrams ?? grams) || grams);
    let maxG = Math.max(1, Number(srv.maxGrams ?? grams) || grams);
    if (minG > maxG) [minG, maxG] = [maxG, minG];
    obj.estimatedServingSize = {
      description: String(srv.description || `Approx. ${grams} g serving`),
      gramsEstimate: grams,
      minGrams: minG,
      maxGrams: maxG,
      isRoughEstimate: srv.isRoughEstimate !== false,
    };
  }

  if (obj.macros && typeof obj.macros === "object") {
    const m = obj.macros as Record<string, unknown>;
    obj.macros = {
      calories: clampEstimate(m.calories, "kcal"),
      proteinGrams: clampEstimate(m.proteinGrams, "g"),
      carbohydratesGrams: clampEstimate(m.carbohydratesGrams, "g"),
      fatGrams: clampEstimate(m.fatGrams, "g"),
      fiberGrams: clampEstimate(m.fiberGrams, "g"),
      ...(m.sugarGrams ? { sugarGrams: clampEstimate(m.sugarGrams, "g") } : {}),
      ...(m.saturatedFatGrams
        ? { saturatedFatGrams: clampEstimate(m.saturatedFatGrams, "g") }
        : {}),
      ...(m.sodiumMg ? { sodiumMg: clampEstimate(m.sodiumMg, "mg") } : {}),
    };
  }

  if (Array.isArray(obj.vitaminsAndMinerals)) {
    obj.vitaminsAndMinerals = obj.vitaminsAndMinerals.map((v) => {
      const vm = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
      const dv =
        vm.percentDailyValueEstimate === null ||
        vm.percentDailyValueEstimate === undefined
          ? null
          : Math.max(0, Math.min(500, Number(vm.percentDailyValueEstimate) || 0));
      return {
        name: String(vm.name || "Micronutrient"),
        amount: Math.max(0, Number(vm.amount ?? 0) || 0),
        unit: String(vm.unit || "mg"),
        percentDailyValueEstimate: dv,
        roleSummary: String(vm.roleSummary || "Supports normal cellular function."),
        basis: vm.basis === "verified_reference" ? "verified_reference" : "estimated",
      };
    });
  }

  if (Array.isArray(obj.bodyImpact)) {
    obj.bodyImpact = obj.bodyImpact
      .filter((b) => b && typeof b === "object")
      .map((b) => {
        const bi = b as Record<string, unknown>;
        const rawOrg = String(bi.organId || "stomach").toLowerCase().trim();
        const mappedOrg = VALID_ORGAN_MAP[rawOrg] ?? "stomach";
        const cat =
          bi.category === "benefits" ||
          bi.category === "risks" ||
          bi.category === "support"
            ? bi.category
            : "support";
        const ev =
          bi.evidenceLevel === "established" ||
          bi.evidenceLevel === "context_dependent" ||
          bi.evidenceLevel === "uncertain"
            ? bi.evidenceLevel
            : "context_dependent";
        return {
          organId: mappedOrg,
          organLabel: String(bi.organLabel || mappedOrg),
          category: cat,
          headline: String(bi.headline || "Nutritional Context"),
          explanation: String(bi.explanation || "Estimated from meal nutrients."),
          evidenceLevel: ev,
        };
      });
  }

  if (Array.isArray(obj.dietaryLimitations)) {
    obj.dietaryLimitations = obj.dietaryLimitations
      .filter((x) => x && typeof x === "object")
      .map((item) => {
        const dl = item as Record<string, unknown>;
        return {
          category: String(dl.category || "Dietary Consideration"),
          description: String(dl.description || "Consider portion size and tolerance."),
          relevantProfiles: toStrArray(dl.relevantProfiles),
        };
      });
  }

  if (obj.suitableMealTimings && typeof obj.suitableMealTimings === "object") {
    const smt = obj.suitableMealTimings as Record<string, unknown>;
    smt.bestTimings = toStrArray(smt.bestTimings);
  }

  if (obj.foodSafety && typeof obj.foodSafety === "object") {
    const fs = obj.foodSafety as Record<string, unknown>;
    fs.spoilageSigns = toStrArray(fs.spoilageSigns);
    fs.cannotDetectFromPhoto = toStrArray(fs.cannotDetectFromPhoto);
    fs.followUpQuestions = toStrArray(fs.followUpQuestions);
  }

  if (obj.scientificExplanation && typeof obj.scientificExplanation === "object") {
    const se = obj.scientificExplanation as Record<string, unknown>;
    let oc = Number(se.overallConfidence ?? 70) || 70;
    if (oc > 0 && oc <= 1) oc = Math.round(oc * 100);
    se.overallConfidence = Math.max(0, Math.min(100, Math.round(oc)));
    se.uncertaintiesAndLimitations = toStrArray(se.uncertaintiesAndLimitations);
    if (se.dataClassification && typeof se.dataClassification === "object") {
      const dc = se.dataClassification as Record<string, unknown>;
      dc.estimatedFromPhoto = toStrArray(dc.estimatedFromPhoto);
      dc.generalNutritionEvidence = toStrArray(dc.generalNutritionEvidence);
      dc.aiPersonalizedSuggestions = toStrArray(dc.aiPersonalizedSuggestions);
    }
  }

  if (obj.healthAssessment && typeof obj.healthAssessment === "object") {
    const ha = obj.healthAssessment as Record<string, unknown>;
    let pct = Number(ha.healthPercentage ?? 70);
    if (!Number.isFinite(pct)) pct = 70;
    if (pct > 0 && pct <= 1) pct = Math.round(pct * 100);
    pct = Math.max(0, Math.min(100, Math.round(pct)));
    const isHealthy = typeof ha.isHealthy === "boolean" ? ha.isHealthy : pct >= 65;
    obj.healthAssessment = {
      healthPercentage: pct,
      isHealthy,
      verdictLabel: String(
        ha.verdictLabel || (pct >= 80 ? "Very Healthy • Good Choice" : pct >= 65 ? "Good Choice" : pct >= 48 ? "Moderate • Balance Needed" : "Limit Intake")
      ),
      verdictSummary: String(
        ha.verdictSummary || `${pct}% health score based on macro balance, fiber, and sodium.`
      ),
      keyPositives: toStrArray(ha.keyPositives),
      keyConcerns: toStrArray(ha.keyConcerns),
      potentialDiseaseRisks: toStrArray(ha.potentialDiseaseRisks),
    };
  }

  if (obj.expiryAndLabelInfo && typeof obj.expiryAndLabelInfo === "object") {
    const ex = obj.expiryAndLabelInfo as Record<string, unknown>;
    const validLabel = ex.labelType === "labelled_packaged" ? "labelled_packaged" : "unlabelled_fresh";
    const validStatuses = new Set([
      "fresh_safe",
      "use_soon",
      "expired_or_spoiled",
      "estimated_shelf_life",
      "date_not_visible",
    ]);
    const st =
      typeof ex.expiryStatus === "string" && validStatuses.has(ex.expiryStatus)
        ? ex.expiryStatus
        : validLabel === "labelled_packaged"
          ? "date_not_visible"
          : "estimated_shelf_life";
    const validDateKinds = new Set([
      "best_before",
      "use_by",
      "fresh_unlabelled",
      "unclear",
    ]);
    const dateLabelKind =
      typeof ex.dateLabelKind === "string" && validDateKinds.has(ex.dateLabelKind)
        ? ex.dateLabelKind
        : validLabel === "labelled_packaged"
          ? "unclear"
          : "fresh_unlabelled";
    obj.expiryAndLabelInfo = {
      labelType: validLabel,
      dateLabelKind,
      manufacturingDate:
        ex.manufacturingDate === null || ex.manufacturingDate === undefined || ex.manufacturingDate === ""
          ? null
          : String(ex.manufacturingDate),
      expiryDate:
        ex.expiryDate === null || ex.expiryDate === undefined || ex.expiryDate === ""
          ? null
          : String(ex.expiryDate),
      expiryStatus: st,
      shelfLifeWindow: String(ex.shelfLifeWindow || "2 hours room temp • 2–3 days refrigerated"),
      guidanceNote: String(ex.guidanceNote || "Verify aroma, appearance, and printed pack dates."),
    };
  }

  if (obj.packetLabelData && typeof obj.packetLabelData === "object") {
    const pk = obj.packetLabelData as Record<string, unknown>;
    const toNumOrNull = (val: unknown): number | null => {
      if (val === null || val === undefined || val === "") return null;
      const n = Number(val);
      return Number.isFinite(n) && n >= 0 ? Math.round(n * 10) / 10 : null;
    };
    const normCol = (col: unknown) => {
      const c = (col && typeof col === "object" ? col : {}) as Record<string, unknown>;
      return {
        calories: toNumOrNull(c.calories),
        proteinG: toNumOrNull(c.proteinG),
        carbsG: toNumOrNull(c.carbsG),
        sugarG: toNumOrNull(c.sugarG),
        satFatG: toNumOrNull(c.satFatG),
        sodiumMg: toNumOrNull(c.sodiumMg),
      };
    };
    const validUnits = new Set(["g", "ml", "piece", "pack"]);
    const validDateTypes = new Set(["best_before", "use_by", "not_visible"]);
    obj.packetLabelData = {
      isPackagedProduct: Boolean(pk.isPackagedProduct),
      brandOrProductName: String(pk.brandOrProductName || obj.primaryFood || ""),
      servingSizeText: String(pk.servingSizeText || ""),
      servingSizeValue: toNumOrNull(pk.servingSizeValue),
      servingSizeUnit:
        typeof pk.servingSizeUnit === "string" && validUnits.has(pk.servingSizeUnit)
          ? pk.servingSizeUnit
          : "g",
      ...(pk.per100g ? { per100g: normCol(pk.per100g) } : {}),
      ...(pk.perServing ? { perServing: normCol(pk.perServing) } : {}),
      ingredientsText: String(pk.ingredientsText || ""),
      dateLabelType:
        typeof pk.dateLabelType === "string" && validDateTypes.has(pk.dateLabelType)
          ? pk.dateLabelType
          : "not_visible",
      extractedDateText:
        pk.extractedDateText === null ||
        pk.extractedDateText === undefined ||
        pk.extractedDateText === ""
          ? null
          : String(pk.extractedDateText),
      needsUserConfirmation: pk.needsUserConfirmation !== false,
    };
  }

  return obj;
}

/**
 * Extracts completed top-level JSON fields from a partially streamed JSON buffer
 * so the UI can display food identification and macros progressively as they arrive.
 */
export function extractPartialFoodFields(raw: string): PartialFoodPreview {
  const preview: PartialFoodPreview = {};
  const cleaned = raw.replace(/^```(?:json)?\s*/i, "");

  const extractTopLevelValue = (key: string): unknown | undefined => {
    const keyToken = `"${key}"`;
    const keyIdx = cleaned.indexOf(keyToken);
    if (keyIdx === -1) return undefined;
    const colonIdx = cleaned.indexOf(":", keyIdx + keyToken.length);
    if (colonIdx === -1) return undefined;

    let i = colonIdx + 1;
    while (i < cleaned.length && /\s/.test(cleaned[i])) i++;
    if (i >= cleaned.length) return undefined;

    const startChar = cleaned[i];
    if (startChar === '"') {
      let j = i + 1;
      let escaped = false;
      while (j < cleaned.length) {
        const ch = cleaned[j];
        if (escaped) {
          escaped = false;
        } else if (ch === "\\") {
          escaped = true;
        } else if (ch === '"') {
          try {
            return JSON.parse(cleaned.slice(i, j + 1));
          } catch {
            return undefined;
          }
        }
        j++;
      }
      return undefined;
    }

    if (startChar === "{" || startChar === "[") {
      const openChar = startChar;
      const closeChar = openChar === "{" ? "}" : "]";
      let depth = 0;
      let inStr = false;
      let escaped = false;
      for (let j = i; j < cleaned.length; j++) {
        const ch = cleaned[j];
        if (inStr) {
          if (escaped) escaped = false;
          else if (ch === "\\") escaped = true;
          else if (ch === '"') inStr = false;
          continue;
        }
        if (ch === '"') {
          inStr = true;
        } else if (ch === openChar) {
          depth++;
        } else if (ch === closeChar) {
          depth--;
          if (depth === 0) {
            try {
              return JSON.parse(cleaned.slice(i, j + 1));
            } catch {
              return undefined;
            }
          }
        }
      }
      return undefined;
    }

    return undefined;
  };

  const pf = extractTopLevelValue("primaryFood");
  if (typeof pf === "string") preview.primaryFood = pf;

  const idFoods = extractTopLevelValue("identifiedFoods");
  if (Array.isArray(idFoods)) {
    preview.identifiedFoods = idFoods as FoodAnalysisResult["identifiedFoods"];
  }

  const serving = extractTopLevelValue("estimatedServingSize");
  if (serving && typeof serving === "object") {
    preview.estimatedServingSize =
      serving as FoodAnalysisResult["estimatedServingSize"];
  }

  const macros = extractTopLevelValue("macros");
  if (macros && typeof macros === "object") {
    preview.macros = macros as FoodAnalysisResult["macros"];
  }

  const health = extractTopLevelValue("healthAssessment");
  if (health && typeof health === "object") {
    preview.healthAssessment = health as FoodAnalysisResult["healthAssessment"];
  }

  const expiry = extractTopLevelValue("expiryAndLabelInfo");
  if (expiry && typeof expiry === "object") {
    preview.expiryAndLabelInfo = expiry as FoodAnalysisResult["expiryAndLabelInfo"];
  }

  const insights = extractTopLevelValue("personalizedInsights");
  if (insights && typeof insights === "object") {
    preview.personalizedInsights =
      insights as FoodAnalysisResult["personalizedInsights"];
  }

  return preview;
}

function summarizeProfileForPrompt(
  profile: Partial<UserProfile> | null
): string {
  if (!profile) {
    return "No user profile set; use standard adult reference ranges.";
  }
  return JSON.stringify({
    age: profile.age ?? null,
    weight_kg: profile.weight_kg ?? null,
    activity: profile.activity_level ?? "moderate",
    sport: profile.sports_category || null,
    goal: profile.fitness_goal ?? "general_fitness",
    prefs: profile.dietary_preferences ?? [],
    allergies: profile.food_allergies ?? [],
    restrictions: profile.dietary_restrictions ?? [],
    notes: profile.additional_notes ? profile.additional_notes.slice(0, 200) : null,
    targets: {
      kcal: profile.daily_calorie_target ?? 2100,
      protein_g: profile.daily_protein_target ?? 120,
    },
  });
}

function buildCompactFoodPrompt(opts: {
  hasImage: boolean;
  angleCount: number;
  scanMode?: "standard" | "packet_label" | "produce_360";
  profile: Partial<UserProfile> | null;
  foodCorrection?: string;
  servingGramsCorrection?: number;
  notes?: string;
  language?: "en" | "hi";
}): string {
  const hints = [
    opts.foodCorrection
      ? opts.hasImage
        ? `Food correction: "${opts.foodCorrection}".`
        : `Meal description: "${opts.foodCorrection}".`
      : "",
    opts.servingGramsCorrection
      ? `Target serving weight: ${opts.servingGramsCorrection}g.`
      : "",
    opts.notes ? `Prep note: "${opts.notes}".` : "",
  ]
    .filter(Boolean)
    .join(" ");

  const isMultiAngle = opts.scanMode === "produce_360" || opts.angleCount > 1;
  const isPacketScan = opts.scanMode === "packet_label";
  const lead = isPacketScan
    ? "Read this packaged food label/nutrition panel/ingredients/date stamp carefully (FSSAI labeling style). Extract BOTH per 100g/100ml values AND per actual declared serving values (especially sugar and sodium), exact ingredients text, and Best Before vs Use By dates without inventing unreadable text."
    : isMultiAngle
      ? `Analyze these ${opts.angleCount} multi-angle photos of the same fruit/food/produce carefully across EVERY side (front, opposite back side, stem/bottom) for ripeness, bruising, dark spots, mold, and nutrition, and return honest JSON.`
      : opts.hasImage
        ? "Analyze this live or uploaded food photograph carefully, break multi-item plates/thalis into individual dishes with household portions, and return concise, scientifically honest JSON."
        : "Analyze this food / meal description carefully, break multi-item meals into individual dishes with household portions (unless weight is specified), and return concise, scientifically honest JSON.";

  const visualRule = opts.hasImage
    ? `- Even if the camera angle is close-up, angled, or slightly dim, identify the most plausible foods from visual texture/color and reflect uncertainty via min/max ranges and confidence scores.
- If image clearly contains no food at all (e.g., wall, face, keyboard), set overallConfidence < 25, gramsEstimate: 1, and explain in confidenceRationale.${
        isPacketScan
          ? `\n- PACKET LABEL EXTRACTION: Populate "packetLabelData" accurately! Distinguish FSSAI "best_before" (peak quality) vs "use_by" (safety cutoff). If date or numbers are blurry/cropped, set "extractedDateText": null and "needsUserConfirmation": true — NEVER invent a printed expiry date!`
          : ""
      }${
        isMultiAngle
          ? `\n- MULTI-ANGLE 360° PRODUCE CHECK: Inspect every angle separately! If one side looks fresh and the other side shows bruising, mold, oozing, or shriveling, set expiryStatus to "expired_or_spoiled" or "use_soon", list side-by-side findings in multiAngleScan.sideNotes, and ALWAYS note in multiAngleScan.internalSpoilageWarning that camera inspection sees outer skin only—cut open & smell before eating if unsure.`
          : ""
      }`
    : `- Estimate realistic typical portions and min/max macro uncertainty ranges for each described item; set visualCues to a brief note like "Estimated from meal description".
- If the description clearly is not food or is gibberish, set overallConfidence < 25, gramsEstimate: 1, and explain in confidenceRationale.`;

  const todayIso = new Date().toISOString().slice(0, 10);
  const langRule =
    opts.language === "hi"
      ? `- Output Language: Write ALL human-readable descriptive values (primaryFood, item names, category, healthAssessment verdictLabel/verdictSummary/keyPositives/keyConcerns/potentialDiseaseRisks, expiryAndLabelInfo notes/dates text, potentialBenefits, dietaryLimitations, excessiveConsumptionRisks, smartAlternatives, bodyImpact headlines/explanations, foodSafety notes) in simple, everyday Hindi (Devanagari script), while keeping ALL JSON property names, enums ("high"|"medium"|"low", organId, category, evidenceLevel, expiryStatus), and standard units ("kcal", "g", "mg", "mcg") in exact English schema format.`
      : "";

  return `${lead}
Today's date: ${todayIso}.
Profile: ${summarizeProfileForPrompt(opts.profile)}
${hints}
Rules:
${langRule ? `${langRule}\n` : ""}- Identify real dishes or packaged foods accurately across Indian & global cuisines.
- IMPORTANT THALI DECOMPOSITION: For a multi-item meal (like a thali), list each visible item individually in "identifiedFoods" (up to 5 items) with numeric "quantity", "householdUnit" ("roti"|"katori"|"bowl"|"ladle"|"spoon"|"piece"|"cup"|"slice"), and realistic "gramsPerUnit". Also set "oilGheeLevel" ("none"|"light"|"medium"|"rich"|"unknown").
${visualRule}
- GUARDRAILS (STRICT):
  - Never certify food safety from a photo or invent an expiry date if it isn't legible.
  - Never imply that one meal damages an organ or predicts/diagnoses personal disease; frame risks strictly as general dietary moderation/excess notes (ICMR-NIN guidance).
  - For "vitaminsAndMinerals", if a micronutrient's % DV is unknown or uncertain, set "percentDailyValueEstimate": null instead of guessing.
- INDIAN SWAPS (NO INVENTED PRICES): In "smartAlternatives", suggest practical everyday Indian additions/swaps (e.g., adding dal/curd to rice, hostel no-cook swaps, low-cost pantry staples) with "budgetTag" ("Vegetarian"|"Hostel / No-Cook"|"Low-Cost Staple") — NEVER invent local prices.
- Provide "healthAssessment": realistic "healthPercentage" (0-100), boolean "isHealthy" (true if >= 65), concise "verdictLabel", 1-sentence "verdictSummary", "keyPositives", "keyConcerns", and general "potentialDiseaseRisks".
- Provide "expiryAndLabelInfo":
  - For packaged food ("labelled_packaged"): distinguish "dateLabelKind": "best_before" vs "use_by" vs "unclear"; compare readable date to ${todayIso}. If unclear, set "expiryDate": null and "expiryStatus": "date_not_visible".
  - For fresh/unlabelled food ("unlabelled_fresh"): set "dateLabelKind": "fresh_unlabelled", "manufacturingDate": null, "expiryDate": null, give practical cooked/storage window in "shelfLifeWindow".
- Keep array sizes compact: identifiedFoods (1-5), vitaminsAndMinerals (4-6), potentialBenefits (2), dietaryLimitations (1), excessiveConsumptionRisks (1-2), bodyImpact (4 organs strictly from brain/heart/liver/stomach/intestines/muscles/bones/skin/kidneys), foodPairings (2), smartAlternatives (2).
- Emit keys cleanly matching:
{"primaryFood":"string","oilGheeLevel":"none"|"light"|"medium"|"rich"|"unknown","identifiedFoods":[{"name":"string","confidence":0,"confidenceLabel":"high"|"medium"|"low","category":"string","visualCues":"string","quantity":1,"householdUnit":"katori","gramsPerUnit":150}],"alternativeIdentifications":["string"],"estimatedServingSize":{"description":"string","gramsEstimate":0,"minGrams":0,"maxGrams":0,"isRoughEstimate":true},"macros":{"calories":{"value":0,"min":0,"max":0,"unit":"kcal","basis":"estimated"},"proteinGrams":{"value":0,"min":0,"max":0,"unit":"g","basis":"estimated"},"carbohydratesGrams":{"value":0,"min":0,"max":0,"unit":"g","basis":"estimated"},"fatGrams":{"value":0,"min":0,"max":0,"unit":"g","basis":"estimated"},"fiberGrams":{"value":0,"min":0,"max":0,"unit":"g","basis":"estimated"},"sodiumMg":{"value":0,"min":0,"max":0,"unit":"mg","basis":"estimated"}},"healthAssessment":{"healthPercentage":0,"isHealthy":true,"verdictLabel":"string","verdictSummary":"string","keyPositives":["string"],"keyConcerns":["string"],"potentialDiseaseRisks":["string"]},"expiryAndLabelInfo":{"labelType":"labelled_packaged"|"unlabelled_fresh","dateLabelKind":"best_before"|"use_by"|"fresh_unlabelled"|"unclear","manufacturingDate":"string"|null,"expiryDate":"string"|null,"expiryStatus":"fresh_safe"|"use_soon"|"expired_or_spoiled"|"estimated_shelf_life"|"date_not_visible","shelfLifeWindow":"string","guidanceNote":"string"},${isPacketScan ? `"packetLabelData":{"isPackagedProduct":true,"brandOrProductName":"string","servingSizeText":"string","servingSizeValue":30,"servingSizeUnit":"g","per100g":{"calories":0,"proteinG":0,"carbsG":0,"sugarG":0,"satFatG":0,"sodiumMg":0},"perServing":{"calories":0,"proteinG":0,"carbsG":0,"sugarG":0,"satFatG":0,"sodiumMg":0},"ingredientsText":"string","dateLabelType":"best_before"|"use_by"|"not_visible","extractedDateText":null,"needsUserConfirmation":true},` : ""}${isMultiAngle ? `"multiAngleScan":{"angleCount":${opts.angleCount},"overallSurfaceCondition":"fresh_uniform"|"minor_blemishes"|"spoilage_detected"|"mixed_ripeness","sideNotes":["string"],"internalSpoilageWarning":"Outer skin check across angles cannot confirm the inside is rot-free; slice and smell before eating."},` : ""}"personalizedInsights":{"summary":"string","fitnessGoalAlignment":"string","allergyAndRestrictionCheck":"string","sportsNutritionNote":"string","deficiencyAwarenessNote":"string","mealTimingSuggestion":"string","disclaimer":"Educational nutritional estimate only — a photo cannot certify food safety or diagnose disease."},"vitaminsAndMinerals":[{"name":"string","amount":0,"unit":"string","percentDailyValueEstimate":null,"roleSummary":"string","basis":"estimated"|"verified_reference"}],"potentialBenefits":[{"title":"string","description":"string","evidenceLevel":"established"|"emerging"|"context_dependent"}],"dietaryLimitations":[{"category":"string","description":"string","relevantProfiles":["string"]}],"excessiveConsumptionRisks":[{"title":"string","description":"string","thresholdContext":"string"}],"suitableMealTimings":{"bestTimings":["string"],"contextNotes":"string","prePostWorkoutNote":"string"},"storageRecommendations":{"roomTemp":"string","refrigeration":"string","freezing":"string","typicalShelfLifeRange":"string","packagingNotes":"string"},"foodSafety":{"generalGuidance":"string","spoilageSigns":["string"],"cannotDetectFromPhoto":["string"],"followUpQuestions":["string"]},"bodyImpact":[{"organId":"brain"|"heart"|"liver"|"stomach"|"intestines"|"muscles"|"bones"|"skin"|"kidneys","organLabel":"string","category":"benefits"|"risks"|"support","headline":"string","explanation":"string","evidenceLevel":"established"|"context_dependent"|"uncertain"}],"foodPairings":[{"pairingName":"string","reason":"string","nutrientSynergy":"string"}],"smartAlternatives":[{"name":"string","reason":"string","calorieDeltaNote":"string","proteinDeltaNote":"string","bestForGoal":"string","budgetTag":"Vegetarian"}],"knowledgeCard":{"title":"string","fact":"string","compoundHighlight":"string","sourceNote":"string"},"scientificExplanation":{"mechanismSummary":"string","dataClassification":{"estimatedFromPhoto":["string"],"generalNutritionEvidence":["string"],"aiPersonalizedSuggestions":["string"]},"uncertaintiesAndLimitations":["string"],"overallConfidence":0,"confidenceRationale":"string"}}`;
}

function isTransientOrUnavailableError(err: unknown): boolean {
  const msg = (err instanceof Error ? err.message : String(err)).toLowerCase();
  return (
    msg.includes("503") ||
    msg.includes("unavailable") ||
    msg.includes("high demand") ||
    msg.includes("404") ||
    msg.includes("not found") ||
    msg.includes("thinking level") ||
    msg.includes("fetch failed") ||
    msg.includes("econnreset") ||
    msg.includes("etimedout") ||
    msg.includes("timeout")
  );
}

function isRateLimitError(err: unknown): boolean {
  const msg = (err instanceof Error ? err.message : String(err)).toLowerCase();
  return msg.includes("429") || msg.includes("quota") || msg.includes("resource_exhausted");
}

function combineAbortSignals(signals: Array<AbortSignal | undefined>): AbortSignal {
  const valid = signals.filter((s): s is AbortSignal => Boolean(s));
  if (valid.length === 1) return valid[0];
  return AbortSignal.any(valid);
}

/**
 * Streams food analysis from Gemini 3.1 Flash Lite (MINIMAL thinking) with automatic
 * failover across 3.5 Flash Lite, 3.5 Flash, and 3.7 Flash on 503/429/404/timeout,
 * plus a non-streaming fallback if needed.
 */
export async function streamFoodAnalysisWithGemini(opts: {
  images?: Array<{ imageBase64: string; mimeType: string; angleLabel?: string }>;
  imageBase64?: string;
  mimeType?: string;
  scanMode?: "standard" | "packet_label" | "produce_360";
  profile: Partial<UserProfile> | null;
  foodCorrection?: string;
  servingGramsCorrection?: number;
  notes?: string;
  language?: "en" | "hi";
  signal?: AbortSignal;
  timeoutMs?: number;
  onProgress?: (event: {
    preview: PartialFoodPreview;
    firstChunkMs: number;
    modelUsed: string;
  }) => void;
}): Promise<{
  analysis: FoodAnalysisResult;
  timings: GeminiTimingMetrics;
}> {
  const ai = getGeminiAI();
  const normalizedImages =
    opts.images && opts.images.length > 0
      ? opts.images
      : opts.imageBase64 && opts.mimeType
        ? [{ imageBase64: opts.imageBase64, mimeType: opts.mimeType, angleLabel: "Angle 1" }]
        : [];
  const hasImage = normalizedImages.length > 0;
  const cacheKey = makeAnalysisCacheKey(opts);
  const cached = analysisResponseCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    opts.onProgress?.({
      preview: {
        primaryFood: cached.analysis.primaryFood,
        identifiedFoods: cached.analysis.identifiedFoods,
        estimatedServingSize: cached.analysis.estimatedServingSize,
        macros: cached.analysis.macros,
        personalizedInsights: cached.analysis.personalizedInsights,
      },
      firstChunkMs: 12,
      modelUsed: `${cached.modelUsed} (cached)`,
    });
    return {
      analysis: cached.analysis,
      timings: {
        geminiStartMs: 0,
        timeToFirstResponseMs: 12,
        geminiCompleteMs: 12,
        jsonParseMs: 0,
        modelUsed: cached.modelUsed,
        attemptCount: 0,
        streamed: false,
      },
    };
  }

  const prompt = buildCompactFoodPrompt({
    ...opts,
    hasImage,
    angleCount: normalizedImages.length,
  });
  const totalBudgetMs = opts.timeoutMs ?? DEFAULT_GEMINI_TIMEOUT_MS;
  const overallStart = Date.now();

  const parts = hasImage
    ? [
        ...normalizedImages.flatMap((img, i) => [
          ...(normalizedImages.length > 1
            ? [{ text: `[Photo ${i + 1}: ${img.angleLabel || `Side ${i + 1}`}]` }]
            : []),
          {
            inlineData: {
              mimeType: img.mimeType,
              data: img.imageBase64,
            },
          },
        ]),
        { text: prompt },
      ]
    : [{ text: prompt }];

  const contents = [
    {
      role: "user" as const,
      parts,
    },
  ];

  // Strict cost-bounded failover: maximum 2 model attempts per scan so transient 503/timeout never multiplies API cost
  const attempts: Array<{
    model: string;
    budgetMs: number;
    useStream: boolean;
    thinkingLevel?: ThinkingLevel;
  }> = [
    { model: PRIMARY_MODEL, budgetMs: 26000, useStream: true, thinkingLevel: ThinkingLevel.MINIMAL },
    { model: SECONDARY_MODEL, budgetMs: 16000, useStream: true, thinkingLevel: ThinkingLevel.MINIMAL },
  ];

  let lastError: unknown = null;
  let attemptCount = 0;

  for (let idx = 0; idx < attempts.length; idx++) {
    if (opts.signal?.aborted) {
      throw new DOMException("Analysis cancelled by user.", "AbortError");
    }

    const { model, budgetMs, useStream, thinkingLevel } = attempts[idx];
    const remainingOverall = totalBudgetMs - (Date.now() - overallStart);
    if (remainingOverall <= 2500) {
      throw new Error("Analysis request timed out before completion.");
    }

    attemptCount++;
    const attemptController = new AbortController();
    const attemptTimeoutMs = Math.min(budgetMs, remainingOverall);
    let firstTokenReceived = false;
    const timer = setTimeout(() => {
      attemptController.abort(
        new Error(
          firstTokenReceived
            ? `Model ${model} timed out after ${attemptTimeoutMs}ms.`
            : `Model ${model} timed out waiting for first token (${attemptTimeoutMs}ms).`
        )
      );
    }, attemptTimeoutMs);

    const mergedSignal = combineAbortSignals([
      opts.signal,
      attemptController.signal,
    ]);

    const tGeminiStart = Date.now();
    let timeToFirstResponseMs: number | null = null;
    let rawText = "";
    let lastPreviewKeySignature = "";
    let streamed = useStream;

    try {
      const baseConfig = {
        responseMimeType: "application/json",
        temperature: 0.2,
        maxOutputTokens: FOOD_ANALYSIS_MAX_OUTPUT_TOKENS,
        ...(thinkingLevel ? { thinkingConfig: { thinkingLevel } } : {}),
        abortSignal: mergedSignal,
      };

      if (useStream) {
        const stream = await ai.models.generateContentStream({
          model,
          contents,
          config: baseConfig,
        });

        for await (const chunk of stream) {
          if (chunk.text) {
            if (!firstTokenReceived) {
              firstTokenReceived = true;
              timeToFirstResponseMs = Date.now() - tGeminiStart;
            }
            rawText += chunk.text;

            if (opts.onProgress && timeToFirstResponseMs !== null) {
              const preview = extractPartialFoodFields(rawText);
              const sig = [
                preview.primaryFood ? "1" : "0",
                preview.macros ? "1" : "0",
                preview.personalizedInsights ? "1" : "0",
              ].join("");
              if (sig !== "000" && sig !== lastPreviewKeySignature) {
                lastPreviewKeySignature = sig;
                opts.onProgress({
                  preview,
                  firstChunkMs: timeToFirstResponseMs,
                  modelUsed: model,
                });
              }
            }
          }
        }
      }

      clearTimeout(timer);

      // Non-streaming path or fallback if stream yielded empty text
      if (!rawText.trim()) {
        streamed = false;
        const fallbackResp = await ai.models.generateContent({
          model,
          contents,
          config: baseConfig,
        });
        rawText = fallbackResp.text ?? "";
        if (timeToFirstResponseMs === null) {
          timeToFirstResponseMs = Date.now() - tGeminiStart;
        }
      }

      const geminiCompleteMs = Date.now() - tGeminiStart;
      if (!rawText.trim()) {
        throw new Error(`Model ${model} returned an empty response.`);
      }

      const tParse0 = Date.now();
      const parsedJson = normalizeFoodAnalysisPayload(extractJsonFromText(rawText));
      const validated = FoodAnalysisSchema.safeParse(parsedJson);
      const jsonParseMs = Date.now() - tParse0;

      if (!validated.success) {
        throw new Error(
          `Invalid structured analysis format from Gemini: ${validated.error.issues[0]?.message ?? "schema mismatch"}`
        );
      }

      if (analysisResponseCache.size >= ANALYSIS_CACHE_MAX_ENTRIES) {
        const oldestKey = analysisResponseCache.keys().next().value;
        if (oldestKey) analysisResponseCache.delete(oldestKey);
      }
      analysisResponseCache.set(cacheKey, {
        expiresAt: Date.now() + ANALYSIS_CACHE_TTL_MS,
        analysis: validated.data,
        modelUsed: model,
      });

      return {
        analysis: validated.data,
        timings: {
          geminiStartMs: tGeminiStart - overallStart,
          timeToFirstResponseMs,
          geminiCompleteMs,
          jsonParseMs,
          modelUsed: model,
          attemptCount,
          streamed,
        },
      };
    } catch (err) {
      clearTimeout(timer);
      lastError = err;

      if (opts.signal?.aborted) {
        throw new DOMException("Analysis cancelled by user.", "AbortError");
      }

      const hasMoreModels = idx < attempts.length - 1;
      if (
        hasMoreModels &&
        (isTransientOrUnavailableError(err) ||
          isRateLimitError(err) ||
          attemptController.signal.aborted)
      ) {
        console.warn(
          `[NutriVision] ${model} failed/timed out after ${Date.now() - tGeminiStart}ms; failing over to ${attempts[idx + 1].model}:`,
          err instanceof Error ? err.message : String(err)
        );
        continue;
      }

      if (attemptController.signal.aborted) {
        lastError = new Error(`Model ${model} timed out after ${Date.now() - tGeminiStart}ms.`);
      }

      throw lastError instanceof Error ? lastError : new Error(String(err));
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error("Food analysis failed after model failover.");
}

async function generateFastWithFallback(
  ai: GoogleGenAI,
  params: Omit<Parameters<GoogleGenAI["models"]["generateContent"]>[0], "model">,
  timeoutMs = 35000
) {
  // Cost-bounded failover: cap fast helper calls to at most 2 model attempts
  const attempts: Array<{
    model: string;
    budgetMs: number;
    thinkingLevel?: ThinkingLevel;
  }> = [
    {
      model: PRIMARY_MODEL,
      budgetMs: Math.min(timeoutMs, 15000),
      thinkingLevel: ThinkingLevel.MINIMAL,
    },
    {
      model: SECONDARY_MODEL,
      budgetMs: Math.min(timeoutMs, 18000),
      thinkingLevel: ThinkingLevel.MINIMAL,
    },
  ];
  let lastError: unknown;

  for (let i = 0; i < attempts.length; i++) {
    const { model, budgetMs, thinkingLevel } = attempts[i];
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(new Error(`${model} timeout`)), budgetMs);
    try {
      const resp = await ai.models.generateContent({
        ...params,
        model,
        config: {
          ...params.config,
          ...(thinkingLevel ? { thinkingConfig: { thinkingLevel } } : {}),
          abortSignal: ctrl.signal,
        },
      });
      clearTimeout(timer);
      return resp;
    } catch (err) {
      clearTimeout(timer);
      lastError = err;
      if (
        i < attempts.length - 1 &&
        (isTransientOrUnavailableError(err) || isRateLimitError(err) || ctrl.signal.aborted)
      ) {
        continue;
      }
      throw err;
    }
  }
  throw lastError;
}

export async function compareFoodsWithGemini(opts: {
  foodA: string;
  foodB: string;
  imageA?: { imageBase64: string; mimeType: string };
  imageB?: { imageBase64: string; mimeType: string };
  profile: Partial<UserProfile> | null;
}): Promise<FoodComparisonResult> {
  const hasImages = Boolean(opts.imageA || opts.imageB);
  const compareKey = `${opts.foodA.trim().toLowerCase()}||${opts.foodB.trim().toLowerCase()}`;
  if (!hasImages) {
    const cachedCmp = comparisonResponseCache.get(compareKey);
    if (cachedCmp && cachedCmp.expiresAt > Date.now()) {
      return cachedCmp.comparison;
    }
  }

  const ai = getGeminiAI();

  const prompt = `Compare two foods or packaged products side by side cleanly (plain English, no hype).
Product/Food A label: "${opts.foodA}" ${opts.imageA ? "(see Image A attached)" : ""}
Product/Food B label: "${opts.foodB}" ${opts.imageB ? "(see Image B attached)" : ""}
Profile: ${summarizeProfileForPrompt(opts.profile)}
Rules:
- Read nutrition labels accurately if packet photos are attached!
- Provide BOTH per actual serving ("calories","proteinGrams","sugarGrams","sodiumMg") AND per 100g equal quantity ("per100g") so shoppers can compare fairly.
- Explain real TRADE-OFFS in "tradeOffSummary" (e.g., "Product A has lower sugar per serving, while Product B has lower sodium per 100 g") instead of declaring one universally healthier!
- Never diagnose or claim disease cures.
Return ONLY valid JSON:
{"foodA":{"name":"string","servingDescription":"string","servingGrams":30,"calories":0,"proteinGrams":0,"carbohydratesGrams":0,"fatGrams":0,"fiberGrams":0,"sugarGrams":0,"sodiumMg":0,"per100g":{"calories":0,"proteinGrams":0,"sugarGrams":0,"sodiumMg":0,"fatGrams":0,"fiberGrams":0},"ingredientsSummary":"string","keyNutrients":["string"],"potentialBenefits":["string"],"dietaryLimitations":["string"]},"foodB":{"name":"string","servingDescription":"string","servingGrams":30,"calories":0,"proteinGrams":0,"carbohydratesGrams":0,"fatGrams":0,"fiberGrams":0,"sugarGrams":0,"sodiumMg":0,"per100g":{"calories":0,"proteinGrams":0,"sugarGrams":0,"sodiumMg":0,"fatGrams":0,"fiberGrams":0},"ingredientsSummary":"string","keyNutrients":["string"],"potentialBenefits":["string"],"dietaryLimitations":["string"]},"goalMatch":{"winner":"foodA"|"foodB"|"balanced","goalLabel":"string","rationale":"string","combinationTip":"string"},"tradeOffSummary":["string"],"uncertaintyNote":"string"}`;

  const parts: Array<
    { text: string } | { inlineData: { mimeType: string; data: string } }
  > = [];
  if (opts.imageA) {
    parts.push({ text: "[Product Packet Image A]" });
    parts.push({
      inlineData: { mimeType: opts.imageA.mimeType, data: opts.imageA.imageBase64 },
    });
  }
  if (opts.imageB) {
    parts.push({ text: "[Product Packet Image B]" });
    parts.push({
      inlineData: { mimeType: opts.imageB.mimeType, data: opts.imageB.imageBase64 },
    });
  }
  parts.push({ text: prompt });

  const response = await generateFastWithFallback(ai, {
    contents: [{ role: "user", parts }],
    config: {
      responseMimeType: "application/json",
      temperature: 0.2,
      maxOutputTokens: 1300,
    },
  });

  const text = response.text;
  if (!text) {
    throw new Error("Empty response from Gemini comparison.");
  }

  const parsed = FoodComparisonSchema.safeParse(extractJsonFromText(text));
  if (!parsed.success) {
    throw new Error("Invalid comparison format returned by Gemini.");
  }

  if (!hasImages) {
    comparisonResponseCache.set(compareKey, {
      expiresAt: Date.now() + ANALYSIS_CACHE_TTL_MS,
      comparison: parsed.data,
    });
  }

  return parsed.data;
}

export async function generateFoodChatReply(opts: {
  message: string;
  history: Array<{ role: "user" | "assistant"; content: string }>;
  profile: Partial<UserProfile> | null;
  selectedAnalysis: FoodAnalysisResult | null;
  language?: "en" | "hi";
}): Promise<string> {
  const ai = getGeminiAI();

  const langGuide =
    opts.language === "hi"
      ? "- Reply in simple, clear everyday Hindi (Devanagari script) using short bullets (under 120 words total unless asked for more)."
      : "- Reply in clear, friendly plain English using short bullets (under 120 words total unless asked for more).";

  const systemInstruction = `You are NutriVision AI's Nutrition & Food Safety Guide.
Rules:
${langGuide}
- Focus strictly on nutrition, meal balance, portions, pairings, alternatives, sports fueling, and food safety.
- NEVER diagnose diseases, prescribe medications, or claim foods cure/treat/prevent disease.
Profile: ${summarizeProfileForPrompt(opts.profile)}
Selected Meal: ${
    opts.selectedAnalysis
      ? JSON.stringify({
          primaryFood: opts.selectedAnalysis.primaryFood,
          serving: opts.selectedAnalysis.estimatedServingSize.description,
          macros: opts.selectedAnalysis.macros,
          safety: opts.selectedAnalysis.foodSafety.generalGuidance,
        })
      : "None selected."
  }`;

  const contents = [
    ...opts.history.slice(-6).map((h) => ({
      role: h.role === "assistant" ? ("model" as const) : ("user" as const),
      parts: [{ text: h.content }],
    })),
    {
      role: "user" as const,
      parts: [{ text: opts.message }],
    },
  ];

  const response = await generateFastWithFallback(ai, {
    contents,
    config: {
      systemInstruction,
      temperature: 0.3,
      maxOutputTokens: 650,
    },
  });

  return (
    response.text?.trim() ||
    "I could not generate a response right now. Please try asking again."
  );
}
