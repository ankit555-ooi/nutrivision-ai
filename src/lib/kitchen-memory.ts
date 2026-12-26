import type { FoodAnalysisResult } from "@/types/nutrition";
import {
  INDIAN_FOOD_DB,
  INDIAN_FOOD_DB_VERSION,
  recalculateAnalysisFromItems,
  type EditablePlateItem,
  type OilGheeLevel,
} from "@/lib/indian-food-db";
import { DEMO_FOOD_ANALYSIS } from "@/lib/demo-data";

const KITCHEN_RECIPES_KEY = "nutrivision_kitchen_recipes_v1";

export type KitchenRecipeTag =
  | "Family Kitchen"
  | "Tiffin Box"
  | "Hostel Recipe"
  | "Post-Workout";

export interface FamilyRecipe {
  id: string;
  name: string;
  tag: KitchenRecipeTag;
  items: EditablePlateItem[];
  oilLevel: OilGheeLevel;
  notes: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG: number;
  totalGrams: number;
  usageCount: number;
  createdAt: string;
}

function makePlateItemFromDb(
  dbId: string,
  quantity: number
): EditablePlateItem {
  const entry =
    INDIAN_FOOD_DB.find((e) => e.id === dbId) ?? INDIAN_FOOD_DB[0];
  return {
    id: `starter-${entry.id}-${quantity}`,
    name: entry.name,
    category: entry.category,
    quantity,
    householdUnit: entry.householdUnit,
    gramsPerUnit: entry.gramsPerUnit,
    dbFoodId: entry.id,
    confidence: 100,
    confidenceLabel: "high",
    visualCues: `My Kitchen recipe: ${quantity} ${entry.householdUnit}`,
  };
}

export function buildFoodAnalysisFromRecipe(
  recipe: FamilyRecipe
): FoodAnalysisResult {
  const recalculated = recalculateAnalysisFromItems({
    baseAnalysis: DEMO_FOOD_ANALYSIS,
    items: recipe.items,
    oilLevel: recipe.oilLevel,
  });

  return {
    ...recalculated,
    primaryFood: recipe.name,
    nutritionDbVersion: INDIAN_FOOD_DB_VERSION,
    estimatedServingSize: {
      ...recalculated.estimatedServingSize,
      description: `${recipe.name} (${recipe.totalGrams} g)`,
      gramsEstimate: recipe.totalGrams,
      isRoughEstimate: false,
    },
    scientificExplanation: {
      ...recalculated.scientificExplanation,
      overallConfidence: 96,
      confidenceRationale: `Calculated directly from your saved My Kitchen recipe (${INDIAN_FOOD_DB_VERSION}).`,
    },
  };
}

export function createRecipeFromItems(opts: {
  name: string;
  tag: KitchenRecipeTag;
  items: EditablePlateItem[];
  oilLevel: OilGheeLevel;
  notes?: string;
}): FamilyRecipe {
  const calc = recalculateAnalysisFromItems({
    baseAnalysis: DEMO_FOOD_ANALYSIS,
    items: opts.items,
    oilLevel: opts.oilLevel,
  });

  return {
    id:
      typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : `recipe-${Date.now()}`,
    name: opts.name.trim() || "Home Recipe",
    tag: opts.tag,
    items: opts.items.map((i) => ({ ...i })),
    oilLevel: opts.oilLevel,
    notes: opts.notes?.trim() || "",
    calories: Math.round(calc.macros.calories.value),
    proteinG: calc.macros.proteinGrams.value,
    carbsG: calc.macros.carbohydratesGrams.value,
    fatG: calc.macros.fatGrams.value,
    fiberG: calc.macros.fiberGrams.value,
    totalGrams: Math.round(calc.estimatedServingSize.gramsEstimate),
    usageCount: 0,
    createdAt: new Date().toISOString(),
  };
}

export function getKitchenRecipes(): FamilyRecipe[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(KITCHEN_RECIPES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as FamilyRecipe[]) : [];
  } catch {
    return [];
  }
}

export function saveKitchenRecipe(recipe: FamilyRecipe): FamilyRecipe[] {
  const existing = getKitchenRecipes();
  const next = [recipe, ...existing.filter((r) => r.id !== recipe.id)].slice(
    0,
    30
  );
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(KITCHEN_RECIPES_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  }
  return next;
}

export function deleteKitchenRecipe(id: string): FamilyRecipe[] {
  const next = getKitchenRecipes().filter((r) => r.id !== id);
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(KITCHEN_RECIPES_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  }
  return next;
}

export function incrementKitchenRecipeUse(id: string): FamilyRecipe[] {
  const current = getKitchenRecipes();
  const next = current.map((r) =>
    r.id === id ? { ...r, usageCount: (r.usageCount || 0) + 1 } : r
  );
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(KITCHEN_RECIPES_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  }
  return next;
}

export function loadStarterFamilyRecipes(): FamilyRecipe[] {
  const starters: FamilyRecipe[] = [
    createRecipeFromItems({
      name: "Mom's Dal-Roti Home Thali",
      tag: "Family Kitchen",
      items: [
        makePlateItemFromDb("roti_wheat", 2),
        makePlateItemFromDb("dal_toor_tadka", 1),
        makePlateItemFromDb("mixed_veg_sabzi", 1),
        makePlateItemFromDb("curd_raita", 0.5),
      ],
      oilLevel: "light",
      notes: "2 dry phulkas + 1 tsp ghee tadka dal + half bowl curd",
    }),
    createRecipeFromItems({
      name: "Hostel High-Protein Chilla Plate",
      tag: "Hostel Recipe",
      items: [
        makePlateItemFromDb("moong_chilla", 2),
        makePlateItemFromDb("curd_raita", 1),
      ],
      oilLevel: "light",
      notes: "Quick non-stick pan moong chillas with dahi",
    }),
    createRecipeFromItems({
      name: "Gym Post-Workout Paneer Bowl",
      tag: "Post-Workout",
      items: [
        makePlateItemFromDb("paneer_dish", 1),
        makePlateItemFromDb("rice_steamed", 1),
        makePlateItemFromDb("salad_kachumber", 1),
      ],
      oilLevel: "light",
      notes: "Lightly sautéed paneer cubes + steamed rice + fresh kachumber",
    }),
  ];

  const existing = getKitchenRecipes();
  const merged = [...existing];
  for (const s of starters) {
    if (!merged.some((e) => e.name.toLowerCase() === s.name.toLowerCase())) {
      merged.push(s);
    }
  }
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(KITCHEN_RECIPES_KEY, JSON.stringify(merged));
    } catch {
      // Ignore storage errors
    }
  }
  return merged;
}
