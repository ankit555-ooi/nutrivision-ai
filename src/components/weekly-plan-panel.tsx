"use client";

import { useMemo, useState } from "react";
import {
  CalendarDays,
  CheckSquare,
  Crown,
  Repeat,
  ShoppingBasket,
  Sparkles,
  Square,
  Utensils,
} from "lucide-react";
import {
  buildAdaptiveWeeklyPlan,
  type PlanStyleMode,
} from "@/lib/weekly-planner";
import type { FamilyRecipe } from "@/lib/kitchen-memory";
import type { CloudAwareScan } from "@/lib/data-store";
import type { FoodScanRecord, UserProfile } from "@/types/nutrition";

const DAY_LUNCH_SWAPS = [
  "2 dry wheat phulkas + 1 katori rajma + cucumber raita",
  "1 katori moong dal + small bowl steamed rice + bhindi sabzi + dahi",
  "2 besan/moong chillas + paneer bhurji + kachumber",
];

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
  const [style, setStyle] = useState<PlanStyleMode>("vegetarian");
  const [activeTab, setActiveTab] = useState<"plan" | "shopping" | "swaps">("plan");
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>({});
  const [lunchSwaps, setLunchSwaps] = useState<Record<string, number>>({});
  const [optedBeta, setOptedBeta] = useState(false);

  const plan = useMemo(
    () => buildAdaptiveWeeklyPlan({ profile, scans, style, kitchenRecipes }),
    [profile, scans, style, kitchenRecipes]
  );

  const cycleLunchSwap = (day: string) => {
    setLunchSwaps((prev) => ({
      ...prev,
      [day]: ((prev[day] ?? -1) + 1) % DAY_LUNCH_SWAPS.length,
    }));
  };

  const toggleGrocery = (item: string) => {
    setCheckedItems((prev) => ({ ...prev, [item]: !prev[item] }));
  };

  const handleJoinBeta = async () => {
    setOptedBeta(true);
    try {
      await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: "Weekly Plan Beta",
          role: "User",
          rating: 5,
          likedMost: "Adaptive Weekly Indian Meal Plan",
          message: `2-week Weekly Plan validation signup (style: ${style}, logged meals: ${scans.length})`,
        }),
      });
    } catch {
      // ignore network error
    }
  };

  return (
    <section
      id="weekly-plan"
      className="nv-card space-y-4 border-[#059669]/35 p-5 sm:p-6 dark:border-[#10B981]/30"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-[#D97706]/35 bg-[#F59E0B]/10 px-2.5 py-0.5 font-mono text-[10.5px] font-bold tracking-wider text-[#B45309] dark:text-[#F3CA7A]">
            <Crown className="h-3 w-3" />
            PRO PROMISE • ₹149 / MONTH CONCEPT
          </div>
          <h2 className="nv-serif text-2xl font-normal text-[var(--nv-ink)] sm:text-3xl">
            {plan.planTitle}
          </h2>
          <p className="text-xs text-[var(--nv-ink-muted)]">
            {plan.adaptationSummary} Built directly from your preferences, budget mode, and actual logged meals.
          </p>
        </div>

        <button
          type="button"
          onClick={handleJoinBeta}
          disabled={optedBeta}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#059669] px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#047857] disabled:opacity-75 dark:bg-[#10B981] dark:text-[#04140E] dark:hover:bg-[#34D399]"
        >
          <Sparkles className="h-3.5 w-3.5" />
          {optedBeta ? "Beta Interest Saved ✓" : "Use Weekly Plan (2-Week Test)"}
        </button>
      </div>

      {/* Real Log-Driven Insights Strip */}
      <div className="rounded-xl border border-[#059669]/25 bg-[#059669]/8 p-3 text-xs space-y-1">
        <div className="font-bold text-[#059669] dark:text-[#34D399]">
          Adapted from Your Recent Logs:
        </div>
        <ul className="space-y-0.5 text-[var(--nv-ink)]">
          {plan.logInsights.map((line) => (
            <li key={line}>• {line}</li>
          ))}
        </ul>
      </div>

      {/* Budget & Preference Filters + Sub-Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[var(--nv-border)] pb-3">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: "vegetarian", label: "Vegetarian" },
              { id: "hostel", label: "Hostel / No-Cook" },
              { id: "low_cost", label: "Low-Cost Staple" },
              { id: "standard", label: "Mixed Home" },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setStyle(opt.id)}
              className={`rounded-full border px-3 py-1 text-[11.5px] font-semibold transition-colors ${
                style === opt.id
                  ? "border-[#059669] bg-[#059669] text-white dark:border-[#10B981] dark:bg-[#10B981] dark:text-[#04140E]"
                  : "border-[var(--nv-border)] bg-[var(--nv-surface-nested)] text-[var(--nv-ink-muted)] hover:text-[var(--nv-ink)]"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="inline-flex rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] p-0.5 text-xs">
          <button
            type="button"
            onClick={() => setActiveTab("plan")}
            className={`inline-flex items-center gap-1 rounded-lg px-3 py-1 font-semibold ${
              activeTab === "plan"
                ? "bg-[var(--nv-surface)] text-[var(--nv-ink)] shadow-sm"
                : "text-[var(--nv-ink-muted)]"
            }`}
          >
            <CalendarDays className="h-3.5 w-3.5" />
            7-Day Plan
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("shopping")}
            className={`inline-flex items-center gap-1 rounded-lg px-3 py-1 font-semibold ${
              activeTab === "shopping"
                ? "bg-[var(--nv-surface)] text-[var(--nv-ink)] shadow-sm"
                : "text-[var(--nv-ink-muted)]"
            }`}
          >
            <ShoppingBasket className="h-3.5 w-3.5" />
            Shopping List
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("swaps")}
            className={`inline-flex items-center gap-1 rounded-lg px-3 py-1 font-semibold ${
              activeTab === "swaps"
                ? "bg-[var(--nv-surface)] text-[var(--nv-ink)] shadow-sm"
                : "text-[var(--nv-ink-muted)]"
            }`}
          >
            <Utensils className="h-3.5 w-3.5" />
            Substitutions
          </button>
        </div>
      </div>

      {/* Tab Content */}
      {activeTab === "plan" && (
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {plan.days.map((d) => {
            const swapIdx = lunchSwaps[d.day];
            const effectiveLunch =
              swapIdx !== undefined ? DAY_LUNCH_SWAPS[swapIdx] : d.lunch;
            return (
              <div
                key={d.day}
                className="nv-card-nested flex flex-col justify-between gap-2 p-3.5 text-xs"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[var(--nv-ink)]">{d.day}</span>
                    <span className="rounded bg-[var(--nv-surface)] px-1.5 py-0.5 text-[10px] text-[#059669] dark:text-[#34D399]">
                      {d.focusNote}
                    </span>
                  </div>
                  <div className="space-y-1 text-[11.5px] text-[var(--nv-ink-muted)]">
                    <div>
                      <strong className="text-[var(--nv-ink)]">B:</strong> {d.breakfast}
                    </div>
                    <div>
                      <strong className="text-[var(--nv-ink)]">L:</strong> {effectiveLunch}
                    </div>
                    <div>
                      <strong className="text-[var(--nv-ink)]">S:</strong> {d.snack}
                    </div>
                    <div>
                      <strong className="text-[var(--nv-ink)]">D:</strong> {d.dinner}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-1.5 border-t border-[var(--nv-border)] pt-2 text-[10.5px]">
                  <button
                    type="button"
                    onClick={() => cycleLunchSwap(d.day)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--nv-border)] bg-[var(--nv-surface)] px-2 py-1 font-semibold text-[var(--nv-ink)] hover:border-[var(--nv-gold)]"
                  >
                    <Repeat className="h-3 w-3 text-[var(--nv-gold)]" />
                    Swap Lunch
                  </button>
                  {onQuickLogSlot && (
                    <button
                      type="button"
                      onClick={() => onQuickLogSlot(effectiveLunch)}
                      className="rounded-lg bg-[#059669]/12 px-2.5 py-1 font-bold text-[#059669] hover:bg-[#059669]/20 dark:text-[#34D399]"
                    >
                      Scan / Log Slot
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {activeTab === "shopping" && (
        <div className="grid gap-3 md:grid-cols-3">
          {plan.shoppingList.map((group) => (
            <div
              key={group.category}
              className="nv-card-nested space-y-2 p-3.5 text-xs"
            >
              <div className="font-bold text-[var(--nv-gold)]">{group.category}</div>
              <ul className="space-y-1.5">
                {group.items.map((item) => {
                  const done = Boolean(checkedItems[item]);
                  return (
                    <li key={item}>
                      <button
                        type="button"
                        onClick={() => toggleGrocery(item)}
                        className={`flex w-full items-start gap-2 text-left transition-opacity ${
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
                        <span>{item}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      )}

      {activeTab === "swaps" && (
        <div className="grid gap-2.5 sm:grid-cols-3">
          {plan.substitutions.map((sub) => (
            <div
              key={sub.insteadOf}
              className="nv-card-nested space-y-1.5 p-3.5 text-xs"
            >
              <div className="text-[11px] text-[var(--nv-ink-muted)] line-through">
                Instead of: {sub.insteadOf}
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
      )}
    </section>
  );
}
