"use client";

import { useMemo, useState } from "react";
import {
  BarChart3,
  CalendarDays,
  CheckSquare,
  Crown,
  IndianRupee,
  Minus,
  Plus,
  Repeat,
  ShieldCheck,
  ShoppingBasket,
  SkipForward,
  Sparkles,
  Square,
  Utensils,
} from "lucide-react";
import {
  buildAdaptiveWeeklyPlan,
  PLANNER_AVAILABLE_FOODS,
  type MealSlotKey,
  type PlannerCookTime,
  type PlannerDietType,
  type PlannerPlaceMode,
  type PlannerSlot,
} from "@/lib/weekly-planner";
import type { FamilyRecipe } from "@/lib/kitchen-memory";
import type { CloudAwareScan } from "@/lib/data-store";
import type { FoodScanRecord, UserProfile } from "@/types/nutrition";
import { ProUpgradeModal } from "@/components/pro-upgrade-modal";

export function WeeklyPlanPanel({
  profile,
  scans,
  kitchenRecipes = [],
  onQuickLogSlot,
}: {
  profile: UserProfile;
  scans: Array<CloudAwareScan | FoodScanRecord>;
  kitchenRecipes?: FamilyRecipe[];
  onQuickLogSlot?: (mealDescription: string) => void;
}) {
  const [dailyBudgetInr, setDailyBudgetInr] = useState<number>(100);
  const [dietType, setDietType] = useState<PlannerDietType>("vegetarian");
  const [placeMode, setPlaceMode] = useState<PlannerPlaceMode>("hostel");
  const [cookingTime, setCookingTime] = useState<PlannerCookTime>("no_cook");
  const [availableFoods, setAvailableFoods] = useState<string[]>([
    ...PLANNER_AVAILABLE_FOODS,
  ]);
  const [slotOverrides, setSlotOverrides] = useState<
    Record<string, { skipped?: boolean; qtyScale?: number; swapIdx?: number }>
  >({});
  const [userPrices, setUserPrices] = useState<Record<string, number>>({});
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>({});
  const [activeTab, setActiveTab] = useState<"plan" | "shopping" | "report">(
    "plan"
  );
  const [proModalOpen, setProModalOpen] = useState(false);

  const plan = useMemo(
    () =>
      buildAdaptiveWeeklyPlan({
        profile,
        scans,
        config: {
          dailyBudgetInr,
          dietType,
          placeMode,
          cookingTime,
          availableFoods,
          slotOverrides,
        },
        kitchenRecipes,
      }),
    [
      profile,
      scans,
      dailyBudgetInr,
      dietType,
      placeMode,
      cookingTime,
      availableFoods,
      slotOverrides,
      kitchenRecipes,
    ]
  );

  const updateSlotOverride = (
    day: string,
    slot: MealSlotKey,
    patch: Partial<{ skipped: boolean; qtyScale: number; swapIdx: number }>
  ) => {
    const key = `${day}:${slot}`;
    setSlotOverrides((prev) => ({
      ...prev,
      [key]: { ...prev[key], ...patch },
    }));
  };

  const toggleAvailableFood = (food: string) => {
    setAvailableFoods((prev) =>
      prev.includes(food)
        ? prev.length > 1
          ? prev.filter((f) => f !== food)
          : prev
        : [...prev, food]
    );
  };

  const toggleGrocery = (id: string) => {
    setCheckedItems((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const customWeeklyTotalInr = plan.shoppingItems.reduce((sum, item) => {
    const custom = userPrices[item.id];
    return sum + (typeof custom === "number" && custom >= 0 ? custom : item.localEstimateInr);
  }, 0);

  const renderSlotRow = (day: string, label: string, slotData: PlannerSlot) => (
    <div
      key={slotData.slot}
      className={`space-y-1 rounded-xl border px-2.5 py-2 transition-colors ${
        slotData.skipped
          ? "border-dashed border-[var(--nv-border)] bg-[var(--nv-surface)] opacity-60"
          : slotData.adaptedNote
            ? "border-[#059669]/40 bg-[#059669]/10"
            : "border-[var(--nv-border)] bg-[var(--nv-surface)]"
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1 text-[11.5px]">
          <span className="font-bold text-[var(--nv-ink)]">{label}: </span>
          <span className={slotData.skipped ? "line-through text-[var(--nv-ink-muted)]" : "text-[var(--nv-ink)]"}>
            {slotData.title}
          </span>
          <div className="mt-0.5 font-mono text-[10px] text-[var(--nv-ink-muted)]">
            {slotData.skipped
              ? "Skipped — remaining day meals adapted"
              : `${slotData.quantityHint} • ${slotData.calories} kcal • ${slotData.proteinG}g P • ~₹${slotData.localEstInr} est.`}
          </div>
          {slotData.adaptedNote && !slotData.skipped && (
            <div className="mt-0.5 text-[10px] font-semibold text-[#059669] dark:text-[#34D399]">
              {slotData.adaptedNote}
            </div>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-1 pt-0.5 text-[10px]">
        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label={`Decrease quantity for ${day} ${slotData.slot}`}
            disabled={slotData.skipped}
            onClick={() =>
              updateSlotOverride(day, slotData.slot, {
                qtyScale: Math.max(0.5, Math.round((slotData.qtyScale - 0.5) * 10) / 10),
              })
            }
            className="rounded border border-[var(--nv-border)] px-1.5 py-0.5 text-[var(--nv-ink-muted)] hover:text-[var(--nv-ink)] disabled:opacity-40"
          >
            <Minus className="h-2.5 w-2.5" />
          </button>
          <span className="font-mono font-bold text-[var(--nv-ink)]">
            {slotData.qtyScale}x
          </span>
          <button
            type="button"
            aria-label={`Increase quantity for ${day} ${slotData.slot}`}
            disabled={slotData.skipped}
            onClick={() =>
              updateSlotOverride(day, slotData.slot, {
                qtyScale: Math.min(2, Math.round((slotData.qtyScale + 0.5) * 10) / 10),
              })
            }
            className="rounded border border-[var(--nv-border)] px-1.5 py-0.5 text-[var(--nv-ink-muted)] hover:text-[var(--nv-ink)] disabled:opacity-40"
          >
            <Plus className="h-2.5 w-2.5" />
          </button>
        </div>

        <div className="flex items-center gap-1">
          {!slotData.skipped && slotData.alternatives.length > 0 && (
            <button
              type="button"
              onClick={() => {
                const cur = slotOverrides[`${day}:${slotData.slot}`]?.swapIdx ?? -1;
                updateSlotOverride(day, slotData.slot, { swapIdx: cur + 1 });
              }}
              className="inline-flex items-center gap-0.5 rounded border border-[var(--nv-border)] px-1.5 py-0.5 font-semibold text-[var(--nv-ink)] hover:border-[var(--nv-gold)]"
            >
              <Repeat className="h-2.5 w-2.5 text-[var(--nv-gold)]" />
              Swap
            </button>
          )}
          <button
            type="button"
            onClick={() =>
              updateSlotOverride(day, slotData.slot, {
                skipped: !slotData.skipped,
              })
            }
            className={`inline-flex items-center gap-0.5 rounded border px-1.5 py-0.5 font-semibold ${
              slotData.skipped
                ? "border-[#059669]/40 bg-[#059669]/15 text-[#059669] dark:text-[#34D399]"
                : "border-[var(--nv-border)] text-[var(--nv-ink-muted)] hover:text-[var(--nv-ink)]"
            }`}
          >
            <SkipForward className="h-2.5 w-2.5" />
            {slotData.skipped ? "Restore" : "Skip"}
          </button>
          {onQuickLogSlot && !slotData.skipped && (
            <button
              type="button"
              onClick={() => onQuickLogSlot(slotData.title)}
              className="rounded bg-[#059669]/12 px-1.5 py-0.5 font-bold text-[#059669] hover:bg-[#059669]/20 dark:text-[#34D399]"
            >
              Log
            </button>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <section
      id="weekly-plan"
      aria-label="NutriVision Pro Smart Indian Budget Meal Planner"
      className="nv-card space-y-4 border-[#059669]/35 p-5 sm:p-6 dark:border-[#10B981]/30"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-[#D97706]/35 bg-[#F59E0B]/10 px-2.5 py-0.5 font-mono text-[10.5px] font-bold tracking-wider text-[#B45309] dark:text-[#F3CA7A]">
            <Crown className="h-3 w-3" />
            NUTRIVISION PRO • ₹149 / MONTH FLAGSHIP SYSTEM
          </div>
          <h2 className="nv-serif text-2xl font-normal text-[var(--nv-ink)] sm:text-3xl">
            {plan.planTitle}
          </h2>
          <p className="text-xs text-[var(--nv-ink-muted)]">
            {plan.adaptationSummary}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setProModalOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#B6842D] px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#9E7122] dark:bg-[#E5B869] dark:text-[#0B0B0D]"
        >
          <Sparkles className="h-3.5 w-3.5" />
          Explore Pro (₹149/mo) &amp; Cost Model
        </button>
      </div>

      {/* Indian Budget Mode Controls */}
      <div className="nv-card-nested space-y-3 p-3.5 text-xs">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {/* Daily Budget Input */}
          <div>
            <label className="mb-1 flex items-center gap-1 font-semibold text-[var(--nv-ink-muted)]">
              <IndianRupee className="h-3 w-3 text-[#059669]" />
              Daily Food Budget (₹/day)
            </label>
            <div className="flex items-center gap-1.5">
              <input
                type="number"
                aria-label="Daily food budget in rupees"
                min={50}
                max={600}
                step={10}
                value={dailyBudgetInr}
                onChange={(e) => {
                  const val = parseFloat(e.target.value);
                  if (Number.isFinite(val) && val >= 40) setDailyBudgetInr(val);
                }}
                className="h-8 w-20 rounded-lg border border-[var(--nv-border)] bg-[var(--nv-surface)] px-2 font-mono font-bold text-[var(--nv-ink)] outline-none focus:border-[#059669]"
              />
              {[80, 100, 150, 200].map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => setDailyBudgetInr(amt)}
                  className={`rounded-lg border px-2 py-1 font-mono text-[10.5px] font-bold ${
                    dailyBudgetInr === amt
                      ? "border-[#059669] bg-[#059669]/15 text-[#059669] dark:text-[#34D399]"
                      : "border-[var(--nv-border)] bg-[var(--nv-surface)] text-[var(--nv-ink-muted)]"
                  }`}
                >
                  ₹{amt}
                </button>
              ))}
            </div>
          </div>

          {/* Diet Preference */}
          <div>
            <label className="mb-1 block font-semibold text-[var(--nv-ink-muted)]">
              Diet Mode
            </label>
            <select
              aria-label="Weekly planner diet mode"
              value={dietType}
              onChange={(e) => setDietType(e.target.value as PlannerDietType)}
              className="h-8 w-full rounded-lg border border-[var(--nv-border)] bg-[var(--nv-surface)] px-2 text-xs font-semibold text-[var(--nv-ink)]"
            >
              <option value="vegetarian">Vegetarian</option>
              <option value="vegan">Vegan</option>
              <option value="egg">Eggitarian (Veg + Egg)</option>
              <option value="non_veg">Non-Vegetarian</option>
            </select>
          </div>

          {/* Place Mode */}
          <div>
            <label className="mb-1 block font-semibold text-[var(--nv-ink-muted)]">
              Kitchen Setup
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              {(
                [
                  { id: "hostel", label: "Hostel" },
                  { id: "home", label: "Home Kitchen" },
                ] as const
              ).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPlaceMode(p.id)}
                  className={`h-8 rounded-lg border px-2 text-[11px] font-semibold ${
                    placeMode === p.id
                      ? "border-[#059669] bg-[#059669] text-white dark:bg-[#10B981] dark:text-[#04140E]"
                      : "border-[var(--nv-border)] bg-[var(--nv-surface)] text-[var(--nv-ink-muted)]"
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {/* Cooking Time */}
          <div>
            <label className="mb-1 block font-semibold text-[var(--nv-ink-muted)]">
              Cooking Time
            </label>
            <select
              aria-label="Weekly planner cooking time"
              value={cookingTime}
              onChange={(e) => setCookingTime(e.target.value as PlannerCookTime)}
              className="h-8 w-full rounded-lg border border-[var(--nv-border)] bg-[var(--nv-surface)] px-2 text-xs font-semibold text-[var(--nv-ink)]"
            >
              <option value="no_cook">No-Cook (0–5 min)</option>
              <option value="quick_15">Quick Cook (10–15 min)</option>
              <option value="full_cook">Full Home Cook (25m+)</option>
            </select>
          </div>
        </div>

        {/* Available Foods Toggle Chips */}
        <div className="space-y-1">
          <span className="font-semibold text-[var(--nv-ink-muted)]">
            Available Pantry Staples:
          </span>
          <div className="flex flex-wrap gap-1.5">
            {PLANNER_AVAILABLE_FOODS.map((food) => {
              const active = availableFoods.includes(food);
              return (
                <button
                  key={food}
                  type="button"
                  onClick={() => toggleAvailableFood(food)}
                  className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold transition-colors ${
                    active
                      ? "border-[#059669] bg-[#059669]/12 text-[#059669] dark:text-[#34D399]"
                      : "border-[var(--nv-border)] bg-[var(--nv-surface)] text-[var(--nv-ink-muted)]"
                  }`}
                >
                  {active ? "✓ " : ""}{food}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Safety & Honest Local Cost Estimate Banner */}
      <div className="flex items-start gap-2 rounded-xl border border-[#059669]/25 bg-[#059669]/8 px-3.5 py-2.5 text-[11.5px] text-[var(--nv-ink)]">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#059669] dark:text-[#34D399]" />
        <div className="space-y-0.5">
          <div>{plan.safetyGuardrailNote}</div>
          <div className="text-[11px] text-[var(--nv-ink-muted)]">
            {plan.logInsights[0]}
          </div>
        </div>
      </div>

      {/* Sub-Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--nv-border)] pb-3">
        <div className="inline-flex flex-wrap rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] p-0.5 text-xs">
          <button
            type="button"
            onClick={() => setActiveTab("plan")}
            className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 font-semibold ${
              activeTab === "plan"
                ? "bg-[var(--nv-surface)] text-[var(--nv-ink)] shadow-sm"
                : "text-[var(--nv-ink-muted)]"
            }`}
          >
            <CalendarDays className="h-3.5 w-3.5" />
            7-Day Adaptive Plan
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("shopping")}
            className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 font-semibold ${
              activeTab === "shopping"
                ? "bg-[var(--nv-surface)] text-[var(--nv-ink)] shadow-sm"
                : "text-[var(--nv-ink-muted)]"
            }`}
          >
            <ShoppingBasket className="h-3.5 w-3.5" />
            Budget Grocery List (~₹{customWeeklyTotalInr} est.)
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("report")}
            className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 font-semibold ${
              activeTab === "report"
                ? "bg-[var(--nv-surface)] text-[var(--nv-ink)] shadow-sm"
                : "text-[var(--nv-ink-muted)]"
            }`}
          >
            <BarChart3 className="h-3.5 w-3.5" />
            Weekly Report &amp; Swaps
          </button>
        </div>

        <span className="text-[11px] font-medium text-[var(--nv-ink-muted)]">
          Tip: Click <strong>Skip</strong> on Lunch to see Dinner adapt live!
        </span>
      </div>

      {/* Tab 1: 7-Day Interactive Budget & Skip-Adaptive Plan */}
      {activeTab === "plan" && (
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {plan.days.map((d) => (
            <div
              key={d.day}
              className={`nv-card-nested flex flex-col justify-between gap-2.5 p-3.5 text-xs ${
                d.hasAdaptation ? "border-[#059669]/45" : ""
              }`}
            >
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <span className="text-sm font-bold text-[var(--nv-ink)]">
                    {d.day}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-bold ${
                      d.dayEstInr <= dailyBudgetInr
                        ? "bg-[#059669]/15 text-[#059669] dark:text-[#34D399]"
                        : "bg-[#F59E0B]/15 text-[#B45309] dark:text-[#F3CA7A]"
                    }`}
                  >
                    ~₹{d.dayEstInr} est. • {d.dayTotalCalories} kcal • {d.dayTotalProteinG}g P
                  </span>
                </div>

                <div className="space-y-1.5">
                  {renderSlotRow(d.day, "B", d.breakfast)}
                  {renderSlotRow(d.day, "L", d.lunch)}
                  {renderSlotRow(d.day, "S", d.snack)}
                  {renderSlotRow(d.day, "D", d.dinner)}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Tab 2: Budget Grocery List with User-Entered Market Prices */}
      {activeTab === "shopping" && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] px-3.5 py-2.5 text-xs">
            <span className="text-[var(--nv-ink-muted)]">
              Prices start as <strong className="text-[var(--nv-ink)]">local bazaar estimates (not verified vendor quotes)</strong>—enter your own local price below to calculate exact weekly spend.
            </span>
            <span className="font-mono font-bold text-[#059669] dark:text-[#34D399]">
              Week Total: ₹{customWeeklyTotalInr} (~₹{Math.round(customWeeklyTotalInr / 7)}/day)
            </span>
          </div>

          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {plan.shoppingItems.map((item) => {
              const done = Boolean(checkedItems[item.id]);
              const curPrice = userPrices[item.id] ?? item.localEstimateInr;
              return (
                <div
                  key={item.id}
                  className="nv-card-nested flex flex-col justify-between gap-2 p-3 text-xs"
                >
                  <button
                    type="button"
                    onClick={() => toggleGrocery(item.id)}
                    className={`flex w-full items-start gap-2 text-left ${
                      done
                        ? "text-[var(--nv-ink-muted)] line-through opacity-60"
                        : "text-[var(--nv-ink)]"
                    }`}
                  >
                    {done ? (
                      <CheckSquare className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#059669]" />
                    ) : (
                      <Square className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--nv-ink-muted)]" />
                    )}
                    <div>
                      <div className="font-semibold">{item.name}</div>
                      <div className="text-[10.5px] text-[var(--nv-ink-muted)]">
                        {item.category} • {item.qtyLabel}
                      </div>
                    </div>
                  </button>

                  <div className="flex items-center justify-between gap-2 border-t border-[var(--nv-border)] pt-2">
                    <span className="text-[10px] text-[var(--nv-ink-muted)]">
                      {userPrices[item.id] !== undefined
                        ? "Your entered price"
                        : `Local est. (~₹${item.localEstimateInr})`}
                    </span>
                    <div className="flex items-center gap-1">
                      <span className="text-[11px] font-bold text-[var(--nv-ink-muted)]">₹</span>
                      <input
                        type="number"
                        aria-label={`Your price for ${item.name}`}
                        min={0}
                        step={5}
                        value={curPrice}
                        onChange={(e) => {
                          const v = parseFloat(e.target.value);
                          if (Number.isFinite(v) && v >= 0) {
                            setUserPrices((prev) => ({ ...prev, [item.id]: v }));
                          }
                        }}
                        className="h-7 w-16 rounded-lg border border-[var(--nv-border)] bg-[var(--nv-surface)] px-2 text-right font-mono text-xs font-bold text-[var(--nv-ink)]"
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Tab 3: Weekly Nutrition Trends Report & Practical Swaps */}
      {activeTab === "report" && (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="nv-card-nested p-3.5 text-xs">
              <div className="text-[var(--nv-ink-muted)]">Logged Scans Analyzed</div>
              <div className="mt-1 font-mono text-xl font-bold text-[var(--nv-ink)]">
                {plan.weeklyReport.mealsLoggedCount}
              </div>
              <div className="mt-0.5 text-[10.5px] text-[var(--nv-ink-muted)]">
                Real logged meals (no invented data)
              </div>
            </div>
            <div className="nv-card-nested p-3.5 text-xs">
              <div className="text-[var(--nv-ink-muted)]">Avg Calories / Meal</div>
              <div className="mt-1 font-mono text-xl font-bold text-[var(--nv-ink)]">
                {plan.weeklyReport.avgLoggedCalories !== null
                  ? `${plan.weeklyReport.avgLoggedCalories} kcal`
                  : "—"}
              </div>
            </div>
            <div className="nv-card-nested p-3.5 text-xs">
              <div className="text-[var(--nv-ink-muted)]">Avg Protein / Meal</div>
              <div className="mt-1 font-mono text-xl font-bold text-[#059669] dark:text-[#34D399]">
                {plan.weeklyReport.avgLoggedProtein !== null
                  ? `${plan.weeklyReport.avgLoggedProtein} g`
                  : "—"}
              </div>
              <div className="mt-0.5 text-[10.5px] text-[var(--nv-ink-muted)]">
                Daily goal: {plan.weeklyReport.proteinTargetG} g
              </div>
            </div>
            <div className="nv-card-nested p-3.5 text-xs">
              <div className="text-[var(--nv-ink-muted)]">Top Repeated Meal</div>
              <div className="mt-1 truncate text-sm font-bold text-[var(--nv-ink)]">
                {plan.weeklyReport.topRepeatedFood || "None logged yet"}
              </div>
              <div className="mt-0.5 text-[10.5px] text-[var(--nv-ink-muted)]">
                {plan.weeklyReport.highSodiumCount} high-sodium watch(es)
              </div>
            </div>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-3">
            {plan.subs.map((sub) => (
              <div
                key={sub.insteadOf}
                className="nv-card-nested space-y-1.5 p-3.5 text-xs"
              >
                <div className="flex items-center gap-1.5 text-[11px] text-[var(--nv-ink-muted)] line-through">
                  <Utensils className="h-3 w-3 shrink-0" />
                  <span>Instead of: {sub.insteadOf}</span>
                </div>
                <div className="font-bold text-[#059669] dark:text-[#34D399]">
                  Use: {sub.useThis}
                </div>
                <p className="text-[11px] text-[var(--nv-ink-muted)]">
                  {sub.whyItHelps}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      <ProUpgradeModal
        open={proModalOpen}
        onClose={() => setProModalOpen(false)}
      />
    </section>
  );
}
