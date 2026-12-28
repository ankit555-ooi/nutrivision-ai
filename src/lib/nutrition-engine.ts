import type { FoodAnalysisResult } from "@/types/nutrition";

const DEFAULT_DB_VERSION = "IFCT-2017 / NIN-USDA v1.0";

/**
 * Single Central NutriVision Nutrition & Provenance Engine.
 * Standardizes energy math across all meal cards, portion corrections, and Food DNA reports
 * using textbook 4/4/9 Atwater factors:
 *   Calories (kcal) = round(4 * proteinGrams + 4 * totalCarbohydratesGrams + 9 * fatGrams)
 */
export const ENERGY_FORMULA_LABEL =
  "Standard 4/4/9 Atwater Factors: (4 × Protein g) + (4 × Carbs g) + (9 × Fat g)";

export interface MacroEnergyAudit {
  reportedCalories: number;
  atwaterCalories: number;
  proteinKcal: number;
  carbsKcal: number;
  fatKcal: number;
  discrepancyKcal: number;
  isAligned: boolean;
  explanation: string;
}

export function computeConsistentAtwaterKcal(opts: {
  proteinG: number;
  carbsG: number;
  fatG: number;
}): number {
  const p = Math.max(0, opts.proteinG);
  const c = Math.max(0, opts.carbsG);
  const f = Math.max(0, opts.fatG);
  return Math.max(0, Math.round(p * 4 + c * 4 + f * 9));
}

export function auditMacroEnergyConsistency(
  analysis: FoodAnalysisResult
): MacroEnergyAudit {
  const p = analysis.macros.proteinGrams.value;
  const c = analysis.macros.carbohydratesGrams.value;
  const f = analysis.macros.fatGrams.value;
  const reportedCalories = Math.round(analysis.macros.calories.value);
  const proteinKcal = Math.round(p * 4);
  const carbsKcal = Math.round(c * 4);
  const fatKcal = Math.round(f * 9);
  const atwaterCalories = computeConsistentAtwaterKcal({
    proteinG: p,
    carbsG: c,
    fatG: f,
  });
  const discrepancyKcal = reportedCalories - atwaterCalories;
  const isAligned = Math.abs(discrepancyKcal) <= 5;

  const explanation = isAligned
    ? `Matches ${ENERGY_FORMULA_LABEL} (${proteinKcal} + ${carbsKcal} + ${fatKcal} = ${atwaterCalories} kcal).`
    : `Reported ${reportedCalories} kcal vs. 4/4/9 sum ${atwaterCalories} kcal (${discrepancyKcal > 0 ? "+" : ""}${discrepancyKcal} kcal variance from item rounding or non-starch fiber energy).`;

  return {
    reportedCalories,
    atwaterCalories,
    proteinKcal,
    carbsKcal,
    fatKcal,
    discrepancyKcal,
    isAligned,
    explanation,
  };
}

/**
 * Prevents uncalibrated high AI self-confidence (e.g. "95% confidence" from a single photo)
 * from masquerading as lab-grade measurement certainty.
 */
export function calibrateVisualConfidence(
  rawConfidence: number,
  opts?: { hasDbMatch?: boolean; isUserCorrected?: boolean }
): { score: number; note: string } {
  const clean = Math.max(0, Math.min(100, Math.round(rawConfidence || 0)));
  if (opts?.isUserCorrected && opts?.hasDbMatch) {
    return {
      score: Math.min(92, clean),
      note: "High confidence (user-corrected portions paired with IFCT-2017 DB values; home recipe variance still applies).",
    };
  }
  const capped = Math.min(85, clean);
  return {
    score: capped,
    note: "Visual estimate capped at ≤85% because hidden cooking oil, moisture, and bowl depth cannot be measured from a single photo.",
  };
}

export interface ProvenanceSummary {
  foodIdentification: {
    sourceLabel: string;
    detail: string;
  };
  servingSize: {
    sourceLabel: string;
    detail: string;
  };
  foodComposition: {
    sourceLabel: string;
    detail: string;
  };
  finalCalculation: {
    sourceLabel: string;
    detail: string;
  };
  confidenceCalibration: {
    score: number;
    note: string;
  };
}

export function buildTrustProvenanceSummary(
  analysis: FoodAnalysisResult,
  opts?: { isDemoSample?: boolean }
): ProvenanceSummary {
  const hasDbLinkedItem = analysis.identifiedFoods.some((f) => Boolean(f.dbFoodId));
  const hasPacketLabel = Boolean(analysis.packetLabelData?.isPackagedProduct);
  const macroBasis = analysis.macros.calories.basis;
  const audit = auditMacroEnergyConsistency(analysis);
  const calibrated = calibrateVisualConfidence(
    analysis.scientificExplanation.overallConfidence,
    {
      hasDbMatch: hasDbLinkedItem || macroBasis === "verified_reference",
      isUserCorrected: !analysis.estimatedServingSize.isRoughEstimate,
    }
  );

  const foodIdentification = opts?.isDemoSample
    ? {
        sourceLabel: "Curated Indian Exhibition Sample",
        detail: `Pre-inspected reference platter (${analysis.identifiedFoods.length} items) used for demonstration.`,
      }
    : hasPacketLabel
      ? {
          sourceLabel:
            analysis.packetLabelData?.needsUserConfirmation === false
              ? "User-Confirmed FSSAI Packet"
              : "OCR Label Extraction (Review Recommended)",
          detail: analysis.packetLabelData?.brandOrProductName || analysis.primaryFood,
        }
      : {
          sourceLabel: "AI Visual / Dish Text Estimate",
          detail: `${analysis.identifiedFoods.length} dish component(s) identified from plate/description.`,
        };

  const servingSize = hasPacketLabel
    ? {
        sourceLabel:
          analysis.packetLabelData?.needsUserConfirmation === false
            ? "User-Confirmed Label Serving"
            : "Extracted Packet Serving",
        detail: analysis.estimatedServingSize.description,
      }
    : analysis.estimatedServingSize.isRoughEstimate
      ? {
          sourceLabel: "AI Visual Portion Estimate",
          detail: `${analysis.estimatedServingSize.gramsEstimate} g (expected range ${analysis.estimatedServingSize.minGrams}–${analysis.estimatedServingSize.maxGrams} g).`,
        }
      : {
          sourceLabel: "User-Corrected Household Portions",
          detail: `${analysis.estimatedServingSize.description} (~${analysis.estimatedServingSize.gramsEstimate} g cooked weight).`,
        };

  const foodComposition =
    hasPacketLabel
      ? {
          sourceLabel: "Declared Nutrition Panel (FSSAI)",
          detail:
            "Values come from packet macros; unprinted micronutrients are left blank rather than invented.",
        }
      : macroBasis === "verified_reference" || hasDbLinkedItem
        ? {
            sourceLabel: `Database-Derived (${analysis.nutritionDbVersion || DEFAULT_DB_VERSION})`,
            detail:
              "Per-100g cooked Indian composition tables paired with item quantities.",
          }
        : {
            sourceLabel: "AI-Estimated Recipe Profile",
            detail:
              "Estimated from Indian dish nutrition norms; verify hidden oil/ghee using Edit Thali for DB recalculation.",
          };

  return {
    foodIdentification,
    servingSize,
    foodComposition,
    finalCalculation: {
      sourceLabel: "Deterministic Ingredient & Atwater 4/4/9 Math",
      detail: audit.explanation,
    },
    confidenceCalibration: calibrated,
  };
}
