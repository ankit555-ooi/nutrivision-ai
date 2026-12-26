"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  BookOpenCheck,
  Edit3,
  Lock,
  Minus,
  Plus,
  Scale,
  Search,
  Sparkles,
  Trash2,
  UtensilsCrossed,
} from "lucide-react";
import {
  buildFoodAnalysisFromRecipe,
  computePortionGrams,
  createRecipeFromItems,
  deleteKitchenRecipe,
  getRawIngredientsGrams,
  incrementKitchenRecipeUse,
  loadStarterFamilyRecipes,
  PORTION_UNIT_OPTIONS,
  saveKitchenRecipe,
  type FamilyRecipe,
  type KitchenRecipeTag,
  type PortionUnit,
} from "@/lib/kitchen-memory";
import {
  ALL_KITCHEN_INGREDIENTS,
  findKitchenIngredientById,
  OIL_GHEE_OPTIONS,
  recalculateAnalysisFromItems,
  searchKitchenIngredients,
  type EditablePlateItem,
  type OilGheeLevel,
} from "@/lib/indian-food-db";
import { DEMO_FOOD_ANALYSIS } from "@/lib/demo-data";
import { addStoredScan } from "@/lib/local-store";
import { saveFoodScan } from "@/lib/data-store";

interface DraftIngredient {
  uid: string;
  dbId: string;
  qty: number;
  unit: PortionUnit;
  gramsPerUnit: number;
  state: "raw" | "cooked";
}

function getGramsPerUnitForIngredient(dbId: string, unit: PortionUnit): number {
  const entry = findKitchenIngredientById(dbId);
  if (unit === "g") return 1;
  if (unit === "katori") return 150;
  if (unit === "bowl") return 200;
  if (unit === "ladle") return 60;
  if (unit === "roti") return 35;
  if (unit === "spoon") {
    if (
      entry?.category === "Fats & Oils" ||
      entry?.id.includes("oil") ||
      entry?.id.includes("ghee")
    ) {
      return 5;
    }
    if (entry?.category === "Spices & Aromatics") return 10;
    return 15;
  }
  if (unit === "piece") return entry?.gramsPerUnit ?? 60;
  return entry?.gramsPerUnit ?? 100;
}

const RAJMA_DEFAULT_DRAFT: DraftIngredient[] = [
  {
    uid: "r1",
    dbId: "raw_rajma_dry",
    qty: 250,
    unit: "g",
    gramsPerUnit: 1,
    state: "raw",
  },
  {
    uid: "r2",
    dbId: "raw_onion",
    qty: 100,
    unit: "g",
    gramsPerUnit: 1,
    state: "raw",
  },
  {
    uid: "r3",
    dbId: "raw_tomato",
    qty: 150,
    unit: "g",
    gramsPerUnit: 1,
    state: "raw",
  },
  {
    uid: "r4",
    dbId: "raw_cooking_oil",
    qty: 20,
    unit: "g",
    gramsPerUnit: 1,
    state: "raw",
  },
  {
    uid: "r5",
    dbId: "raw_spices_ginger_garlic",
    qty: 20,
    unit: "g",
    gramsPerUnit: 1,
    state: "raw",
  },
];

function RecipeCard({
  recipe,
  onLogPortion,
  onEditOrScale,
  onInspect,
  onDelete,
}: {
  recipe: FamilyRecipe;
  onLogPortion: (
    recipe: FamilyRecipe,
    unit: PortionUnit,
    qty: number
  ) => void;
  onEditOrScale: (recipe: FamilyRecipe) => void;
  onInspect: (
    recipe: FamilyRecipe,
    unit: PortionUnit,
    qty: number
  ) => void;
  onDelete: (id: string) => void;
}) {
  const [unit, setUnit] = useState<PortionUnit>(
    recipe.defaultEatenUnit ?? (recipe.servingsCount && recipe.servingsCount > 1 ? "katori" : "serving")
  );
  const [qty, setQty] = useState<number>(recipe.defaultEatenQty ?? 1);

  const cookedPot = Math.max(1, recipe.cookedPotGrams ?? recipe.totalGrams);
  const servings = Math.max(1, recipe.servingsCount ?? 1);

  const eatenGrams = computePortionGrams({
    unit,
    qty,
    cookedPotGrams: cookedPot,
    servingsCount: servings,
  });

  const potCalories = recipe.potCalories ?? recipe.calories;
  const potProtein = recipe.potProteinG ?? recipe.proteinG;
  const potCarbs = recipe.potCarbsG ?? recipe.carbsG;
  const potFat = recipe.potFatG ?? recipe.fatG;

  const fraction = Math.max(0.02, Math.min(3, eatenGrams / cookedPot));
  const kcal = Math.round(potCalories * fraction);
  const protein = Math.round(potProtein * fraction * 10) / 10;
  const carbs = Math.round(potCarbs * fraction * 10) / 10;
  const fat = Math.round(potFat * fraction * 10) / 10;
  const potPct = Math.round((eatenGrams / cookedPot) * 100);

  return (
    <div className="nv-card-nested flex flex-col justify-between gap-3 p-4 text-xs">
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <div className="flex items-center gap-1.5">
            <span className="rounded-full border border-[var(--nv-border)] bg-[var(--nv-surface)] px-2 py-0.5 text-[10px] font-semibold text-[var(--nv-gold)]">
              {recipe.tag}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-[#059669]/30 bg-[#059669]/10 px-2 py-0.5 text-[9.5px] font-semibold text-[#059669] dark:text-[#34D399]">
              <Lock className="h-2.5 w-2.5" />
              Private
            </span>
          </div>
          <span className="font-mono text-[10px] text-[var(--nv-ink-muted)]">
            Used {recipe.usageCount}x
          </span>
        </div>

        <div>
          <h3 className="text-sm font-bold text-[var(--nv-ink)]">
            {recipe.name}
          </h3>
          <p className="mt-0.5 line-clamp-2 text-[11px] text-[var(--nv-ink-muted)]">
            {recipe.items
              .map((i) => `${i.quantity}${i.householdUnit === "g" ? "g" : ` ${i.householdUnit}`} ${i.name.split("(")[0].split("/")[0].trim()}`)
              .join(" • ")}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-1 rounded-lg bg-[var(--nv-surface)] px-2.5 py-1.5 font-mono text-[10.5px] text-[var(--nv-ink-muted)]">
          <span>
            Cooked Pot: <strong className="text-[var(--nv-ink)]">{cookedPot} g</strong>
          </span>
          <span>
            {servings} {servings === 1 ? "serving" : "servings"} • Pot {potCalories} kcal
          </span>
        </div>

        {/* How much did you eat selector */}
        <div className="space-y-1.5 rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface)] p-2.5">
          <div className="flex items-center justify-between text-[10.5px]">
            <span className="font-semibold text-[var(--nv-ink-muted)]">
              How much you ate:
            </span>
            <span className="font-mono font-semibold text-[#059669] dark:text-[#34D399]">
              {eatenGrams} g ({potPct}% of pot)
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="inline-flex items-center rounded-lg border border-[var(--nv-border)] bg-[var(--nv-surface-nested)]">
              <button
                type="button"
                aria-label="Decrease eaten quantity"
                onClick={() =>
                  setQty((q) =>
                    Math.max(
                      unit === "g" ? 25 : 0.5,
                      Math.round((q - (unit === "g" ? 25 : 0.5)) * 10) / 10
                    )
                  )
                }
                className="px-2 py-1 text-[var(--nv-ink-muted)] hover:text-[var(--nv-ink)]"
              >
                <Minus className="h-3 w-3" />
              </button>
              <input
                type="number"
                aria-label="Eaten quantity"
                min={unit === "g" ? 10 : 0.25}
                step={unit === "g" ? 10 : 0.5}
                value={qty}
                onChange={(e) => {
                  const val = parseFloat(e.target.value);
                  if (Number.isFinite(val) && val > 0) setQty(val);
                }}
                className="w-12 bg-transparent text-center font-mono text-[11px] font-bold text-[var(--nv-ink)] outline-none"
              />
              <button
                type="button"
                aria-label="Increase eaten quantity"
                onClick={() =>
                  setQty((q) =>
                    Math.round((q + (unit === "g" ? 25 : 0.5)) * 10) / 10
                  )
                }
                className="px-2 py-1 text-[var(--nv-ink-muted)] hover:text-[var(--nv-ink)]"
              >
                <Plus className="h-3 w-3" />
              </button>
            </div>
            <select
              aria-label="Eaten unit"
              value={unit}
              onChange={(e) => {
                const nextUnit = e.target.value as PortionUnit;
                setUnit(nextUnit);
                if (nextUnit === "g") {
                  setQty(eatenGrams);
                } else if (unit === "g") {
                  setQty(nextUnit === "katori" ? 1.5 : 1);
                }
              }}
              className="h-7 flex-1 rounded-lg border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] px-2 text-[11px] font-semibold text-[var(--nv-ink)]"
            >
              {PORTION_UNIT_OPTIONS.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.label}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-wrap gap-2.5 pt-0.5 font-mono text-[11px] font-bold tabular-nums text-[var(--nv-ink)]">
            <span>{kcal} kcal</span>
            <span className="text-[#059669] dark:text-[#34D399]">{protein}g P</span>
            <span>{carbs}g C</span>
            <span>{fat}g F</span>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-1.5 border-t border-[var(--nv-border)] pt-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => onLogPortion(recipe, unit, qty)}
            className="rounded-lg bg-[#059669] px-3 py-1.5 text-[11px] font-bold text-white hover:bg-[#047857] dark:bg-[#10B981] dark:text-[#04140E]"
          >
            + Log Meal
          </button>
          <button
            type="button"
            onClick={() => onEditOrScale(recipe)}
            className="inline-flex items-center gap-1 rounded-lg border border-[var(--nv-border)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--nv-ink)] hover:border-[var(--nv-gold)]"
          >
            <Edit3 className="h-3 w-3" />
            Scale / Edit
          </button>
          <button
            type="button"
            onClick={() => onInspect(recipe, unit, qty)}
            className="rounded-lg border border-[var(--nv-border)] px-2 py-1.5 text-[11px] font-semibold text-[var(--nv-ink)] hover:border-[#059669]"
          >
            Inspect
          </button>
        </div>
        <button
          type="button"
          onClick={() => onDelete(recipe.id)}
          aria-label={`Delete recipe ${recipe.name}`}
          className="rounded-lg p-1.5 text-[var(--nv-ink-muted)] hover:text-[#EF4444]"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}

export function MyKitchenPanel({
  recipes,
  onRecipesChange,
  onMealLogged,
}: {
  recipes: FamilyRecipe[];
  onRecipesChange: (next: FamilyRecipe[]) => void;
  onMealLogged?: () => void;
}) {
  const router = useRouter();
  const [builderOpen, setBuilderOpen] = useState(false);
  const [editingRecipeId, setEditingRecipeId] = useState<string | null>(null);
  const [recipeName, setRecipeName] = useState("Mummy's Rajma — Family Recipe");
  const [tag, setTag] = useState<KitchenRecipeTag>("Family Kitchen");
  const [oilLevel, setOilLevel] = useState<OilGheeLevel>("none");
  const [draftItems, setDraftItems] = useState<DraftIngredient[]>(RAJMA_DEFAULT_DRAFT);
  const [cookedPotGrams, setCookedPotGrams] = useState<number>(900);
  const [autoSyncCookedWeight, setAutoSyncCookedWeight] = useState<boolean>(false);
  const [servingsCount, setServingsCount] = useState<number>(4);
  const [defaultEatenUnit, setDefaultEatenUnit] = useState<PortionUnit>("katori");
  const [defaultEatenQty, setDefaultEatenQty] = useState<number>(1.5);
  const [searchQuery, setSearchQuery] = useState("");
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const filteredIngredients = useMemo(
    () => searchKitchenIngredients(searchQuery),
    [searchQuery]
  );

  const draftPlateItems: EditablePlateItem[] = useMemo(
    () =>
      draftItems.map((di) => {
        const entry =
          findKitchenIngredientById(di.dbId) ?? ALL_KITCHEN_INGREDIENTS[0];
        return {
          id: di.uid,
          name: entry.name,
          category: entry.category,
          quantity: di.qty,
          householdUnit: di.unit,
          gramsPerUnit: di.gramsPerUnit,
          dbFoodId: entry.id,
          confidence: 100,
          confidenceLabel: "high",
          visualCues: `${di.state} • ${di.qty} ${di.unit}`,
        };
      }),
    [draftItems]
  );

  const rawIngredientsGrams = useMemo(
    () => getRawIngredientsGrams(draftPlateItems, oilLevel),
    [draftPlateItems, oilLevel]
  );

  const effectiveCookedPot = autoSyncCookedWeight
    ? rawIngredientsGrams
    : Math.max(10, cookedPotGrams);

  const potPreview = useMemo(() => {
    const potCalc = recalculateAnalysisFromItems({
      baseAnalysis: DEMO_FOOD_ANALYSIS,
      items: draftPlateItems,
      oilLevel,
    });
    const eatenGrams = computePortionGrams({
      unit: defaultEatenUnit,
      qty: defaultEatenQty,
      cookedPotGrams: effectiveCookedPot,
      servingsCount,
    });
    const frac = Math.max(0.02, Math.min(3, eatenGrams / effectiveCookedPot));
    const potCal = Math.round(potCalc.macros.calories.value);
    const potP = Math.round(potCalc.macros.proteinGrams.value * 10) / 10;
    const potC = Math.round(potCalc.macros.carbohydratesGrams.value * 10) / 10;
    const potF = Math.round(potCalc.macros.fatGrams.value * 10) / 10;
    return {
      potCal,
      potP,
      potC,
      potF,
      eatenGrams,
      pctOfPot: Math.round(frac * 100),
      servingCal: Math.round(potCal * frac),
      servingP: Math.round(potP * frac * 10) / 10,
      servingC: Math.round(potC * frac * 10) / 10,
      servingF: Math.round(potF * frac * 10) / 10,
    };
  }, [
    draftPlateItems,
    oilLevel,
    defaultEatenUnit,
    defaultEatenQty,
    effectiveCookedPot,
    servingsCount,
  ]);

  const handleLoadStarters = () => {
    const next = loadStarterFamilyRecipes();
    onRecipesChange(next);
    showToast("Loaded starter private recipes including Mummy's Rajma (900 g pot)!");
  };

  const handleLoadRajmaTemplate = () => {
    setEditingRecipeId(null);
    setRecipeName("Mummy's Rajma — Family Recipe");
    setTag("Family Kitchen");
    setOilLevel("none");
    setDraftItems(RAJMA_DEFAULT_DRAFT);
    setCookedPotGrams(900);
    setAutoSyncCookedWeight(false);
    setServingsCount(4);
    setDefaultEatenUnit("katori");
    setDefaultEatenQty(1.5);
  };

  const handleScaleDraftByServings = (nextServings: number) => {
    const clamped = Math.max(0.5, Math.min(20, nextServings));
    const ratio = clamped / Math.max(0.5, servingsCount);
    setDraftItems((prev) =>
      prev.map((item) => ({
        ...item,
        qty:
          item.unit === "g"
            ? Math.max(1, Math.round(item.qty * ratio))
            : Math.max(0.5, Math.round(item.qty * ratio * 10) / 10),
      }))
    );
    setCookedPotGrams((prev) => Math.max(20, Math.round(prev * ratio)));
    setServingsCount(clamped);
    showToast(`Scaled recipe ingredients & cooked pot for ${clamped} servings!`);
  };

  const handleAddIngredient = (dbId: string) => {
    const entry = findKitchenIngredientById(dbId);
    if (!entry) return;
    const unit = (entry.householdUnit as PortionUnit) || "g";
    const defaultQty = unit === "g" ? 100 : 1;
    setDraftItems((prev) => [
      ...prev,
      {
        uid: `ing-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        dbId: entry.id,
        qty: defaultQty,
        unit,
        gramsPerUnit: getGramsPerUnitForIngredient(entry.id, unit),
        state: entry.state ?? "raw",
      },
    ]);
    setSearchQuery("");
  };

  const handleEditOrScaleExisting = (recipe: FamilyRecipe) => {
    setEditingRecipeId(recipe.id);
    setRecipeName(recipe.name);
    setTag(recipe.tag);
    setOilLevel(recipe.oilLevel);
    setDraftItems(
      recipe.items.map((item, idx) => {
        const entry = findKitchenIngredientById(item.dbFoodId);
        const unit = (PORTION_UNIT_OPTIONS.some((u) => u.id === item.householdUnit)
          ? item.householdUnit
          : "g") as PortionUnit;
        return {
          uid: `edit-${idx}-${Date.now()}`,
          dbId: entry?.id ?? item.dbFoodId ?? "raw_rajma_dry",
          qty: item.quantity,
          unit,
          gramsPerUnit: item.gramsPerUnit,
          state: entry?.state ?? "cooked",
        };
      })
    );
    setCookedPotGrams(recipe.cookedPotGrams ?? recipe.totalGrams);
    setAutoSyncCookedWeight(false);
    setServingsCount(recipe.servingsCount ?? 1);
    setDefaultEatenUnit(recipe.defaultEatenUnit ?? "katori");
    setDefaultEatenQty(recipe.defaultEatenQty ?? 1);
    setBuilderOpen(true);
  };

  const handleSaveRecipe = () => {
    if (!recipeName.trim()) {
      showToast("Enter a recipe name (e.g., Mummy's Rajma — Family Recipe).");
      return;
    }
    if (draftPlateItems.length === 0) {
      showToast("Add at least one ingredient.");
      return;
    }
    const existing = recipes.find((r) => r.id === editingRecipeId);
    const created = createRecipeFromItems({
      id: editingRecipeId ?? undefined,
      name: recipeName,
      tag,
      items: draftPlateItems,
      oilLevel,
      cookedPotGrams: effectiveCookedPot,
      servingsCount,
      defaultEatenUnit,
      defaultEatenQty,
      usageCount: existing?.usageCount ?? 0,
      notes: `${draftItems.length} ingredients • ${effectiveCookedPot}g cooked pot • ${servingsCount} servings`,
    });
    const next = saveKitchenRecipe(created);
    onRecipesChange(next);
    setEditingRecipeId(null);
    setBuilderOpen(false);
    showToast(
      `Saved privately "${created.name}" (${created.calories} kcal per ${created.defaultEatenQty} ${created.defaultEatenUnit}) ✓`
    );
  };

  const handleOneTapLog = (
    recipe: FamilyRecipe,
    unit: PortionUnit,
    qty: number
  ) => {
    const analysis = buildFoodAnalysisFromRecipe(recipe, { unit, qty });
    const id = crypto.randomUUID();
    addStoredScan({
      id,
      primary_food: recipe.name,
      serving_description: analysis.estimatedServingSize.description,
      serving_grams_estimate: analysis.estimatedServingSize.gramsEstimate,
      confidence_score: 97,
      meal_type: "lunch",
      image_data_url: null,
      created_at: new Date().toISOString(),
      confirmed: true,
      analysis,
    });
    void saveFoodScan({
      id,
      analysis,
      mealType: "lunch",
      thumbnailDataUrl: null,
      uploadFile: null,
    }).catch(() => {});
    const updated = incrementKitchenRecipeUse(recipe.id);
    onRecipesChange(updated);
    onMealLogged?.();
    showToast(
      `Logged ${qty} ${unit} "${recipe.name}" (+${analysis.macros.calories.value} kcal, +${analysis.macros.proteinGrams.value}g protein) ✓`
    );
  };

  const handleInspect = (
    recipe: FamilyRecipe,
    unit: PortionUnit,
    qty: number
  ) => {
    const analysis = buildFoodAnalysisFromRecipe(recipe, { unit, qty });
    const id = crypto.randomUUID();
    addStoredScan({
      id,
      primary_food: recipe.name,
      serving_description: analysis.estimatedServingSize.description,
      serving_grams_estimate: analysis.estimatedServingSize.gramsEstimate,
      confidence_score: 97,
      meal_type: "lunch",
      image_data_url: null,
      created_at: new Date().toISOString(),
      confirmed: true,
      analysis,
    });
    router.push(`/overview?scanId=${encodeURIComponent(id)}`);
  };

  return (
    <section
      id="my-kitchen"
      aria-label="My Kitchen and Private Family Recipe Engine"
      className="nv-card space-y-4 p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-[#D97706]/30 bg-[#F59E0B]/10 px-2.5 py-0.5 font-mono text-[10.5px] font-bold uppercase tracking-wider text-[#B45309] dark:text-[#F3CA7A]">
            <BookOpenCheck className="h-3 w-3" />
            My Kitchen • Private Family Recipes
          </div>
          <h2 className="nv-serif text-2xl font-normal text-[var(--nv-ink)] sm:text-3xl">
            Build Once. Tap Any Portion Next Time.
          </h2>
          <p className="max-w-2xl text-xs text-[var(--nv-ink-muted)]">
            Calculate whole home-cooked pots using raw or cooked weights, Hindi/English ingredient search, katori/spoon/roti/gram units, and scale by servings — zero repeated AI calls.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!recipes.some((r) => r.name.toLowerCase().includes("rajma")) && (
            <button
              type="button"
              onClick={handleLoadStarters}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] px-3 py-2 text-xs font-semibold text-[var(--nv-ink)] hover:border-[#059669]"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#059669] dark:text-[#34D399]" />
              Load Mummy&apos;s Rajma &amp; Starters
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              if (!builderOpen && !editingRecipeId) {
                handleLoadRajmaTemplate();
              }
              setBuilderOpen((v) => !v);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#B6842D] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#9E7122] dark:bg-[#E5B869] dark:text-[#0B0B0D]"
          >
            <Plus className="h-3.5 w-3.5" />
            {builderOpen ? "Close Recipe Editor" : "New / Edit Family Recipe"}
          </button>
        </div>
      </div>

      {toast && (
        <div className="rounded-xl border border-[#059669]/35 bg-[#059669]/12 px-3.5 py-2 text-xs font-semibold text-[#059669] dark:text-[#34D399]">
          {toast}
        </div>
      )}

      {builderOpen && (
        <div className="nv-card-nested space-y-4 p-4 text-xs sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--nv-border)] pb-3">
            <div className="flex items-center gap-2">
              <Lock className="h-3.5 w-3.5 text-[#059669] dark:text-[#34D399]" />
              <span className="font-bold text-[var(--nv-ink)]">
                {editingRecipeId ? "Edit & Scale Private Recipe" : "New Private Family Recipe"}
              </span>
            </div>
            <button
              type="button"
              onClick={handleLoadRajmaTemplate}
              className="rounded-lg border border-[var(--nv-border)] bg-[var(--nv-surface)] px-2.5 py-1 text-[11px] font-semibold text-[var(--nv-gold)] hover:border-[var(--nv-gold)]"
            >
              Reset to Mummy&apos;s Rajma Example
            </button>
          </div>

          {/* Recipe Title & Tag */}
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="mb-1 block font-semibold text-[var(--nv-ink-muted)]">
                Recipe Name
              </label>
              <input
                type="text"
                value={recipeName}
                onChange={(e) => setRecipeName(e.target.value)}
                placeholder="e.g., Mummy's Rajma — Family Recipe"
                className="h-9 w-full rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface)] px-3 text-xs text-[var(--nv-ink)] outline-none focus:border-[#059669]"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold text-[var(--nv-ink-muted)]">
                Kitchen Tag
              </label>
              <select
                value={tag}
                onChange={(e) => setTag(e.target.value as KitchenRecipeTag)}
                className="h-9 w-full rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface)] px-2.5 text-xs text-[var(--nv-ink)]"
              >
                <option value="Family Kitchen">Family Kitchen</option>
                <option value="Tiffin Box">Tiffin Box</option>
                <option value="Hostel Recipe">Hostel Recipe</option>
                <option value="Post-Workout">Post-Workout</option>
              </select>
            </div>
          </div>

          {/* Hindi + English Ingredient Search */}
          <div className="space-y-2 rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface)] p-3">
            <label className="block font-semibold text-[var(--nv-ink)]">
              Add Ingredient (Hindi &amp; English Search)
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-[var(--nv-ink-muted)]" />
              <input
                type="text"
                aria-label="Search ingredients in Hindi or English"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Type in Hindi or English: राजमा, pyaaz, टमाटर, tel, आटा, paneer, दाल, roti..."
                className="h-9 w-full rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] pl-8 pr-3 text-xs text-[var(--nv-ink)] outline-none focus:border-[#059669]"
              />
            </div>

            <div className="flex max-h-40 flex-wrap gap-1.5 overflow-y-auto pt-1">
              {filteredIngredients.slice(0, 14).map((ing) => (
                <button
                  key={ing.id}
                  type="button"
                  onClick={() => handleAddIngredient(ing.id)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] px-2.5 py-1 text-[11px] font-medium text-[var(--nv-ink)] transition-colors hover:border-[#059669] hover:text-[#059669] dark:hover:text-[#34D399]"
                >
                  <Plus className="h-3 w-3 shrink-0" />
                  <span>{ing.hindiName || ing.name.split("(")[0].trim()}</span>
                  <span className="text-[10px] text-[var(--nv-ink-muted)]">
                    • {ing.name.split("(")[0].trim()}
                  </span>
                  <span
                    className={`rounded px-1 py-0.2 font-mono text-[9px] font-bold uppercase ${
                      ing.state === "raw"
                        ? "bg-[#F59E0B]/15 text-[#B45309] dark:text-[#F3CA7A]"
                        : "bg-[#059669]/15 text-[#059669] dark:text-[#34D399]"
                    }`}
                  >
                    {ing.state ?? "cooked"}
                  </span>
                </button>
              ))}
              {filteredIngredients.length === 0 && (
                <span className="text-[11px] text-[var(--nv-ink-muted)]">
                  No ingredient matched &ldquo;{searchQuery}&rdquo;. Try rajma, प्याज, टमाटर, dal, oil, or roti.
                </span>
              )}
            </div>
          </div>

          {/* Ingredient Editor Rows */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-[var(--nv-ink)]">
                Recipe Ingredients ({draftItems.length})
              </span>
              <span className="font-mono text-[11px] text-[var(--nv-ink-muted)]">
                Sum: {rawIngredientsGrams} g
              </span>
            </div>

            <div className="space-y-2">
              {draftItems.map((di) => {
                const entry =
                  findKitchenIngredientById(di.dbId) ?? ALL_KITCHEN_INGREDIENTS[0];
                const grams = Math.round(di.qty * di.gramsPerUnit);
                return (
                  <div
                    key={di.uid}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface)] px-3 py-2"
                  >
                    <div className="min-w-[170px] flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="font-semibold text-[var(--nv-ink)]">
                          {entry.name}
                        </span>
                        <span
                          className={`rounded px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase ${
                            di.state === "raw"
                              ? "bg-[#F59E0B]/15 text-[#B45309] dark:text-[#F3CA7A]"
                              : "bg-[#059669]/15 text-[#059669] dark:text-[#34D399]"
                          }`}
                        >
                          {di.state}
                        </span>
                      </div>
                      {entry.hindiName && (
                        <div className="text-[10.5px] text-[var(--nv-ink-muted)]">
                          {entry.hindiName} • {grams} g total
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        aria-label={`Decrease quantity for ${entry.name}`}
                        onClick={() =>
                          setDraftItems((prev) =>
                            prev.map((x) =>
                              x.uid === di.uid
                                ? {
                                    ...x,
                                    qty: Math.max(
                                      x.unit === "g" ? 5 : 0.5,
                                      Math.round(
                                        (x.qty - (x.unit === "g" ? 10 : 0.5)) * 10
                                      ) / 10
                                    ),
                                  }
                                : x
                            )
                          )
                        }
                        className="rounded-lg border border-[var(--nv-border)] p-1.5 text-[var(--nv-ink-muted)] hover:text-[var(--nv-ink)]"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <input
                        type="number"
                        aria-label={`Quantity for ${entry.name}`}
                        min={1}
                        step={di.unit === "g" ? 5 : 0.5}
                        value={di.qty}
                        onChange={(e) => {
                          const val = parseFloat(e.target.value);
                          if (!Number.isFinite(val) || val <= 0) return;
                          setDraftItems((prev) =>
                            prev.map((x) =>
                              x.uid === di.uid ? { ...x, qty: val } : x
                            )
                          );
                        }}
                        className="h-8 w-16 rounded-lg border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] text-center font-mono text-xs font-bold text-[var(--nv-ink)] outline-none"
                      />
                      <button
                        type="button"
                        aria-label={`Increase quantity for ${entry.name}`}
                        onClick={() =>
                          setDraftItems((prev) =>
                            prev.map((x) =>
                              x.uid === di.uid
                                ? {
                                    ...x,
                                    qty:
                                      Math.round(
                                        (x.qty + (x.unit === "g" ? 10 : 0.5)) * 10
                                      ) / 10,
                                  }
                                : x
                            )
                          )
                        }
                        className="rounded-lg border border-[var(--nv-border)] p-1.5 text-[var(--nv-ink-muted)] hover:text-[var(--nv-ink)]"
                      >
                        <Plus className="h-3 w-3" />
                      </button>

                      <select
                        aria-label={`Unit for ${entry.name}`}
                        value={di.unit}
                        onChange={(e) => {
                          const nextUnit = e.target.value as PortionUnit;
                          const nextG = getGramsPerUnitForIngredient(
                            di.dbId,
                            nextUnit
                          );
                          const currentGrams = Math.max(
                            5,
                            Math.round(di.qty * di.gramsPerUnit)
                          );
                          const nextQty =
                            nextUnit === "g"
                              ? currentGrams
                              : Math.max(
                                  0.5,
                                  Math.round((currentGrams / nextG) * 2) / 2
                                );
                          setDraftItems((prev) =>
                            prev.map((x) =>
                              x.uid === di.uid
                                ? {
                                    ...x,
                                    unit: nextUnit,
                                    gramsPerUnit: nextG,
                                    qty: nextQty,
                                  }
                                : x
                            )
                          );
                        }}
                        className="h-8 rounded-lg border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] px-2 text-[11px] font-semibold text-[var(--nv-ink)]"
                      >
                        <option value="g">g (grams)</option>
                        <option value="katori">katori (150g)</option>
                        <option value="spoon">spoon ({getGramsPerUnitForIngredient(di.dbId, "spoon")}g)</option>
                        <option value="roti">roti (35g)</option>
                        <option value="bowl">bowl (200g)</option>
                        <option value="ladle">ladle (60g)</option>
                        <option value="piece">piece</option>
                      </select>

                      <button
                        type="button"
                        onClick={() =>
                          setDraftItems((prev) =>
                            prev.filter((x) => x.uid !== di.uid)
                          )
                        }
                        aria-label={`Remove ${entry.name}`}
                        className="rounded-lg p-1.5 text-[var(--nv-ink-muted)] hover:text-[#EF4444]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Raw -> Cooked Weight Handling & Scale by Servings */}
          <div className="grid gap-3 md:grid-cols-2">
            <div className="space-y-2 rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface)] p-3">
              <div className="flex items-center justify-between">
                <span className="font-bold text-[var(--nv-ink)]">
                  Cooked Pot Weight (Raw → Cooked)
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setAutoSyncCookedWeight((v) => !v);
                    setCookedPotGrams(rawIngredientsGrams);
                  }}
                  className="text-[10.5px] font-semibold text-[#059669] hover:underline dark:text-[#34D399]"
                >
                  Match raw sum ({rawIngredientsGrams} g)
                </button>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  aria-label="Total cooked pot weight in grams"
                  min={20}
                  step={10}
                  value={effectiveCookedPot}
                  onChange={(e) => {
                    setAutoSyncCookedWeight(false);
                    const val = parseFloat(e.target.value);
                    if (Number.isFinite(val) && val > 0) setCookedPotGrams(val);
                  }}
                  className="h-9 w-28 rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] px-3 font-mono text-xs font-bold text-[var(--nv-ink)] outline-none focus:border-[#059669]"
                />
                <span className="text-[11px] text-[var(--nv-ink-muted)]">
                  grams total after cooking (water absorbed/lost doesn&apos;t add calories!)
                </span>
              </div>
            </div>

            <div className="space-y-2 rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface)] p-3">
              <div className="flex items-center gap-1.5 font-bold text-[var(--nv-ink)]">
                <Scale className="h-3.5 w-3.5 text-[var(--nv-gold)]" />
                Scale Recipe by Servings
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)]">
                  <button
                    type="button"
                    aria-label="Scale down recipe servings"
                    onClick={() =>
                      handleScaleDraftByServings(
                        Math.max(1, servingsCount - 1)
                      )
                    }
                    className="px-2.5 py-1.5 text-[var(--nv-ink-muted)] hover:text-[var(--nv-ink)]"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="px-2.5 font-mono text-xs font-bold text-[var(--nv-ink)]">
                    {servingsCount} servings
                  </span>
                  <button
                    type="button"
                    aria-label="Scale up recipe servings"
                    onClick={() =>
                      handleScaleDraftByServings(servingsCount + 1)
                    }
                    className="px-2.5 py-1.5 text-[var(--nv-ink-muted)] hover:text-[var(--nv-ink)]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="flex items-center gap-1">
                  {[0.5, 2].map((mult) => (
                    <button
                      key={mult}
                      type="button"
                      onClick={() =>
                        handleScaleDraftByServings(
                          Math.max(1, Math.round(servingsCount * mult))
                        )
                      }
                      className="rounded-lg border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] px-2 py-1 font-mono text-[10.5px] font-bold text-[var(--nv-ink)] hover:border-[var(--nv-gold)]"
                    >
                      {mult}x Batch
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Default Portion Eaten + Whole Pot vs Serving Live Preview */}
          <div className="grid gap-3 rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface)] p-3.5 sm:grid-cols-2">
            <div className="space-y-1.5">
              <div className="font-bold text-[var(--nv-ink)]">
                Your Typical Serving Size
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  aria-label="Default eaten quantity"
                  min={0.5}
                  step={defaultEatenUnit === "g" ? 25 : 0.5}
                  value={defaultEatenQty}
                  onChange={(e) => {
                    const val = parseFloat(e.target.value);
                    if (Number.isFinite(val) && val > 0) setDefaultEatenQty(val);
                  }}
                  className="h-8 w-20 rounded-lg border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] px-2 font-mono text-xs font-bold text-[var(--nv-ink)]"
                />
                <select
                  aria-label="Default eaten unit"
                  value={defaultEatenUnit}
                  onChange={(e) =>
                    setDefaultEatenUnit(e.target.value as PortionUnit)
                  }
                  className="h-8 flex-1 rounded-lg border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] px-2 text-xs font-semibold text-[var(--nv-ink)]"
                >
                  {PORTION_UNIT_OPTIONS.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.label} ({u.hiLabel})
                    </option>
                  ))}
                </select>
              </div>
              <p className="font-mono text-[10.5px] text-[var(--nv-ink-muted)]">
                Portion = {potPreview.eatenGrams} g ({potPreview.pctOfPot}% of {effectiveCookedPot} g pot)
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2 text-[11px]">
              <div className="rounded-lg bg-[var(--nv-surface-nested)] p-2.5">
                <div className="font-semibold text-[var(--nv-ink-muted)]">
                  Whole Pot ({effectiveCookedPot} g)
                </div>
                <div className="mt-1 font-mono font-bold text-[var(--nv-ink)]">
                  {potPreview.potCal} kcal
                </div>
                <div className="font-mono text-[10px] text-[var(--nv-ink-muted)]">
                  {potPreview.potP}g P • {potPreview.potC}g C • {potPreview.potF}g F
                </div>
              </div>
              <div className="rounded-lg border border-[#059669]/30 bg-[#059669]/10 p-2.5">
                <div className="font-semibold text-[#059669] dark:text-[#34D399]">
                  Per Serving ({potPreview.eatenGrams} g)
                </div>
                <div className="mt-1 font-mono font-bold text-[var(--nv-ink)]">
                  {potPreview.servingCal} kcal
                </div>
                <div className="font-mono text-[10px] text-[var(--nv-ink-muted)]">
                  {potPreview.servingP}g P • {potPreview.servingC}g C • {potPreview.servingF}g F
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--nv-border)] pt-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-semibold text-[var(--nv-ink-muted)]">
                Extra Tadka Oil/Ghee:
              </span>
              {OIL_GHEE_OPTIONS.map((o) => (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => setOilLevel(o.id)}
                  className={`rounded-lg border px-2 py-1 text-[11px] font-semibold ${
                    oilLevel === o.id
                      ? "border-[#D97706] bg-[#F59E0B]/15 text-[var(--nv-ink)]"
                      : "border-[var(--nv-border)] bg-[var(--nv-surface)] text-[var(--nv-ink-muted)]"
                  }`}
                >
                  {o.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleSaveRecipe}
              className="rounded-xl bg-[#059669] px-4 py-2 text-xs font-bold text-white hover:bg-[#047857] dark:bg-[#10B981] dark:text-[#04140E]"
            >
              {editingRecipeId ? "Update Private Recipe" : "Save Private Recipe"}
            </button>
          </div>
        </div>
      )}

      {recipes.length === 0 ? (
        <div className="nv-card-nested flex flex-col items-center justify-center gap-2 p-6 text-center text-xs text-[var(--nv-ink-muted)]">
          <UtensilsCrossed className="h-5 w-5 text-[var(--nv-gold)]" />
          <p>
            No private family recipes yet. Load Mummy&apos;s Rajma starter or build your own recipe using raw/cooked weights and Hindi search above.
          </p>
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {recipes.map((r) => (
            <RecipeCard
              key={r.id}
              recipe={r}
              onLogPortion={handleOneTapLog}
              onEditOrScale={handleEditOrScaleExisting}
              onInspect={handleInspect}
              onDelete={(id) => onRecipesChange(deleteKitchenRecipe(id))}
            />
          ))}
        </div>
      )}
    </section>
  );
}
