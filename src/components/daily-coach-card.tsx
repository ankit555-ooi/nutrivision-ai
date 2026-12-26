"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Check,
  MessageSquareText,
  SlidersHorizontal,
  Sparkles,
  Trophy,
  Utensils,
} from "lucide-react";
import {
  AVAILABLE_INGREDIENT_CHIPS,
  buildDailyCoachBrief,
  DEFAULT_COACH_PREFS,
  getStoredCoachPrefs,
  saveStoredCoachPrefs,
  type CoachCookTime,
  type CoachDietType,
  type CoachLanguage,
  type CoachLocation,
  type CoachPreferences,
  type CoachRecommendationItem,
  type CoachRegion,
} from "@/lib/daily-coach";
import { addStoredScan, type StoredFoodScan } from "@/lib/local-store";
import { saveFoodScan, type CloudAwareScan } from "@/lib/data-store";
import type { FoodScanRecord, UserProfile } from "@/types/nutrition";

const COMMON_ALLERGIES = [
  "Dairy / Lactose",
  "Wheat / Gluten",
  "Soy",
  "Eggs",
  "Peanuts",
] as const;

export function DailyCoachCard({
  profile,
  scans,
  onQuickLogQuery,
  onMealLogged,
  onToggleAllergy,
}: {
  profile: UserProfile;
  scans: Array<CloudAwareScan | FoodScanRecord | StoredFoodScan>;
  onQuickLogQuery?: (query: string) => void;
  onMealLogged?: () => void;
  onToggleAllergy?: (allergy: string) => void;
}) {
  const router = useRouter();
  const [prefs, setPrefs] = useState<CoachPreferences>(DEFAULT_COACH_PREFS);
  const [filtersOpen, setFiltersOpen] = useState(true);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const loaded = getStoredCoachPrefs();
    queueMicrotask(() => setPrefs(loaded));
  }, []);

  const updatePrefs = (patch: Partial<CoachPreferences>) => {
    setPrefs((prev) => {
      const next = { ...prev, ...patch };
      saveStoredCoachPrefs(next);
      return next;
    });
  };

  const toggleIngredient = (ing: string) => {
    const exists = prefs.availableIngredients.includes(ing);
    updatePrefs({
      availableIngredients: exists
        ? prefs.availableIngredients.filter((i) => i !== ing)
        : [...prefs.availableIngredients, ing],
    });
  };

  const brief = useMemo(
    () => buildDailyCoachBrief({ profile, scans, prefs }),
    [profile, scans, prefs]
  );

  const handleLogRecommendation = (rec: CoachRecommendationItem, inspectAfter = false) => {
    const id = crypto.randomUUID();
    addStoredScan({
      id,
      primary_food: rec.title,
      serving_description: rec.analysis.estimatedServingSize.description,
      serving_grams_estimate: rec.totalGrams,
      confidence_score: 96,
      meal_type: brief.nextMealType,
      image_data_url: null,
      created_at: new Date().toISOString(),
      confirmed: true,
      analysis: rec.analysis,
    });
    void saveFoodScan({
      id,
      analysis: rec.analysis,
      mealType: brief.nextMealType,
      thumbnailDataUrl: null,
      uploadFile: null,
    }).catch(() => {});
    onMealLogged?.();
    if (inspectAfter) {
      router.push(`/overview?scanId=${encodeURIComponent(id)}`);
      return;
    }
    setToast(`Logged "${rec.title}" (+${rec.calories} kcal, +${rec.proteinG}g protein) ✓`);
    setTimeout(() => setToast(null), 3500);
  };

  return (
    <section
      id="daily-coach"
      aria-label="NutriVision Daily Coach"
      className="nv-card space-y-4 border-[#059669]/35 p-5 sm:p-6 dark:border-[#10B981]/30"
    >
      {/* Header Row + Trilingual Switch + Streak */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full border border-[#059669]/30 bg-[#059669]/12 px-2.5 py-0.5 font-mono text-[10.5px] font-bold uppercase tracking-wider text-[#059669] dark:text-[#34D399]">
              <Sparkles className="h-3 w-3" />
              NutriVision Daily Coach
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-[#D97706]/30 bg-[#F59E0B]/10 px-2.5 py-0.5 font-mono text-[10.5px] font-bold text-[#B45309] dark:text-[#F3CA7A]">
              <Trophy className="h-3 w-3" />
              {brief.streakDays}d Streak
            </span>
          </div>
          <h2 className="nv-serif text-2xl font-normal text-[var(--nv-ink)] sm:text-3xl">
            {brief.greetingTitle}
          </h2>
          <p className="text-xs leading-relaxed text-[var(--nv-ink)]">
            {brief.coachHeadline}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* English / Hindi / Hinglish Selector */}
          <div className="inline-flex rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] p-0.5 text-[11px]">
            {(
              [
                { id: "en", label: "English" },
                { id: "hi", label: "हिंदी" },
                { id: "hinglish", label: "Hinglish" },
              ] as const
            ).map((l) => (
              <button
                key={l.id}
                type="button"
                onClick={() => updatePrefs({ language: l.id as CoachLanguage })}
                className={`rounded-lg px-2.5 py-1 font-semibold ${
                  prefs.language === l.id
                    ? "bg-[#059669] text-white dark:bg-[#10B981] dark:text-[#04140E]"
                    : "text-[var(--nv-ink-muted)] hover:text-[var(--nv-ink)]"
                }`}
              >
                {l.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setFiltersOpen((v) => !v)}
            className="inline-flex items-center gap-1 rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] px-3 py-1.5 text-xs font-semibold text-[var(--nv-ink)] hover:border-[#059669]"
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-[#059669] dark:text-[#34D399]" />
            {filtersOpen ? "Hide Filters" : "Preferences & Budget"}
          </button>

          <Link
            href="/chat"
            className="inline-flex items-center gap-1 rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] px-3 py-1.5 text-xs font-semibold text-[var(--nv-ink)] hover:border-[#059669]"
          >
            <MessageSquareText className="h-3.5 w-3.5 text-[#059669] dark:text-[#34D399]" />
            Ask Coach
          </Link>
        </div>
      </div>

      {/* Live Protein & Energy Progress Bar */}
      <div className="nv-card-nested space-y-2 p-3.5 tabular-nums">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-bold text-[var(--nv-ink)]">
            Today&apos;s Protein Progress: {brief.eatenProtein} / {brief.targetProtein} g
          </span>
          <span className="font-mono font-bold text-[#059669] dark:text-[#34D399]">
            {brief.proteinPct}%
          </span>
        </div>
        <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--nv-track)]">
          <div
            style={{ width: `${Math.max(4, brief.proteinPct)}%` }}
            className="h-full rounded-full bg-[#059669] transition-all duration-500 dark:bg-[#10B981]"
          />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--nv-ink-muted)]">
          <span>
            Remaining: <strong>{brief.remainingCalories} kcal</strong> ({brief.eatenCalories}/{brief.targetCalories}) •{" "}
            <strong>{brief.remainingProtein}g protein</strong> •{" "}
            <strong>{brief.remainingFiber}g fiber</strong>
          </span>
          <span>Logged today: {brief.todayMealsCount} meal(s)</span>
        </div>

        {brief.isLogIncomplete && (
          <div className="flex items-start gap-1.5 rounded-lg border border-[#D97706]/30 bg-[#F59E0B]/8 px-2.5 py-1.5 text-[11px] text-[#B45309] dark:text-[#F3CA7A]">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>{brief.incompleteLogNote}</span>
          </div>
        )}
      </div>

      {/* Interactive Coach Controls: Diet, Place, Budget (₹), Time, Region, Ingredients & Allergies */}
      {filtersOpen && (
        <div className="nv-card-nested space-y-3 p-3.5 text-xs">
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
            <div>
              <label className="mb-1 block text-[10.5px] font-semibold uppercase text-[var(--nv-ink-muted)]">
                Diet Preference
              </label>
              <select
                aria-label="Diet Preference"
                value={prefs.diet}
                onChange={(e) => updatePrefs({ diet: e.target.value as CoachDietType })}
                className="h-8 w-full rounded-lg border border-[var(--nv-border)] bg-[var(--nv-surface)] px-2 text-xs text-[var(--nv-ink)]"
              >
                <option value="vegetarian">Vegetarian</option>
                <option value="vegan">Vegan</option>
                <option value="egg">Eggitarian (Veg + Egg)</option>
                <option value="non_veg">Non-Vegetarian</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[10.5px] font-semibold uppercase text-[var(--nv-ink-muted)]">
                Where You Are
              </label>
              <select
                aria-label="Location Context"
                value={prefs.location}
                onChange={(e) => updatePrefs({ location: e.target.value as CoachLocation })}
                className="h-8 w-full rounded-lg border border-[var(--nv-border)] bg-[var(--nv-surface)] px-2 text-xs text-[var(--nv-ink)]"
              >
                <option value="home">Home Kitchen</option>
                <option value="hostel">Hostel / PG</option>
                <option value="office">Office / Tiffin</option>
                <option value="travel">Travel / Transit</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[10.5px] font-semibold uppercase text-[var(--nv-ink-muted)]">
                Daily Food Budget (₹)
              </label>
              <select
                aria-label="Daily Food Budget"
                value={prefs.dailyBudgetInr}
                onChange={(e) => updatePrefs({ dailyBudgetInr: Number(e.target.value) })}
                className="h-8 w-full rounded-lg border border-[var(--nv-border)] bg-[var(--nv-surface)] px-2 text-xs text-[var(--nv-ink)]"
              >
                <option value={60}>Tight Budget (≤ ₹60/meal)</option>
                <option value={120}>Everyday Home (≤ ₹120)</option>
                <option value={250}>Moderate (≤ ₹250)</option>
                <option value={500}>Flexible Budget</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[10.5px] font-semibold uppercase text-[var(--nv-ink-muted)]">
                Cooking Time
              </label>
              <select
                aria-label="Cooking Time"
                value={prefs.cookTime}
                onChange={(e) => updatePrefs({ cookTime: e.target.value as CoachCookTime })}
                className="h-8 w-full rounded-lg border border-[var(--nv-border)] bg-[var(--nv-surface)] px-2 text-xs text-[var(--nv-ink)]"
              >
                <option value="no_cook">No-Cook (0–5 min)</option>
                <option value="quick">Quick (10–15 min)</option>
                <option value="full">Full Cook (25+ min)</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[10.5px] font-semibold uppercase text-[var(--nv-ink-muted)]">
                Regional Style
              </label>
              <select
                aria-label="Regional Cuisine"
                value={prefs.region}
                onChange={(e) => updatePrefs({ region: e.target.value as CoachRegion })}
                className="h-8 w-full rounded-lg border border-[var(--nv-border)] bg-[var(--nv-surface)] px-2 text-xs text-[var(--nv-ink)]"
              >
                <option value="all">All Indian</option>
                <option value="north">North Indian</option>
                <option value="south">South Indian</option>
                <option value="east_west">East / West Indian</option>
              </select>
            </div>
          </div>

          {/* Available Ingredients Multi-Select */}
          <div className="space-y-1">
            <span className="text-[10.5px] font-semibold uppercase text-[var(--nv-ink-muted)]">
              Ingredients On Hand:
            </span>
            <div className="flex flex-wrap gap-1.5">
              {AVAILABLE_INGREDIENT_CHIPS.map((ing) => {
                const active = prefs.availableIngredients.includes(ing);
                return (
                  <button
                    key={ing}
                    type="button"
                    onClick={() => toggleIngredient(ing)}
                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors ${
                      active
                        ? "border-[#059669] bg-[#059669] text-white dark:border-[#10B981] dark:bg-[#10B981] dark:text-[#04140E]"
                        : "border-[var(--nv-border)] bg-[var(--nv-surface)] text-[var(--nv-ink-muted)] hover:text-[var(--nv-ink)]"
                    }`}
                  >
                    {active ? "✓ " : "+ "}
                    {ing}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Active Allergy Exclusions */}
          {onToggleAllergy && (
            <div className="flex flex-wrap items-center gap-1.5 border-t border-[var(--nv-border)] pt-2">
              <span className="text-[10.5px] font-semibold uppercase text-[var(--nv-ink-muted)]">
                Exclude Allergens:
              </span>
              {COMMON_ALLERGIES.map((al) => {
                const excluded = profile.food_allergies.includes(al);
                return (
                  <button
                    key={al}
                    type="button"
                    onClick={() => onToggleAllergy(al)}
                    className={`rounded-full border px-2.5 py-0.5 text-[10.5px] font-semibold ${
                      excluded
                        ? "border-[#EF4444]/45 bg-[#EF4444]/12 text-[#B91C1C] dark:text-[#FCA5A5]"
                        : "border-[var(--nv-border)] bg-[var(--nv-surface)] text-[var(--nv-ink-muted)]"
                    }`}
                  >
                    {excluded ? `✕ No ${al}` : al}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {toast && (
        <div className="rounded-xl border border-[#059669]/35 bg-[#059669]/12 px-3.5 py-2 text-xs font-semibold text-[#059669] dark:text-[#34D399]">
          {toast}
        </div>
      )}

      {/* Ranked Practical Meal Recommendations ("What should I eat next?") */}
      <div className="grid gap-3 md:grid-cols-3">
        {brief.recommendations.map((rec, idx) => (
          <div
            key={rec.id}
            className={`nv-card-nested flex flex-col justify-between gap-3 p-4 text-xs ${
              idx === 0 ? "border-[#059669]/45 dark:border-[#10B981]/40" : ""
            }`}
          >
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-1">
                <span className="inline-flex items-center gap-1 rounded-full bg-[#059669]/12 px-2 py-0.5 text-[10px] font-bold text-[#059669] dark:text-[#34D399]">
                  <Utensils className="h-2.5 w-2.5" />
                  {idx === 0 ? "Best Next Choice" : idx === 1 ? "Quick Alternative" : "Backup Option"}
                </span>
                <span className="font-mono text-[11px] font-bold tabular-nums text-[var(--nv-ink)]">
                  {rec.calories} kcal • {rec.proteinG}g P
                </span>
              </div>

              <h3 className="text-sm font-bold text-[var(--nv-ink)]">{rec.title}</h3>

              <div className="flex flex-wrap gap-1">
                {rec.tags.slice(0, 2).map((t) => (
                  <span
                    key={t}
                    className="rounded bg-[var(--nv-surface)] px-1.5 py-0.5 text-[10px] text-[var(--nv-ink-muted)]"
                  >
                    {t}
                  </span>
                ))}
              </div>

              <p className="text-[11.5px] leading-snug text-[var(--nv-ink-muted)]">
                {rec.reason}
              </p>
              <p className="text-[10.5px] font-medium text-[var(--nv-gold)]">
                {rec.portionAdvice}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 border-t border-[var(--nv-border)] pt-2.5">
              <button
                type="button"
                onClick={() => handleLogRecommendation(rec, false)}
                className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-[#059669] px-3 py-1.5 text-[11px] font-bold text-white hover:bg-[#047857] dark:bg-[#10B981] dark:text-[#04140E]"
              >
                <Check className="h-3 w-3" />
                Log This Meal
              </button>
              <button
                type="button"
                onClick={() => handleLogRecommendation(rec, true)}
                className="rounded-lg border border-[var(--nv-border)] bg-[var(--nv-surface)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--nv-ink)] hover:border-[var(--nv-gold)]"
              >
                Adjust
              </button>
              {onQuickLogQuery && (
                <button
                  type="button"
                  onClick={() => onQuickLogQuery(rec.queryForScanner)}
                  className="rounded-lg border border-[var(--nv-border)] px-2 py-1.5 text-[10.5px] text-[var(--nv-ink-muted)] hover:text-[var(--nv-ink)]"
                >
                  Scan
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
