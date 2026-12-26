import type { FoodAnalysisResult } from "@/types/nutrition";
import {
  findKitchenIngredientById,
  INDIAN_FOOD_DB,
  INDIAN_FOOD_DB_VERSION,
  recalculateAnalysisFromItems,
  type EditablePlateItem,
  type OilGheeLevel,
} from "@/lib/indian-food-db";
import { DEMO_FOOD_ANALYSIS } from "@/lib/demo-data";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

const KITCHEN_RECIPES_KEY = "nutrivision_kitchen_recipes_v1";
export const PRIVATE_RECIPE_CLOUD_MARKER = "[MY_KITCHEN_PRIVATE]";

export type KitchenRecipeTag =
  | "Family Kitchen"
  | "Tiffin Box"
  | "Hostel Recipe"
  | "Post-Workout";

export type PortionUnit =
  | "g"
  | "katori"
  | "serving"
  | "bowl"
  | "ladle"
  | "spoon"
  | "roti"
  | "piece";

export const PORTION_UNIT_OPTIONS: Array<{
  id: PortionUnit;
  label: string;
  hiLabel: string;
  defaultGrams: number;
}> = [
  { id: "katori", label: "katori", hiLabel: "कटोरी (~150g)", defaultGrams: 150 },
  { id: "serving", label: "serving", hiLabel: "सर्विंग", defaultGrams: 225 },
  { id: "g", label: "g", hiLabel: "ग्राम (g)", defaultGrams: 1 },
  { id: "bowl", label: "bowl", hiLabel: "बाउल (~200g)", defaultGrams: 200 },
  { id: "ladle", label: "ladle", hiLabel: "चमचा (~60g)", defaultGrams: 60 },
  { id: "spoon", label: "spoon", hiLabel: "चम्मच (~15g)", defaultGrams: 15 },
  { id: "roti", label: "roti", hiLabel: "रोटी (~35g)", defaultGrams: 35 },
  { id: "piece", label: "piece", hiLabel: "पीस (~60g)", defaultGrams: 60 },
];

export interface FamilyRecipe {
  id: string;
  name: string;
  tag: KitchenRecipeTag;
  items: EditablePlateItem[];
  oilLevel: OilGheeLevel;
  notes: string;
  // Per default serving nutrition (used for 1-tap logging & daily calorie ring)
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG: number;
  totalGrams: number;
  // Whole-pot raw vs cooked & scaling fields
  rawIngredientsGrams?: number;
  cookedPotGrams?: number;
  servingsCount?: number;
  defaultEatenUnit?: PortionUnit;
  defaultEatenQty?: number;
  potCalories?: number;
  potProteinG?: number;
  potCarbsG?: number;
  potFatG?: number;
  potFiberG?: number;
  isPrivate?: boolean;
  usageCount: number;
  createdAt: string;
}

export function makePlateItemFromDb(
  dbId: string,
  quantity: number,
  overrideUnit?: string,
  overrideGramsPerUnit?: number
): EditablePlateItem {
  const entry = findKitchenIngredientById(dbId) ?? INDIAN_FOOD_DB[0];
  const householdUnit = overrideUnit || entry.householdUnit;
  const gramsPerUnit = overrideGramsPerUnit ?? entry.gramsPerUnit;
  return {
    id: `item-${entry.id}-${Math.random().toString(36).slice(2, 7)}`,
    name: entry.name,
    category: entry.category,
    quantity,
    householdUnit,
    gramsPerUnit,
    dbFoodId: entry.id,
    confidence: 100,
    confidenceLabel: "high",
    visualCues: `${entry.state === "raw" ? "Raw" : "Cooked"} • ${quantity} ${householdUnit}`,
  };
}

export function getRawIngredientsGrams(
  items: EditablePlateItem[],
  oilLevel: OilGheeLevel
): number {
  const baseSum = items.reduce(
    (sum, item) => sum + Math.max(0, item.quantity * item.gramsPerUnit),
    0
  );
  const extraOil =
    oilLevel === "light"
      ? 5
      : oilLevel === "medium"
        ? 12
        : oilLevel === "rich"
          ? 22
          : 0;
  return Math.max(1, Math.round(baseSum + extraOil));
}

export function computePortionGrams(opts: {
  unit: PortionUnit;
  qty: number;
  cookedPotGrams: number;
  servingsCount: number;
}): number {
  const safeQty = Math.max(0.1, opts.qty);
  const pot = Math.max(1, opts.cookedPotGrams);
  const servings = Math.max(0.5, opts.servingsCount);

  switch (opts.unit) {
    case "g":
      return Math.round(safeQty);
    case "serving":
      return Math.max(1, Math.round((pot / servings) * safeQty));
    case "katori":
      return Math.round(safeQty * 150);
    case "bowl":
      return Math.round(safeQty * 200);
    case "ladle":
      return Math.round(safeQty * 60);
    case "spoon":
      return Math.round(safeQty * 15);
    case "roti":
      return Math.round(safeQty * 35);
    case "piece":
      return Math.round(safeQty * 60);
    default:
      return Math.round(safeQty * 150);
  }
}

function round1(val: number): number {
  return Math.max(0, Math.round(val * 10) / 10);
}

export function buildFoodAnalysisFromRecipe(
  recipe: FamilyRecipe,
  portion?: {
    unit?: PortionUnit;
    qty?: number;
    eatenGramsOverride?: number;
  }
): FoodAnalysisResult {
  const potCalc = recalculateAnalysisFromItems({
    baseAnalysis: DEMO_FOOD_ANALYSIS,
    items: recipe.items,
    oilLevel: recipe.oilLevel,
  });

  const rawGrams =
    recipe.rawIngredientsGrams ??
    getRawIngredientsGrams(recipe.items, recipe.oilLevel);
  const cookedPotGrams = Math.max(1, recipe.cookedPotGrams ?? rawGrams);
  const servingsCount = Math.max(1, recipe.servingsCount ?? 1);
  const unit = portion?.unit ?? recipe.defaultEatenUnit ?? "g";
  const qty = portion?.qty ?? recipe.defaultEatenQty ?? recipe.totalGrams;

  const eatenGrams =
    portion?.eatenGramsOverride !== undefined && portion.eatenGramsOverride > 0
      ? Math.round(portion.eatenGramsOverride)
      : unit === "g" && !portion?.unit && !recipe.defaultEatenUnit
        ? Math.round(recipe.totalGrams)
        : computePortionGrams({
            unit,
            qty,
            cookedPotGrams,
            servingsCount,
          });

  const fraction = Math.max(0.02, Math.min(3, eatenGrams / cookedPotGrams));

  const scaleMetric = (
    metric: { value: number; min: number; max: number; unit: string; basis?: "verified_reference" | "estimated" },
    intRound = false
  ) => {
    const r = (n: number) =>
      intRound ? Math.max(0, Math.round(n)) : round1(n);
    return {
      ...metric,
      basis: metric.basis ?? ("verified_reference" as const),
      value: r(metric.value * fraction),
      min: r(metric.min * fraction),
      max: r(metric.max * fraction),
    };
  };

  const portionDesc =
    portion?.unit || recipe.defaultEatenUnit
      ? `${qty} ${unit} (~${eatenGrams} g of ${cookedPotGrams} g cooked pot)`
      : `${recipe.name} (${eatenGrams} g)`;

  return {
    ...potCalc,
    primaryFood: recipe.name,
    nutritionDbVersion: INDIAN_FOOD_DB_VERSION,
    estimatedServingSize: {
      ...potCalc.estimatedServingSize,
      description: portionDesc,
      gramsEstimate: eatenGrams,
      minGrams: Math.max(1, Math.round(eatenGrams * 0.92)),
      maxGrams: Math.max(2, Math.round(eatenGrams * 1.08)),
      isRoughEstimate: false,
    },
    macros: {
      calories: scaleMetric(potCalc.macros.calories, true),
      proteinGrams: scaleMetric(potCalc.macros.proteinGrams),
      carbohydratesGrams: scaleMetric(potCalc.macros.carbohydratesGrams),
      fatGrams: scaleMetric(potCalc.macros.fatGrams),
      fiberGrams: scaleMetric(potCalc.macros.fiberGrams),
      sodiumMg: potCalc.macros.sodiumMg
        ? scaleMetric(potCalc.macros.sodiumMg, true)
        : undefined,
    },
    vitaminsAndMinerals: potCalc.vitaminsAndMinerals.map((vm) => ({
      ...vm,
      amount: round1(vm.amount * fraction),
      percentDailyValueEstimate:
        vm.percentDailyValueEstimate === null
          ? null
          : Math.min(300, Math.round(vm.percentDailyValueEstimate * fraction)),
    })),
    scientificExplanation: {
      ...potCalc.scientificExplanation,
      overallConfidence: 97,
      confidenceRationale: `Deterministic calculation from private My Kitchen recipe (${Math.round(fraction * 100)}% of ${cookedPotGrams} g cooked pot; ${rawGrams} g raw/added ingredients; ${INDIAN_FOOD_DB_VERSION}).`,
    },
  };
}

export function createRecipeFromItems(opts: {
  id?: string;
  name: string;
  tag: KitchenRecipeTag;
  items: EditablePlateItem[];
  oilLevel: OilGheeLevel;
  notes?: string;
  cookedPotGrams?: number;
  servingsCount?: number;
  defaultEatenUnit?: PortionUnit;
  defaultEatenQty?: number;
  usageCount?: number;
}): FamilyRecipe {
  const potCalc = recalculateAnalysisFromItems({
    baseAnalysis: DEMO_FOOD_ANALYSIS,
    items: opts.items,
    oilLevel: opts.oilLevel,
  });

  const rawIngredientsGrams = getRawIngredientsGrams(opts.items, opts.oilLevel);
  const cookedPotGrams = Math.max(
    1,
    Math.round(opts.cookedPotGrams ?? rawIngredientsGrams)
  );
  const servingsCount = Math.max(1, opts.servingsCount ?? 1);
  const defaultEatenUnit = opts.defaultEatenUnit ?? (servingsCount > 1 ? "serving" : "g");
  const defaultEatenQty =
    opts.defaultEatenQty ??
    (defaultEatenUnit === "g" ? cookedPotGrams : 1);

  const servingGrams = computePortionGrams({
    unit: defaultEatenUnit,
    qty: defaultEatenQty,
    cookedPotGrams,
    servingsCount,
  });

  const fraction = Math.max(0.02, Math.min(3, servingGrams / cookedPotGrams));

  const potCalories = Math.round(potCalc.macros.calories.value);
  const potProteinG = round1(potCalc.macros.proteinGrams.value);
  const potCarbsG = round1(potCalc.macros.carbohydratesGrams.value);
  const potFatG = round1(potCalc.macros.fatGrams.value);
  const potFiberG = round1(potCalc.macros.fiberGrams.value);

  return {
    id:
      opts.id ||
      (typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : `recipe-${Date.now()}`),
    name: opts.name.trim() || "Home Recipe",
    tag: opts.tag,
    items: opts.items.map((i) => ({ ...i })),
    oilLevel: opts.oilLevel,
    notes: opts.notes?.trim() || "",
    // Default single eaten serving macros
    calories: Math.round(potCalories * fraction),
    proteinG: round1(potProteinG * fraction),
    carbsG: round1(potCarbsG * fraction),
    fatG: round1(potFatG * fraction),
    fiberG: round1(potFiberG * fraction),
    totalGrams: servingGrams,
    // Whole-pot metadata
    rawIngredientsGrams,
    cookedPotGrams,
    servingsCount,
    defaultEatenUnit,
    defaultEatenQty,
    potCalories,
    potProteinG,
    potCarbsG,
    potFatG,
    potFiberG,
    isPrivate: true,
    usageCount: opts.usageCount ?? 0,
    createdAt: new Date().toISOString(),
  };
}

export function scaleRecipeByServings(
  recipe: FamilyRecipe,
  targetServings: number
): FamilyRecipe {
  const safeTarget = Math.max(0.5, Math.min(20, targetServings));
  const currentServings = Math.max(0.5, recipe.servingsCount ?? 1);
  const multiplier = safeTarget / currentServings;

  const scaledItems = recipe.items.map((item) => ({
    ...item,
    quantity: Math.max(0.1, Math.round(item.quantity * multiplier * 10) / 10),
  }));

  const currentCooked =
    recipe.cookedPotGrams ??
    getRawIngredientsGrams(recipe.items, recipe.oilLevel);

  return createRecipeFromItems({
    id: recipe.id,
    name: recipe.name,
    tag: recipe.tag,
    items: scaledItems,
    oilLevel: recipe.oilLevel,
    notes: recipe.notes,
    cookedPotGrams: Math.max(10, Math.round(currentCooked * multiplier)),
    servingsCount: safeTarget,
    defaultEatenUnit: recipe.defaultEatenUnit ?? "serving",
    defaultEatenQty: recipe.defaultEatenQty ?? 1,
    usageCount: recipe.usageCount,
  });
}

export function getKitchenRecipes(): FamilyRecipe[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(KITCHEN_RECIPES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((r) => ({
      ...r,
      isPrivate: r.isPrivate ?? true,
      cookedPotGrams: r.cookedPotGrams ?? r.totalGrams,
      servingsCount: r.servingsCount ?? 1,
    })) as FamilyRecipe[];
  } catch {
    return [];
  }
}

function writeLocalKitchenRecipes(recipes: FamilyRecipe[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      KITCHEN_RECIPES_KEY,
      JSON.stringify(recipes.slice(0, 40))
    );
  } catch {
    // Ignore storage quota errors
  }
}

export async function syncPrivateRecipeToCloud(
  recipe: FamilyRecipe
): Promise<boolean> {
  try {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return false;
    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) return false;

    const analysis = buildFoodAnalysisFromRecipe(recipe);
    const notePayload = `${PRIVATE_RECIPE_CLOUD_MARKER}${JSON.stringify(recipe)}`;
    await supabase.from("saved_foods").insert({
      user_id: userData.user.id,
      scan_id: null,
      food_name: recipe.name,
      calories: recipe.calories,
      protein_g: recipe.proteinG,
      carbs_g: recipe.carbsG,
      fat_g: recipe.fatG,
      fiber_g: recipe.fiberG,
      notes: notePayload,
      snapshot_json: analysis,
    });
    return true;
  } catch {
    return false;
  }
}

export async function loadPrivateKitchenRecipesFromCloud(): Promise<
  FamilyRecipe[] | null
> {
  try {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return null;
    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) return null;

    const { data, error } = await supabase
      .from("saved_foods")
      .select("notes")
      .eq("user_id", userData.user.id)
      .like("notes", `${PRIVATE_RECIPE_CLOUD_MARKER}%`)
      .order("created_at", { ascending: false })
      .limit(30);

    if (error || !data) return null;
    const decoded: FamilyRecipe[] = [];
    const seen = new Set<string>();
    for (const row of data) {
      if (typeof row.notes !== "string") continue;
      const jsonStr = row.notes.slice(PRIVATE_RECIPE_CLOUD_MARKER.length);
      try {
        const rec = JSON.parse(jsonStr) as FamilyRecipe;
        if (rec && rec.id && !seen.has(rec.id)) {
          seen.add(rec.id);
          decoded.push({ ...rec, isPrivate: true });
        }
      } catch {
        // Skip malformed note
      }
    }
    if (decoded.length > 0) {
      const local = getKitchenRecipes();
      const merged = [...local];
      for (const cloudRec of decoded) {
        if (!merged.some((l) => l.id === cloudRec.id)) {
          merged.push(cloudRec);
        }
      }
      writeLocalKitchenRecipes(merged);
      return merged;
    }
    return getKitchenRecipes();
  } catch {
    return null;
  }
}

export function saveKitchenRecipe(recipe: FamilyRecipe): FamilyRecipe[] {
  const privateRecipe: FamilyRecipe = { ...recipe, isPrivate: true };
  const existing = getKitchenRecipes();
  const next = [
    privateRecipe,
    ...existing.filter((r) => r.id !== privateRecipe.id),
  ].slice(0, 40);
  writeLocalKitchenRecipes(next);
  void syncPrivateRecipeToCloud(privateRecipe).catch(() => {});
  return next;
}

export function deleteKitchenRecipe(id: string): FamilyRecipe[] {
  const next = getKitchenRecipes().filter((r) => r.id !== id);
  writeLocalKitchenRecipes(next);
  return next;
}

export function incrementKitchenRecipeUse(id: string): FamilyRecipe[] {
  const current = getKitchenRecipes();
  const next = current.map((r) =>
    r.id === id ? { ...r, usageCount: (r.usageCount || 0) + 1 } : r
  );
  writeLocalKitchenRecipes(next);
  return next;
}

export function loadStarterFamilyRecipes(): FamilyRecipe[] {
  const starters: FamilyRecipe[] = [
    createRecipeFromItems({
      name: "Mummy's Rajma — Family Recipe",
      tag: "Family Kitchen",
      items: [
        makePlateItemFromDb("raw_rajma_dry", 250, "g", 1),
        makePlateItemFromDb("raw_onion", 100, "g", 1),
        makePlateItemFromDb("raw_tomato", 150, "g", 1),
        makePlateItemFromDb("raw_cooking_oil", 20, "g", 1),
        makePlateItemFromDb("raw_spices_ginger_garlic", 20, "g", 1),
      ],
      oilLevel: "none",
      cookedPotGrams: 900,
      servingsCount: 4,
      defaultEatenUnit: "katori",
      defaultEatenQty: 1.5,
      notes:
        "250g raw rajma + 100g onion + 150g tomato + 20g oil + spices → 900g pressure-cooked pot (1.5 katori = 225g serving)",
    }),
    createRecipeFromItems({
      name: "Mom's Dal-Roti Home Thali",
      tag: "Family Kitchen",
      items: [
        makePlateItemFromDb("roti_wheat", 2, "roti", 35),
        makePlateItemFromDb("dal_toor_tadka", 1, "katori", 150),
        makePlateItemFromDb("mixed_veg_sabzi", 1, "katori", 120),
        makePlateItemFromDb("curd_raita", 0.5, "katori", 110),
      ],
      oilLevel: "light",
      cookedPotGrams: 400,
      servingsCount: 1,
      defaultEatenUnit: "serving",
      defaultEatenQty: 1,
      notes: "2 dry phulkas + 1 tsp ghee tadka dal + half katori dahi",
    }),
    createRecipeFromItems({
      name: "Hostel High-Protein Chilla Plate",
      tag: "Hostel Recipe",
      items: [
        makePlateItemFromDb("moong_chilla", 2, "piece", 95),
        makePlateItemFromDb("curd_raita", 1, "katori", 110),
      ],
      oilLevel: "light",
      cookedPotGrams: 305,
      servingsCount: 1,
      defaultEatenUnit: "serving",
      defaultEatenQty: 1,
      notes: "Quick non-stick pan moong chillas with fresh dahi",
    }),
  ];

  const existing = getKitchenRecipes();
  const merged = [...existing];
  for (const s of starters) {
    if (!merged.some((e) => e.name.toLowerCase() === s.name.toLowerCase())) {
      merged.push(s);
    }
  }
  writeLocalKitchenRecipes(merged);
  return merged;
}
