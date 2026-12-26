import { z } from "zod";

export const FITNESS_GOALS = [
  "muscle_gain",
  "weight_loss",
  "maintenance",
  "general_fitness",
] as const;

export const ACTIVITY_LEVELS = [
  "sedentary",
  "light",
  "moderate",
  "active",
  "very_active",
] as const;

export const MEAL_TYPES = [
  "breakfast",
  "lunch",
  "dinner",
  "snack",
  "pre_workout",
  "post_workout",
  "unspecified",
] as const;

export const ORGAN_IDS = [
  "brain",
  "heart",
  "liver",
  "stomach",
  "intestines",
  "muscles",
  "bones",
  "skin",
  "kidneys",
] as const;

export type FitnessGoal = (typeof FITNESS_GOALS)[number];
export type ActivityLevel = (typeof ACTIVITY_LEVELS)[number];
export type MealType = (typeof MEAL_TYPES)[number];
export type OrganId = (typeof ORGAN_IDS)[number];

export const FITNESS_GOAL_LABELS: Record<FitnessGoal, string> = {
  muscle_gain: "Muscle Gain",
  weight_loss: "Weight Loss",
  maintenance: "Maintenance",
  general_fitness: "General Fitness",
};

export const ACTIVITY_LEVEL_LABELS: Record<ActivityLevel, string> = {
  sedentary: "Sedentary (Desk / Minimal Exercise)",
  light: "Light (1–2 workouts/week)",
  moderate: "Moderate (3–4 workouts/week)",
  active: "Active (5–6 workouts/week)",
  very_active: "Very Active (Athlete / Daily Intense)",
};

export const UserProfileSchema = z.object({
  id: z.string().optional(),
  full_name: z.string().max(120).default(""),
  age: z.number().int().min(13).max(120).nullable().optional(),
  height_cm: z.number().min(50).max(280).nullable().optional(),
  weight_kg: z.number().min(20).max(400).nullable().optional(),
  gender: z.string().max(40).nullable().optional(),
  activity_level: z.enum(ACTIVITY_LEVELS).default("moderate"),
  sports_category: z.string().max(100).default(""),
  fitness_goal: z.enum(FITNESS_GOALS).default("general_fitness"),
  dietary_preferences: z.array(z.string()).default([]),
  food_allergies: z.array(z.string()).default([]),
  dietary_restrictions: z.array(z.string()).default([]),
  additional_notes: z.string().max(1500).default(""),
  daily_calorie_target: z.number().int().min(800).max(6000).default(2100),
  daily_protein_target: z.number().int().min(20).max(400).default(120),
  daily_carbs_target: z.number().int().min(20).max(800).default(240),
  daily_fat_target: z.number().int().min(15).max(300).default(70),
  daily_fiber_target: z.number().int().min(5).max(120).default(30),
});

export type UserProfile = z.infer<typeof UserProfileSchema>;

export const NutrientEstimateSchema = z.object({
  value: z.number().min(0),
  min: z.number().min(0),
  max: z.number().min(0),
  unit: z.string(),
  basis: z.enum(["estimated", "verified_reference"]).default("estimated"),
});

export type NutrientEstimate = z.infer<typeof NutrientEstimateSchema>;

export const HealthAssessmentSchema = z.object({
  healthPercentage: z.number().min(0).max(100),
  isHealthy: z.boolean(),
  verdictLabel: z.string(),
  verdictSummary: z.string(),
  keyPositives: z.array(z.string()).default([]),
  keyConcerns: z.array(z.string()).default([]),
  potentialDiseaseRisks: z.array(z.string()).default([]),
});

export type HealthAssessment = z.infer<typeof HealthAssessmentSchema>;

export const ExpiryAndLabelInfoSchema = z.object({
  labelType: z.enum(["labelled_packaged", "unlabelled_fresh"]),
  dateLabelKind: z
    .enum(["best_before", "use_by", "fresh_unlabelled", "unclear"])
    .optional(),
  manufacturingDate: z.string().nullable().default(null),
  expiryDate: z.string().nullable().default(null),
  expiryStatus: z.enum([
    "fresh_safe",
    "use_soon",
    "expired_or_spoiled",
    "estimated_shelf_life",
    "date_not_visible",
  ]),
  shelfLifeWindow: z.string(),
  guidanceNote: z.string(),
});

export const PacketNutritionColumnSchema = z.object({
  calories: z.number().min(0).nullable().default(null),
  proteinG: z.number().min(0).nullable().default(null),
  carbsG: z.number().min(0).nullable().default(null),
  sugarG: z.number().min(0).nullable().default(null),
  satFatG: z.number().min(0).nullable().default(null),
  sodiumMg: z.number().min(0).nullable().default(null),
});

export const PacketLabelDataSchema = z.object({
  isPackagedProduct: z.boolean().default(false),
  brandOrProductName: z.string().default(""),
  servingSizeText: z.string().default(""),
  servingSizeValue: z.number().min(0).nullable().default(null),
  servingSizeUnit: z.enum(["g", "ml", "piece", "pack"]).default("g"),
  per100g: PacketNutritionColumnSchema.optional(),
  perServing: PacketNutritionColumnSchema.optional(),
  ingredientsText: z.string().default(""),
  dateLabelType: z
    .enum(["best_before", "use_by", "not_visible"])
    .default("not_visible"),
  extractedDateText: z.string().nullable().default(null),
  needsUserConfirmation: z.boolean().default(true),
});

export type PacketLabelData = z.infer<typeof PacketLabelDataSchema>;

export type ExpiryAndLabelInfo = z.infer<typeof ExpiryAndLabelInfoSchema>;

export const FoodAnalysisSchema = z.object({
  identifiedFoods: z
    .array(
      z.object({
        name: z.string(),
        confidence: z.number().min(0).max(100),
        confidenceLabel: z.enum(["high", "medium", "low"]),
        category: z.string(),
        visualCues: z.string(),
        quantity: z.number().min(0).optional(),
        householdUnit: z.string().optional(),
        gramsPerUnit: z.number().min(1).optional(),
        totalGrams: z.number().min(0).optional(),
        dbFoodId: z.string().nullable().optional(),
      })
    )
    .min(1),
  oilGheeLevel: z
    .enum(["none", "light", "medium", "rich", "unknown"])
    .optional(),
  nutritionDbVersion: z.string().optional(),
  packetLabelData: PacketLabelDataSchema.optional(),
  multiAngleScan: z
    .object({
      angleCount: z.number().int().min(1).max(4),
      overallSurfaceCondition: z.enum([
        "fresh_uniform",
        "minor_blemishes",
        "spoilage_detected",
        "mixed_ripeness",
      ]),
      sideNotes: z.array(z.string()).default([]),
      internalSpoilageWarning: z.string(),
    })
    .optional(),
  primaryFood: z.string(),
  alternativeIdentifications: z.array(z.string()).default([]),
  estimatedServingSize: z.object({
    description: z.string(),
    gramsEstimate: z.number().min(1),
    minGrams: z.number().min(1),
    maxGrams: z.number().min(1),
    isRoughEstimate: z.boolean().default(true),
  }),
  macros: z.object({
    calories: NutrientEstimateSchema,
    proteinGrams: NutrientEstimateSchema,
    carbohydratesGrams: NutrientEstimateSchema,
    fatGrams: NutrientEstimateSchema,
    fiberGrams: NutrientEstimateSchema,
    sugarGrams: NutrientEstimateSchema.optional(),
    saturatedFatGrams: NutrientEstimateSchema.optional(),
    sodiumMg: NutrientEstimateSchema.optional(),
  }),
  healthAssessment: HealthAssessmentSchema.optional(),
  expiryAndLabelInfo: ExpiryAndLabelInfoSchema.optional(),
  vitaminsAndMinerals: z
    .array(
      z.object({
        name: z.string(),
        amount: z.number().min(0),
        unit: z.string(),
        percentDailyValueEstimate: z.number().min(0).max(500).nullable(),
        roleSummary: z.string(),
        basis: z.enum(["estimated", "verified_reference"]).default("estimated"),
      })
    )
    .default([]),
  potentialBenefits: z
    .array(
      z.object({
        title: z.string(),
        description: z.string(),
        evidenceLevel: z.enum(["established", "emerging", "context_dependent"]),
      })
    )
    .default([]),
  dietaryLimitations: z
    .array(
      z.object({
        category: z.string(),
        description: z.string(),
        relevantProfiles: z.array(z.string()).default([]),
      })
    )
    .default([]),
  excessiveConsumptionRisks: z
    .array(
      z.object({
        title: z.string(),
        description: z.string(),
        thresholdContext: z.string(),
      })
    )
    .default([]),
  suitableMealTimings: z.object({
    bestTimings: z.array(z.string()),
    contextNotes: z.string(),
    prePostWorkoutNote: z.string(),
  }),
  storageRecommendations: z.object({
    roomTemp: z.string(),
    refrigeration: z.string(),
    freezing: z.string(),
    typicalShelfLifeRange: z.string(),
    packagingNotes: z.string(),
  }),
  foodSafety: z.object({
    generalGuidance: z.string(),
    spoilageSigns: z.array(z.string()),
    cannotDetectFromPhoto: z.array(z.string()),
    followUpQuestions: z.array(z.string()),
  }),
  personalizedInsights: z.object({
    summary: z.string(),
    fitnessGoalAlignment: z.string(),
    allergyAndRestrictionCheck: z.string(),
    sportsNutritionNote: z.string(),
    deficiencyAwarenessNote: z.string(),
    mealTimingSuggestion: z.string(),
    disclaimer: z.string(),
  }),
  bodyImpact: z
    .array(
      z.object({
        organId: z.enum(ORGAN_IDS),
        organLabel: z.string(),
        category: z.enum(["benefits", "risks", "support"]),
        headline: z.string(),
        explanation: z.string(),
        evidenceLevel: z.enum([
          "established",
          "context_dependent",
          "uncertain",
        ]),
      })
    )
    .default([]),
  foodPairings: z
    .array(
      z.object({
        pairingName: z.string(),
        reason: z.string(),
        nutrientSynergy: z.string(),
      })
    )
    .default([]),
  smartAlternatives: z
    .array(
      z.object({
        name: z.string(),
        reason: z.string(),
        calorieDeltaNote: z.string(),
        proteinDeltaNote: z.string(),
        bestForGoal: z.string(),
        estimatedCostInr: z.string().optional(),
        budgetTag: z.string().optional(),
      })
    )
    .default([]),
  knowledgeCard: z.object({
    title: z.string(),
    fact: z.string(),
    compoundHighlight: z.string(),
    sourceNote: z.string(),
  }),
  scientificExplanation: z.object({
    mechanismSummary: z.string(),
    dataClassification: z.object({
      estimatedFromPhoto: z.array(z.string()),
      generalNutritionEvidence: z.array(z.string()),
      aiPersonalizedSuggestions: z.array(z.string()),
    }),
    uncertaintiesAndLimitations: z.array(z.string()),
    overallConfidence: z.number().min(0).max(100),
    confidenceRationale: z.string(),
  }),
});

export type FoodAnalysisResult = z.infer<typeof FoodAnalysisSchema>;

export interface FoodScanRecord {
  id: string;
  user_id: string;
  image_path: string | null;
  image_mime_type: string | null;
  primary_food: string;
  serving_description: string;
  serving_grams_estimate: number | null;
  confidence_score: number | null;
  user_corrected_food: string | null;
  user_corrected_grams: number | null;
  meal_type: MealType;
  consumed_at: string;
  created_at: string;
  analysis?: FoodAnalysisResult;
  signed_image_url?: string | null;
}

export interface FoodComparisonResult {
  foodA: {
    name: string;
    servingDescription: string;
    servingGrams?: number | null;
    calories: number;
    proteinGrams: number;
    carbohydratesGrams: number;
    fatGrams: number;
    fiberGrams: number;
    sugarGrams?: number | null;
    sodiumMg?: number | null;
    per100g?: {
      calories: number | null;
      proteinGrams: number | null;
      sugarGrams: number | null;
      sodiumMg: number | null;
      fatGrams: number | null;
      fiberGrams: number | null;
    };
    ingredientsSummary?: string;
    keyNutrients: string[];
    potentialBenefits: string[];
    dietaryLimitations: string[];
  };
  foodB: {
    name: string;
    servingDescription: string;
    servingGrams?: number | null;
    calories: number;
    proteinGrams: number;
    carbohydratesGrams: number;
    fatGrams: number;
    fiberGrams: number;
    sugarGrams?: number | null;
    sodiumMg?: number | null;
    per100g?: {
      calories: number | null;
      proteinGrams: number | null;
      sugarGrams: number | null;
      sodiumMg: number | null;
      fatGrams: number | null;
      fiberGrams: number | null;
    };
    ingredientsSummary?: string;
    keyNutrients: string[];
    potentialBenefits: string[];
    dietaryLimitations: string[];
  };
  goalMatch: {
    winner: "foodA" | "foodB" | "balanced";
    goalLabel: string;
    rationale: string;
    combinationTip: string;
  };
  tradeOffSummary?: string[];
  uncertaintyNote: string;
}

const ComparePer100gSchema = z.object({
  calories: z.number().min(0).nullable().default(null),
  proteinGrams: z.number().min(0).nullable().default(null),
  sugarGrams: z.number().min(0).nullable().default(null),
  sodiumMg: z.number().min(0).nullable().default(null),
  fatGrams: z.number().min(0).nullable().default(null),
  fiberGrams: z.number().min(0).nullable().default(null),
});

export const FoodComparisonSchema = z.object({
  foodA: z.object({
    name: z.string(),
    servingDescription: z.string(),
    servingGrams: z.number().min(0).nullable().optional(),
    calories: z.number().min(0),
    proteinGrams: z.number().min(0),
    carbohydratesGrams: z.number().min(0),
    fatGrams: z.number().min(0),
    fiberGrams: z.number().min(0),
    sugarGrams: z.number().min(0).nullable().optional(),
    sodiumMg: z.number().min(0).nullable().optional(),
    per100g: ComparePer100gSchema.optional(),
    ingredientsSummary: z.string().optional(),
    keyNutrients: z.array(z.string()),
    potentialBenefits: z.array(z.string()),
    dietaryLimitations: z.array(z.string()),
  }),
  foodB: z.object({
    name: z.string(),
    servingDescription: z.string(),
    servingGrams: z.number().min(0).nullable().optional(),
    calories: z.number().min(0),
    proteinGrams: z.number().min(0),
    carbohydratesGrams: z.number().min(0),
    fatGrams: z.number().min(0),
    fiberGrams: z.number().min(0),
    sugarGrams: z.number().min(0).nullable().optional(),
    sodiumMg: z.number().min(0).nullable().optional(),
    per100g: ComparePer100gSchema.optional(),
    ingredientsSummary: z.string().optional(),
    keyNutrients: z.array(z.string()),
    potentialBenefits: z.array(z.string()),
    dietaryLimitations: z.array(z.string()),
  }),
  goalMatch: z.object({
    winner: z.enum(["foodA", "foodB", "balanced"]),
    goalLabel: z.string(),
    rationale: z.string(),
    combinationTip: z.string(),
  }),
  tradeOffSummary: z.array(z.string()).optional(),
  uncertaintyNote: z.string(),
});
