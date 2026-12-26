"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { BookOpenCheck, Plus, Sparkles, Trash2, UtensilsCrossed } from "lucide-react";
import {
  buildFoodAnalysisFromRecipe,
  createRecipeFromItems,
  deleteKitchenRecipe,
  incrementKitchenRecipeUse,
  loadStarterFamilyRecipes,
  saveKitchenRecipe,
  type FamilyRecipe,
  type KitchenRecipeTag,
} from "@/lib/kitchen-memory";
import {
  INDIAN_FOOD_DB,
  OIL_GHEE_OPTIONS,
  type OilGheeLevel,
} from "@/lib/indian-food-db";
import { addStoredScan } from "@/lib/local-store";
import { saveFoodScan } from "@/lib/data-store";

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
  const [recipeName, setRecipeName] = useState("");
  const [tag, setTag] = useState<KitchenRecipeTag>("Family Kitchen");
  const [oilLevel, setOilLevel] = useState<OilGheeLevel>("light");
  const [selectedItems, setSelectedItems] = useState<
    Array<{ dbId: string; qty: number }>
  >([
    { dbId: "roti_wheat", qty: 2 },
    { dbId: "dal_toor_tadka", qty: 1 },
  ]);
  const [addDbId, setAddDbId] = useState(INDIAN_FOOD_DB[3].id);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  };

  const handleLoadStarters = () => {
    const next = loadStarterFamilyRecipes();
    onRecipesChange(next);
    showToast("Loaded 3 starter Indian home recipes!");
  };

  const handleSaveNewRecipe = () => {
    if (!recipeName.trim()) {
      showToast("Enter a recipe name (e.g., Mom's Dal & 2 Rotis).");
      return;
    }
    const items = selectedItems.map((si, idx) => {
      const db = INDIAN_FOOD_DB.find((d) => d.id === si.dbId) ?? INDIAN_FOOD_DB[0];
      return {
        id: `${Date.now()}-${idx}-${db.id}`,
        name: db.name,
        category: db.category,
        quantity: si.qty,
        householdUnit: db.householdUnit,
        gramsPerUnit: db.gramsPerUnit,
        dbFoodId: db.id,
        confidence: 100,
        confidenceLabel: "high" as const,
        visualCues: `Saved kitchen item: ${si.qty} ${db.householdUnit}`,
      };
    });
    const created = createRecipeFromItems({
      name: recipeName,
      tag,
      items,
      oilLevel,
    });
    const next = saveKitchenRecipe(created);
    onRecipesChange(next);
    setRecipeName("");
    setBuilderOpen(false);
    showToast(`Saved "${created.name}" (${created.calories} kcal) to My Kitchen!`);
  };

  const handleOneTapLog = (recipe: FamilyRecipe) => {
    const analysis = buildFoodAnalysisFromRecipe(recipe);
    const id = crypto.randomUUID();
    addStoredScan({
      id,
      primary_food: recipe.name,
      serving_description: analysis.estimatedServingSize.description,
      serving_grams_estimate: recipe.totalGrams,
      confidence_score: 96,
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
    showToast(`Logged "${recipe.name}" (+${recipe.calories} kcal) for today ✓`);
  };

  const handleDelete = (id: string) => {
    onRecipesChange(deleteKitchenRecipe(id));
  };

  return (
    <section
      id="my-kitchen"
      aria-label="My Kitchen and Family Recipe Memory"
      className="nv-card space-y-4 p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-[#D97706]/30 bg-[#F59E0B]/10 px-2.5 py-0.5 font-mono text-[10.5px] font-bold uppercase tracking-wider text-[#B45309] dark:text-[#F3CA7A]">
            <BookOpenCheck className="h-3 w-3" />
            My Kitchen • Family Recipe Memory
          </div>
          <h2 className="nv-serif text-2xl font-normal text-[var(--nv-ink)] sm:text-3xl">
            1-Tap Home &amp; Tiffin Recipes
          </h2>
          <p className="text-xs text-[var(--nv-ink-muted)]">
            Save your family&apos;s exact dal, sabzi, tiffin, or hostel recipes once for accurate 1-tap logging without re-scanning every day.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {recipes.length === 0 && (
            <button
              type="button"
              onClick={handleLoadStarters}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] px-3 py-2 text-xs font-semibold text-[var(--nv-ink)] hover:border-[#059669]"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#059669] dark:text-[#34D399]" />
              Load Sample Home Recipes
            </button>
          )}
          <button
            type="button"
            onClick={() => setBuilderOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#B6842D] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#9E7122] dark:bg-[#E5B869] dark:text-[#0B0B0D]"
          >
            <Plus className="h-3.5 w-3.5" />
            {builderOpen ? "Close Builder" : "New Home Recipe"}
          </button>
        </div>
      </div>

      {toast && (
        <div className="rounded-xl border border-[#059669]/35 bg-[#059669]/12 px-3.5 py-2 text-xs font-semibold text-[#059669] dark:text-[#34D399]">
          {toast}
        </div>
      )}

      {builderOpen && (
        <div className="nv-card-nested space-y-3 p-4 text-xs">
          <div className="grid gap-2.5 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="mb-1 block font-semibold text-[var(--nv-ink-muted)]">
                Recipe Name
              </label>
              <input
                type="text"
                value={recipeName}
                onChange={(e) => setRecipeName(e.target.value)}
                placeholder="e.g., Mom's Moong Dal & 2 Phulkas"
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

          <div className="space-y-1.5">
            <div className="font-semibold text-[var(--nv-ink-muted)]">Ingredients</div>
            <div className="flex flex-wrap gap-1.5">
              {selectedItems.map((si, idx) => {
                const db = INDIAN_FOOD_DB.find((d) => d.id === si.dbId) ?? INDIAN_FOOD_DB[0];
                return (
                  <div
                    key={`${si.dbId}-${idx}`}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[var(--nv-border)] bg-[var(--nv-surface)] px-2.5 py-1"
                  >
                    <span className="font-medium text-[var(--nv-ink)]">
                      {si.qty} {db.householdUnit} {db.name.split(" ")[0]}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedItems((prev) =>
                          prev.filter((_, i) => i !== idx)
                        )
                      }
                      aria-label={`Remove ${db.name}`}
                      className="text-[var(--nv-ink-muted)] hover:text-[#EF4444]"
                    >
                      ×
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <select
                value={addDbId}
                onChange={(e) => setAddDbId(e.target.value)}
                className="h-8 min-w-[200px] flex-1 rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface)] px-2.5 text-xs text-[var(--nv-ink)]"
              >
                {INDIAN_FOOD_DB.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.name} (1 {e.householdUnit} • {e.gramsPerUnit}g)
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() =>
                  setSelectedItems((prev) => {
                    const existIdx = prev.findIndex((p) => p.dbId === addDbId);
                    if (existIdx !== -1) {
                      return prev.map((p, i) =>
                        i === existIdx ? { ...p, qty: p.qty + 1 } : p
                      );
                    }
                    return [...prev, { dbId: addDbId, qty: 1 }];
                  })
                }
                className="h-8 rounded-xl border border-[#059669]/35 bg-[#059669]/12 px-3 font-bold text-[#059669] dark:text-[#34D399]"
              >
                + Add Ingredient
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--nv-border)] pt-2.5">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-[var(--nv-ink-muted)]">Oil/Ghee:</span>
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
              onClick={handleSaveNewRecipe}
              className="rounded-xl bg-[#059669] px-4 py-2 text-xs font-bold text-white hover:bg-[#047857] dark:bg-[#10B981] dark:text-[#04140E]"
            >
              Save Recipe
            </button>
          </div>
        </div>
      )}

      {recipes.length === 0 ? (
        <div className="nv-card-nested flex flex-col items-center justify-center gap-2 p-6 text-center text-xs text-[var(--nv-ink-muted)]">
          <UtensilsCrossed className="h-5 w-5 text-[var(--nv-gold)]" />
          <p>
            No saved home recipes yet. Save any edited thali from Results, build one above, or load starter Indian home recipes to test 1-tap logging.
          </p>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {recipes.map((r) => (
            <div
              key={r.id}
              className="nv-card-nested flex flex-col justify-between gap-3 p-4 text-xs"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full border border-[var(--nv-border)] bg-[var(--nv-surface)] px-2 py-0.5 text-[10px] font-semibold text-[var(--nv-gold)]">
                    {r.tag}
                  </span>
                  <span className="font-mono text-[10px] text-[var(--nv-ink-muted)]">
                    Used {r.usageCount}x
                  </span>
                </div>
                <h3 className="text-sm font-bold text-[var(--nv-ink)]">{r.name}</h3>
                <p className="line-clamp-2 text-[11px] text-[var(--nv-ink-muted)]">
                  {r.items
                    .map((i) => `${i.quantity} ${i.householdUnit} ${i.name.split(" ")[0]}`)
                    .join(" + ")}
                </p>
                <div className="flex gap-2 pt-1 font-mono text-[11px] font-semibold tabular-nums text-[var(--nv-ink)]">
                  <span>{r.calories} kcal</span>
                  <span className="text-[#059669] dark:text-[#34D399]">{r.proteinG}g P</span>
                  <span>{r.carbsG}g C</span>
                  <span>{r.fatG}g F</span>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 border-t border-[var(--nv-border)] pt-2.5">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleOneTapLog(r)}
                    className="rounded-lg bg-[#059669] px-3 py-1.5 text-[11px] font-bold text-white hover:bg-[#047857] dark:bg-[#10B981] dark:text-[#04140E]"
                  >
                    + Log Today
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const analysis = buildFoodAnalysisFromRecipe(r);
                      const id = crypto.randomUUID();
                      addStoredScan({
                        id,
                        primary_food: r.name,
                        serving_description: analysis.estimatedServingSize.description,
                        serving_grams_estimate: r.totalGrams,
                        confidence_score: 96,
                        meal_type: "lunch",
                        image_data_url: null,
                        created_at: new Date().toISOString(),
                        confirmed: true,
                        analysis,
                      });
                      router.push(`/overview?scanId=${encodeURIComponent(id)}`);
                    }}
                    className="rounded-lg border border-[var(--nv-border)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--nv-ink)] hover:border-[var(--nv-gold)]"
                  >
                    Inspect
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => handleDelete(r.id)}
                  aria-label={`Delete recipe ${r.name}`}
                  className="rounded-lg p-1.5 text-[var(--nv-ink-muted)] hover:text-[#EF4444]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
