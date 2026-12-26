import type {
  ExpiryAndLabelInfo,
  FoodAnalysisResult,
  HealthAssessment,
  OrganId,
  UserProfile,
} from "@/types/nutrition";

/**
 * Scales an analysis proportionally when the user corrects the estimated serving grams.
 */
export function scaleAnalysisByGrams(
  analysis: FoodAnalysisResult,
  newGrams: number
): FoodAnalysisResult {
  const baseGrams = analysis.estimatedServingSize.gramsEstimate || 100;
  if (newGrams <= 0 || Math.abs(newGrams - baseGrams) < 0.5) {
    return analysis;
  }
  const factor = newGrams / baseGrams;
  const round1 = (n: number) => Math.round(n * factor * 10) / 10;
  const round0 = (n: number) => Math.round(n * factor);

  const scaleEstimate = (
    est: FoodAnalysisResult["macros"]["calories"],
    decimals = 1
  ) => ({
    ...est,
    value: decimals === 0 ? round0(est.value) : round1(est.value),
    min: decimals === 0 ? round0(est.min) : round1(est.min),
    max: decimals === 0 ? round0(est.max) : round1(est.max),
  });

  return {
    ...analysis,
    estimatedServingSize: {
      ...analysis.estimatedServingSize,
      gramsEstimate: Math.round(newGrams),
      minGrams: Math.round(analysis.estimatedServingSize.minGrams * factor),
      maxGrams: Math.round(analysis.estimatedServingSize.maxGrams * factor),
      description: `${Math.round(newGrams)} g (user-adjusted serving)`,
    },
    macros: {
      calories: scaleEstimate(analysis.macros.calories, 0),
      proteinGrams: scaleEstimate(analysis.macros.proteinGrams, 1),
      carbohydratesGrams: scaleEstimate(analysis.macros.carbohydratesGrams, 1),
      fatGrams: scaleEstimate(analysis.macros.fatGrams, 1),
      fiberGrams: scaleEstimate(analysis.macros.fiberGrams, 1),
      sugarGrams: analysis.macros.sugarGrams
        ? scaleEstimate(analysis.macros.sugarGrams, 1)
        : undefined,
      saturatedFatGrams: analysis.macros.saturatedFatGrams
        ? scaleEstimate(analysis.macros.saturatedFatGrams, 1)
        : undefined,
      sodiumMg: analysis.macros.sodiumMg
        ? scaleEstimate(analysis.macros.sodiumMg, 0)
        : undefined,
    },
    vitaminsAndMinerals: analysis.vitaminsAndMinerals.map((vm) => ({
      ...vm,
      amount: round1(vm.amount),
      percentDailyValueEstimate:
        vm.percentDailyValueEstimate !== null
          ? Math.round(vm.percentDailyValueEstimate * factor)
          : null,
    })),
  };
}

/**
 * Computes educational daily nutrition targets from user metrics (Mifflin-St Jeor heuristic).
 */
export function calculateSuggestedTargets(profile: Partial<UserProfile>) {
  const weight = profile.weight_kg || 70;
  const height = profile.height_cm || 170;
  const age = profile.age || 30;
  const genderOffset =
    profile.gender?.toLowerCase() === "female"
      ? -161
      : profile.gender?.toLowerCase() === "male"
        ? 5
        : -78;

  const bmr = 10 * weight + 6.25 * height - 5 * age + genderOffset;

  const activityMultiplierMap: Record<string, number> = {
    sedentary: 1.2,
    light: 1.375,
    moderate: 1.55,
    active: 1.725,
    very_active: 1.9,
  };
  const multiplier =
    activityMultiplierMap[profile.activity_level || "moderate"] ?? 1.55;
  let calories = Math.round(bmr * multiplier);

  if (profile.fitness_goal === "weight_loss") calories = Math.max(1300, calories - 400);
  if (profile.fitness_goal === "muscle_gain") calories += 300;

  const proteinPerKg =
    profile.fitness_goal === "muscle_gain"
      ? 1.9
      : profile.fitness_goal === "weight_loss"
        ? 1.8
        : 1.4;
  const daily_protein_target = Math.round(weight * proteinPerKg);
  const daily_fat_target = Math.round((calories * 0.28) / 9);
  const remainingCals = Math.max(
    400,
    calories - daily_protein_target * 4 - daily_fat_target * 9
  );
  const daily_carbs_target = Math.round(remainingCals / 4);
  const daily_fiber_target = Math.round((calories / 1000) * 14);

  return {
    daily_calorie_target: calories,
    daily_protein_target,
    daily_carbs_target,
    daily_fat_target,
    daily_fiber_target,
  };
}

/**
 * Formats an analysis into a clean downloadable Markdown report.
 */
export function buildAnalysisReportMarkdown(
  analysis: FoodAnalysisResult,
  isDemo = false
): string {
  const lines = [
    `# NutriVision AI — Food Intelligence Report${isDemo ? " (Demo Mode)" : ""}`,
    `Generated: ${new Date().toISOString()}`,
    "",
    `## Identified Food: ${analysis.primaryFood}`,
    `- **Estimated Serving:** ${analysis.estimatedServingSize.description} (${analysis.estimatedServingSize.minGrams}–${analysis.estimatedServingSize.maxGrams} g)`,
    `- **Overall Confidence:** ${analysis.scientificExplanation.overallConfidence}%`,
    `- **Alternative Possibilities:** ${analysis.alternativeIdentifications.join(", ") || "None"}`,
    "",
    "## Estimated Nutritional Breakdown (Visual Estimate)",
    `- **Calories:** ${analysis.macros.calories.value} kcal (range ${analysis.macros.calories.min}–${analysis.macros.calories.max})`,
    `- **Protein:** ${analysis.macros.proteinGrams.value} g`,
    `- **Carbohydrates:** ${analysis.macros.carbohydratesGrams.value} g`,
    `- **Fats:** ${analysis.macros.fatGrams.value} g`,
    `- **Fiber:** ${analysis.macros.fiberGrams.value} g`,
    "",
    "## Key Vitamins & Minerals",
    ...analysis.vitaminsAndMinerals.map(
      (v) =>
        `- **${v.name}:** ${v.amount} ${v.unit}${v.percentDailyValueEstimate !== null ? ` (~${v.percentDailyValueEstimate}% DV)` : ""} — ${v.roleSummary}`
    ),
    "",
    "## Potential Nutritional Benefits",
    ...analysis.potentialBenefits.map(
      (b) => `- **${b.title}** [${b.evidenceLevel}]: ${b.description}`
    ),
    "",
    "## Dietary Limitations & Excessive Consumption Risks",
    ...analysis.dietaryLimitations.map(
      (l) => `- **${l.category}:** ${l.description}`
    ),
    ...analysis.excessiveConsumptionRisks.map(
      (r) => `- **${r.title}:** ${r.description} (${r.thresholdContext})`
    ),
    "",
    "## Personalized Fitness & Nutrition Insights",
    `- **Summary:** ${analysis.personalizedInsights.summary}`,
    `- **Fitness Goal Alignment:** ${analysis.personalizedInsights.fitnessGoalAlignment}`,
    `- **Allergy & Restriction Check:** ${analysis.personalizedInsights.allergyAndRestrictionCheck}`,
    `- **Meal Timing:** ${analysis.personalizedInsights.mealTimingSuggestion}`,
    "",
    "## Food Storage & Safety Guidance",
    `- **Refrigeration:** ${analysis.storageRecommendations.refrigeration}`,
    `- **Typical Shelf Life:** ${analysis.storageRecommendations.typicalShelfLifeRange}`,
    `- **Spoilage Signs:** ${analysis.foodSafety.spoilageSigns.join("; ")}`,
    `- **Cannot Detect From Photo:** ${analysis.foodSafety.cannotDetectFromPhoto.join("; ")}`,
    "",
    "## Scientific Limitations & Disclaimer",
    ...analysis.scientificExplanation.uncertaintiesAndLimitations.map(
      (u) => `- ${u}`
    ),
    "",
    `> **Disclaimer:** ${analysis.personalizedInsights.disclaimer}`,
  ];
  return lines.join("\n");
}

export const HEALTH_SCORE_RULES_SUMMARY =
  "Transparent score formula (start 62): +protein density (max +18), +fiber density (max +14), +micronutrient diversity (+6), minus added sugar >18g (max -18), saturated fat >10g (max -12), sodium >950mg (max -14), and very heavy fat+kcal (-6). Photos <40% confidence return Insufficient Information.";

function deriveNutrientConsiderations(analysis: FoodAnalysisResult): string[] {
  const sugar = analysis.macros.sugarGrams?.value ?? 0;
  const satFat = analysis.macros.saturatedFatGrams?.value ?? 0;
  const sodium = analysis.macros.sodiumMg?.value ?? 0;
  const carbs = analysis.macros.carbohydratesGrams.value;
  const notes: string[] = [];

  if (sugar > 15 || carbs > 65) {
    notes.push(
      "Higher simple carbohydrate / sugar load digests rapidly; pairing with dal, curd, or fiber helps smooth energy."
    );
  }
  if (sodium > 650) {
    notes.push(
      "Elevated sodium level (~" +
        Math.round(sodium) +
        " mg) — balance with potassium-rich fruit/vegetables and plain water through the day."
    );
  }
  if (satFat > 8) {
    notes.push(
      "Richer saturated fat content — best balanced with lighter, minimally oiled meals later in the day."
    );
  }
  for (const r of analysis.excessiveConsumptionRisks.slice(0, 2)) {
    const line = `${r.title}: ${r.description}`;
    if (!notes.some((n) => n.toLowerCase().includes(r.title.toLowerCase()))) {
      notes.push(line);
    }
  }
  for (const l of analysis.dietaryLimitations.slice(0, 1)) {
    const line = `${l.category}: ${l.description}`;
    if (!notes.some((n) => n.toLowerCase().includes(l.category.toLowerCase()))) {
      notes.push(line);
    }
  }
  if (notes.length === 0) {
    notes.push(
      "Balanced macronutrient proportions for an occasional or everyday serving; store perishables below 4°C if saving leftovers."
    );
  }
  return notes.slice(0, 3);
}

/**
 * Resolves a transparent 0-100 Score + Nutrient Verdict, or "Insufficient Information"
 * when confidence is low (<40%) rather than presenting false precision.
 */
export function resolveHealthAssessment(
  analysis: FoodAnalysisResult
): HealthAssessment {
  const confidence = analysis.scientificExplanation?.overallConfidence ?? 70;
  if (confidence < 40) {
    return {
      healthPercentage: 0,
      isHealthy: false,
      verdictLabel: "Insufficient Information",
      verdictSummary:
        "Image or dish details are too unclear (<40% confidence) to score reliably. Add a clearer photo or edit the items.",
      keyPositives: ["Waiting for clearer dish details or label confirmation"],
      keyConcerns: ["Low visual confidence — portion & ingredients uncertain"],
      potentialDiseaseRisks: [
        "Use Edit Portions or Packet Label Confirmation before logging this entry.",
      ],
    };
  }

  const fallbackNotes = deriveNutrientConsiderations(analysis);

  if (analysis.healthAssessment) {
    const existing = analysis.healthAssessment;
    return {
      ...existing,
      potentialDiseaseRisks:
        existing.potentialDiseaseRisks && existing.potentialDiseaseRisks.length > 0
          ? existing.potentialDiseaseRisks
          : fallbackNotes,
    };
  }

  const kcal = Math.max(1, analysis.macros.calories.value);
  const protein = analysis.macros.proteinGrams.value;
  const fiber = analysis.macros.fiberGrams.value;
  const fat = analysis.macros.fatGrams.value;
  const sugar = analysis.macros.sugarGrams?.value ?? 0;
  const satFat = analysis.macros.saturatedFatGrams?.value ?? 0;
  const sodium = analysis.macros.sodiumMg?.value ?? 0;

  let score = 62;
  const proteinPer100 = (protein / kcal) * 100;
  const fiberPer100 = (fiber / kcal) * 100;
  score += Math.min(18, Math.round(proteinPer100 * 3));
  score += Math.min(14, Math.round(fiberPer100 * 6));
  if (analysis.vitaminsAndMinerals.length >= 4) score += 6;
  if (sugar > 18) score -= Math.min(18, Math.round((sugar - 18) * 0.7));
  if (satFat > 10) score -= Math.min(12, Math.round((satFat - 10) * 1.1));
  if (sodium > 950) score -= Math.min(14, Math.round((sodium - 950) / 85));
  if (fat > 35 && kcal > 750) score -= 6;

  const pct = Math.max(15, Math.min(98, Math.round(score)));
  const isHealthy = pct >= 65;
  const verdictLabel =
    pct >= 82
      ? "Balanced Nutrient Profile"
      : pct >= 65
        ? "Moderate & Balanced"
        : pct >= 48
          ? "Higher Sugar/Sodium — Balance Portion"
          : "Indulgent / High Density";

  const positives: string[] = [];
  const concerns: string[] = [];
  if (protein >= 15) positives.push(`${Math.round(protein)}g quality protein`);
  if (fiber >= 5) positives.push(`${Math.round(fiber)}g dietary fiber`);
  if (analysis.vitaminsAndMinerals.length > 0) {
    positives.push(`Source of ${analysis.vitaminsAndMinerals[0].name}`);
  }
  if (sodium > 800) concerns.push(`Elevated sodium (~${Math.round(sodium)} mg)`);
  if (sugar > 15) concerns.push(`Higher sugar (~${Math.round(sugar)} g)`);
  if (satFat > 8) concerns.push(`Richer saturated fat (~${Math.round(satFat)} g)`);

  const verdictSummary = isHealthy
    ? `${pct}% score — balanced meal offering ${positives.slice(0, 2).join(" and ") || "steady energy & nutrients"}.`
    : `${pct}% score — best paired with fiber/protein or enjoyed occasionally${concerns.length ? ` due to ${concerns.join(" and ").toLowerCase()}` : ""}.`;

  return {
    healthPercentage: pct,
    isHealthy,
    verdictLabel,
    verdictSummary,
    keyPositives: positives,
    keyConcerns: concerns,
    potentialDiseaseRisks: fallbackNotes,
  };
}

/**
 * Resolves Labelled MFG/EXP metadata or Fresh/Unlabelled shelf-life windows.
 */
export function resolveExpiryAndLabelInfo(
  analysis: FoodAnalysisResult
): ExpiryAndLabelInfo {
  if (analysis.expiryAndLabelInfo) {
    return analysis.expiryAndLabelInfo;
  }

  const pkgText = `${analysis.storageRecommendations.packagingNotes} ${analysis.primaryFood}`.toLowerCase();
  const looksPackaged =
    /packet|bottle|can|carton|jar|box|wrapped|sealed|packaged|labelled|label|bar|chips|biscuit|soda|cereal/.test(
      pkgText
    );

  return {
    labelType: looksPackaged ? "labelled_packaged" : "unlabelled_fresh",
    manufacturingDate: looksPackaged ? "Check Mfg/Packed stamp" : "Freshly Cooked",
    expiryDate: looksPackaged
      ? "Check Best Before stamp"
      : `Eat fresh • ${analysis.storageRecommendations.typicalShelfLifeRange}`,
    expiryStatus: looksPackaged ? "date_not_visible" : "estimated_shelf_life",
    shelfLifeWindow: analysis.storageRecommendations.typicalShelfLifeRange,
    guidanceNote: looksPackaged
      ? "Look for the Mfg & Expiry / Best Before date printed on the packet before eating."
      : `Fresh home/restaurant food: eat within 2 hrs at room temp (${analysis.storageRecommendations.typicalShelfLifeRange} if refrigerated cleanly).`,
  };
}

/**
 * Computes per-organ benefit vs. risk tones from bodyImpact items without letting
 * benefit entries overwrite an identified risk on the same organ.
 */
export function computeOrganTonesFromItems(
  items: FoodAnalysisResult["bodyImpact"]
): Record<OrganId, "risk" | "benefit" | "neutral"> {
  const map: Record<OrganId, "risk" | "benefit" | "neutral"> = {
    muscles: "neutral",
    heart: "neutral",
    brain: "neutral",
    liver: "neutral",
    stomach: "neutral",
    intestines: "neutral",
    kidneys: "neutral",
    bones: "neutral",
    skin: "neutral",
  };
  for (const item of items) {
    if (item.category === "risks") {
      map[item.organId] = "risk";
    } else if (map[item.organId] === "neutral") {
      map[item.organId] = "benefit";
    }
  }
  return map;
}

/**
 * Enriches organ benefit/risk tones using macros, sodium, sugar, saturated fat,
 * and health verdict so both helpful (green) and harmful (red) organs highlight accurately.
 */
export function computeOrganImpactTones(
  analysis: FoodAnalysisResult
): Record<OrganId, "risk" | "benefit" | "neutral"> {
  const map = computeOrganTonesFromItems(analysis.bodyImpact);
  const health = resolveHealthAssessment(analysis);
  const sodium = analysis.macros.sodiumMg?.value ?? 0;
  const sugar = analysis.macros.sugarGrams?.value ?? 0;
  const satFat = analysis.macros.saturatedFatGrams?.value ?? 0;
  const fat = analysis.macros.fatGrams.value;
  const protein = analysis.macros.proteinGrams.value;
  const fiber = analysis.macros.fiberGrams.value;

  const riskText = [
    ...(health.potentialDiseaseRisks ?? []),
    ...analysis.excessiveConsumptionRisks.map((r) => `${r.title} ${r.description}`),
    ...analysis.dietaryLimitations.map((l) => `${l.category} ${l.description}`),
  ]
    .join(" ")
    .toLowerCase();

  if (sodium > 900 || /blood pressure|hypertension|kidney/.test(riskText)) {
    map.kidneys = "risk";
    if (sodium > 1050 || /heart|hypertension|cardiovascular/.test(riskText)) {
      map.heart = "risk";
    }
  }
  if (
    satFat > 8 ||
    (!health.isHealthy && fat > 26) ||
    /cholesterol|heart strain|saturated fat/.test(riskText)
  ) {
    map.heart = "risk";
  }
  if (sugar > 18 || /diabetes|blood sugar|glycemic|fatty liver|fructose/.test(riskText)) {
    map.liver = "risk";
    if (!health.isHealthy || sugar > 24) {
      map.intestines = "risk";
    }
  }
  if (
    !health.isHealthy &&
    /bloat|indigestion|acid|reflux|lactose|stomach|gut|heavy|fried|oily|spicy/.test(riskText)
  ) {
    map.stomach = "risk";
    if (/bloat|lactose|gut|bowel|diarrhea|constipat/.test(riskText)) {
      map.intestines = "risk";
    }
  }
  if (!health.isHealthy && !Object.values(map).includes("risk")) {
    map.stomach = "risk";
    map.heart = "risk";
  }

  if (protein >= 14 && map.muscles === "neutral") map.muscles = "benefit";
  if (fiber >= 5 && map.intestines === "neutral") map.intestines = "benefit";

  return map;
}
