"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Camera,
  ChevronRight,
  Coffee,
  Moon,
  Sparkles,
  Sun,
  TrendingUp,
  Utensils,
} from "lucide-react";
import {
  addStoredScan,
  getStoredProfile,
  getStoredScans,
  type StoredFoodScan,
} from "@/lib/local-store";
import { saveFoodScan } from "@/lib/data-store";
import {
  buildDailyCoachBrief,
  getStoredCoachPrefs,
  type CoachRecommendationItem,
} from "@/lib/daily-coach";
import {
  buildFoodAnalysisFromRecipe,
  getKitchenRecipes,
  incrementKitchenRecipeUse,
  type FamilyRecipe,
} from "@/lib/kitchen-memory";
import { DEMO_FOOD_ANALYSIS } from "@/lib/demo-data";
import { INDIAN_FOOD_DB, recalculateAnalysisFromItems } from "@/lib/indian-food-db";
import { useLanguage } from "@/components/language-provider";
import type { MealType, UserProfile } from "@/types/nutrition";

function mealBadgeIcon(mealType: string) {
  switch (mealType) {
    case "breakfast":
      return Coffee;
    case "lunch":
      return Sun;
    case "dinner":
      return Moon;
    default:
      return Utensils;
  }
}

function mealLabelText(mealType: string, hi: boolean): string {
  if (hi) {
    if (mealType === "breakfast") return "नाश्ता";
    if (mealType === "lunch") return "दोपहर का खाना";
    if (mealType === "dinner") return "रात का खाना";
    return "स्नैक";
  }
  if (mealType === "breakfast") return "Breakfast";
  if (mealType === "lunch") return "Lunch";
  if (mealType === "dinner") return "Dinner";
  return "Snack";
}

function isSameLocalDay(iso: string): boolean {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return false;
  const now = new Date();
  return (
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
  );
}

export function TodayDailyHome() {
  const router = useRouter();
  const { language } = useLanguage();
  const isHi = language === "hi";

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [todayScans, setTodayScans] = useState<StoredFoodScan[]>([]);
  const [allScans, setAllScans] = useState<StoredFoodScan[]>([]);
  const [kitchenRecipes, setKitchenRecipes] = useState<FamilyRecipe[]>([]);
  const [toast, setToast] = useState<string | null>(null);
  const [todayDateLabel, setTodayDateLabel] = useState<string>("Today");

  const refreshToday = useCallback(() => {
    try {
      const prof = getStoredProfile();
      const scans = getStoredScans();
      const todays = scans.filter((s) => isSameLocalDay(s.created_at));
      const recipes = getKitchenRecipes();
      setProfile(prof);
      setAllScans(scans);
      setTodayScans(todays);
      setKitchenRecipes(recipes);
    } catch {
      // ignore localStorage read errors
    }
  }, []);

  useEffect(() => {
    queueMicrotask(() => {
      refreshToday();
      try {
        setTodayDateLabel(
          new Date().toLocaleDateString(isHi ? "hi-IN" : "en-IN", {
            weekday: "long",
            day: "numeric",
            month: "short",
          })
        );
      } catch {
        setTodayDateLabel("Today");
      }
    });
  }, [refreshToday, isHi]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  };

  // Totals for Today
  const calTarget = profile?.daily_calorie_target || 2000;
  const protTarget = profile?.daily_protein_target || 75;

  const calLogged = Math.round(
    todayScans.reduce(
      (sum, s) => sum + (s.analysis?.macros?.calories?.value ?? 0),
      0
    )
  );
  const protLogged =
    Math.round(
      todayScans.reduce(
        (sum, s) => sum + (s.analysis?.macros?.proteinGrams?.value ?? 0),
        0
      ) * 10
    ) / 10;
  const carbsLogged =
    Math.round(
      todayScans.reduce(
        (sum, s) => sum + (s.analysis?.macros?.carbohydratesGrams?.value ?? 0),
        0
      ) * 10
    ) / 10;
  const fatLogged =
    Math.round(
      todayScans.reduce(
        (sum, s) => sum + (s.analysis?.macros?.fatGrams?.value ?? 0),
        0
      ) * 10
    ) / 10;
  const fiberLogged =
    Math.round(
      todayScans.reduce(
        (sum, s) => sum + (s.analysis?.macros?.fiberGrams?.value ?? 0),
        0
      ) * 10
    ) / 10;

  const calPct = Math.min(100, Math.round((calLogged / Math.max(1, calTarget)) * 100));
  const protPct = Math.min(100, Math.round((protLogged / Math.max(1, protTarget)) * 100));

  const coachBrief = profile
    ? buildDailyCoachBrief({
        profile,
        scans: allScans,
        prefs: { ...getStoredCoachPrefs(), language: isHi ? "hi" : "en" },
      })
    : null;

  const handleLogCoachMeal = (rec: CoachRecommendationItem) => {
    const id = crypto.randomUUID();
    const hour = new Date().getHours();
    const mealType: MealType =
      hour < 11 ? "breakfast" : hour < 16 ? "lunch" : hour < 19 ? "snack" : "dinner";

    addStoredScan({
      id,
      primary_food: rec.title,
      serving_description: rec.analysis.estimatedServingSize.description,
      serving_grams_estimate: rec.analysis.estimatedServingSize.gramsEstimate,
      confidence_score: 94,
      meal_type: mealType,
      image_data_url: null,
      created_at: new Date().toISOString(),
      confirmed: true,
      analysis: rec.analysis,
    });
    void saveFoodScan({
      id,
      analysis: rec.analysis,
      mealType,
      thumbnailDataUrl: null,
      uploadFile: null,
    }).catch(() => {});
    refreshToday();
    showToast(
      isHi
        ? `"${rec.title}" आज के लॉग में जोड़ा गया ✓`
        : `Logged "${rec.title}" (+${rec.calories} kcal, +${rec.proteinG}g P) ✓`
    );
  };

  const handleOneTapKitchenRecipe = (recipe: FamilyRecipe) => {
    const analysis = buildFoodAnalysisFromRecipe(recipe);
    const id = crypto.randomUUID();
    addStoredScan({
      id,
      primary_food: recipe.name,
      serving_description: analysis.estimatedServingSize.description,
      serving_grams_estimate: recipe.totalGrams,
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
    incrementKitchenRecipeUse(recipe.id);
    refreshToday();
    showToast(`Logged "${recipe.name}" (+${recipe.calories} kcal) ✓`);
  };

  const handleLoadSampleDay = () => {
    const pohaEntry = INDIAN_FOOD_DB.find((e) => e.id === "poha") ?? INDIAN_FOOD_DB[0];
    const breakfastAnalysis = recalculateAnalysisFromItems({
      baseAnalysis: DEMO_FOOD_ANALYSIS,
      items: [
        {
          id: "sample-poha",
          name: "Kanda / Veg Poha",
          category: "Breakfast",
          quantity: 1.2,
          householdUnit: "bowl",
          gramsPerUnit: pohaEntry.gramsPerUnit,
          dbFoodId: "poha",
          confidence: 95,
          confidenceLabel: "high",
          visualCues: "Sample breakfast bowl",
        },
      ],
      oilLevel: "light",
    });

    const rotiEntry = INDIAN_FOOD_DB.find((e) => e.id === "roti_wheat") ?? INDIAN_FOOD_DB[0];
    const dalEntry = INDIAN_FOOD_DB.find((e) => e.id === "dal_toor_tadka") ?? INDIAN_FOOD_DB[0];
    const paneerEntry = INDIAN_FOOD_DB.find((e) => e.id === "paneer_dish") ?? INDIAN_FOOD_DB[0];
    const lunchAnalysis = recalculateAnalysisFromItems({
      baseAnalysis: DEMO_FOOD_ANALYSIS,
      items: [
        {
          id: "sample-roti",
          name: "Whole-Wheat Roti",
          category: "Flatbread",
          quantity: 2,
          householdUnit: "roti",
          gramsPerUnit: rotiEntry.gramsPerUnit,
          dbFoodId: "roti_wheat",
          confidence: 95,
          confidenceLabel: "high",
          visualCues: "Sample 2 rotis",
        },
        {
          id: "sample-dal",
          name: "Yellow Toor Dal",
          category: "Dal",
          quantity: 1.5,
          householdUnit: "katori",
          gramsPerUnit: dalEntry.gramsPerUnit,
          dbFoodId: "dal_toor_tadka",
          confidence: 95,
          confidenceLabel: "high",
          visualCues: "Sample dal bowl",
        },
        {
          id: "sample-paneer",
          name: "Paneer Sabzi",
          category: "Protein",
          quantity: 1,
          householdUnit: "katori",
          gramsPerUnit: paneerEntry.gramsPerUnit,
          dbFoodId: "paneer_dish",
          confidence: 95,
          confidenceLabel: "high",
          visualCues: "Sample paneer katori",
        },
      ],
      oilLevel: "medium",
    });

    addStoredScan({
      id: crypto.randomUUID(),
      primary_food: "Poha (Sample Breakfast)",
      serving_description: "1 bowl Kanda Poha",
      serving_grams_estimate: 215,
      confidence_score: 95,
      meal_type: "breakfast",
      image_data_url: "/demo/moong-chilla.jpg",
      created_at: new Date().toISOString(),
      confirmed: true,
      analysis: breakfastAnalysis,
    });
    addStoredScan({
      id: crypto.randomUUID(),
      primary_food: "Indian Home Thali (Sample Lunch)",
      serving_description: "2 Rotis + Dal + Paneer Sabzi",
      serving_grams_estimate: 435,
      confidence_score: 95,
      meal_type: "lunch",
      image_data_url: "/demo/paneer-thali.jpg",
      created_at: new Date().toISOString(),
      confirmed: true,
      analysis: lunchAnalysis,
    });

    refreshToday();
    showToast("Sample Breakfast & Lunch added to Today's log ✓");
  };

  return (
    <div className="mx-auto max-w-[960px] space-y-5 overflow-x-hidden px-4 pt-4 pb-12 sm:px-6 sm:pt-6">
      {/* Screen Header: Title + ONE Primary Action (Scan Meal) */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs font-semibold uppercase tracking-wider text-[var(--nv-ink-muted)]">
            {todayDateLabel}
          </div>
          <h1 className="nv-serif text-3xl font-normal tracking-tight text-[var(--nv-ink)] sm:text-4xl">
            {isHi ? "आज" : "Today"}
          </h1>
        </div>

        <Link
          href="/scanner"
          className="inline-flex items-center gap-2 rounded-2xl bg-[#059669] px-5 py-3 text-sm font-bold text-white shadow-md transition-colors hover:bg-[#047857] dark:bg-[#10B981] dark:text-[#04140E] dark:hover:bg-[#34D399]"
        >
          <Camera className="h-4 w-4" />
          <span>{isHi ? "भोजन स्कैन करें" : "Scan Meal"}</span>
        </Link>
      </div>

      {toast && (
        <div className="rounded-xl border border-[#059669]/35 bg-[#059669]/12 px-4 py-2.5 text-sm font-semibold text-[#059669] dark:text-[#34D399]">
          {toast}
        </div>
      )}

      {/* Card 1: Daily Nutrition Overview */}
      <section
        aria-label="Daily nutrition overview"
        className="nv-card space-y-5 p-5 sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="nv-serif text-2xl font-normal text-[var(--nv-ink)]">
            {isHi ? "दैनिक पोषण सारांश" : "Daily nutrition overview"}
          </h2>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#059669] hover:underline dark:text-[#34D399]"
          >
            <TrendingUp className="h-3.5 w-3.5" />
            <span>{isHi ? "प्रगति देखें" : "View Progress →"}</span>
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {/* Calories Logged */}
          <div className="nv-card-nested space-y-2.5 p-4">
            <div className="flex items-center justify-between text-xs font-semibold text-[var(--nv-ink-muted)]">
              <span>{isHi ? "लॉग की गई कैलोरी" : "Calories logged"}</span>
              <span className="font-mono text-[#059669] dark:text-[#34D399]">
                {calPct}%
              </span>
            </div>
            <div className="flex items-baseline gap-2 tabular-nums">
              <span className="text-3xl font-extrabold text-[var(--nv-ink)]">
                {calLogged.toLocaleString("en-IN")}
              </span>
              <span className="text-sm font-medium text-[var(--nv-ink-muted)]">
                of {calTarget.toLocaleString("en-IN")} kcal
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--nv-track)]">
              <div
                className="h-full rounded-full bg-[#059669] transition-all duration-500 dark:bg-[#10B981]"
                style={{ width: `${Math.max(todayScans.length > 0 ? 4 : 0, calPct)}%` }}
              />
            </div>
          </div>

          {/* Protein Logged */}
          <div className="nv-card-nested space-y-2.5 p-4">
            <div className="flex items-center justify-between text-xs font-semibold text-[var(--nv-ink-muted)]">
              <span>{isHi ? "लॉग किया गया प्रोटीन" : "Protein logged"}</span>
              <span className="font-mono text-[#D97706] dark:text-[#E5B869]">
                {protPct}%
              </span>
            </div>
            <div className="flex items-baseline gap-2 tabular-nums">
              <span className="text-3xl font-extrabold text-[var(--nv-ink)]">
                {protLogged} g
              </span>
              <span className="text-sm font-medium text-[var(--nv-ink-muted)]">
                of {protTarget} g
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--nv-track)]">
              <div
                className="h-full rounded-full bg-[#B6842D] transition-all duration-500 dark:bg-[#E5B869]"
                style={{ width: `${Math.max(todayScans.length > 0 ? 4 : 0, protPct)}%` }}
              />
            </div>
          </div>
        </div>

        {/* Clean Secondary Macro Summary Row */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--nv-border)] pt-3 text-sm tabular-nums text-[var(--nv-ink-muted)]">
          <div className="flex flex-wrap gap-5">
            <span>
              Carbs: <strong className="text-[var(--nv-ink)]">{carbsLogged} g</strong>
            </span>
            <span>
              Fats: <strong className="text-[var(--nv-ink)]">{fatLogged} g</strong>
            </span>
            <span>
              Fiber: <strong className="text-[#059669] dark:text-[#34D399]">{fiberLogged} g</strong>
            </span>
          </div>
          <span className="text-xs">
            {todayScans.length} {todayScans.length === 1 ? "meal" : "meals"} today
          </span>
        </div>
      </section>

      {/* Card 2: Next Meal Suggestion */}
      <section
        aria-label="Next meal suggestion"
        className="nv-card space-y-4 p-5 sm:p-6"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#059669] dark:text-[#34D399]">
              <Sparkles className="h-3.5 w-3.5" />
              {isHi ? "अगला भोजन सुझाव" : "Next meal suggestion"}
            </div>
            <p className="text-base font-semibold leading-snug text-[var(--nv-ink)]">
              {coachBrief
                ? coachBrief.coachHeadline
                : "Add a protein source to your next meal."}
            </p>
          </div>
          <Link
            href="/dashboard#daily-coach"
            className="shrink-0 text-xs font-semibold text-[var(--nv-gold)] hover:underline"
          >
            Customize Coach &rarr;
          </Link>
        </div>

        {coachBrief && coachBrief.recommendations.length > 0 && (
          <div className="grid gap-3 sm:grid-cols-2">
            {coachBrief.recommendations.slice(0, 2).map((rec) => (
              <div
                key={rec.id}
                className="nv-card-nested flex min-w-0 items-center justify-between gap-3 p-3.5"
              >
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="truncate text-sm font-bold text-[var(--nv-ink)]">
                    {rec.title}
                  </div>
                  <div className="font-mono text-xs text-[var(--nv-ink-muted)] tabular-nums">
                    {rec.calories} kcal •{" "}
                    <span className="font-semibold text-[#059669] dark:text-[#34D399]">
                      {rec.proteinG}g Protein
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleLogCoachMeal(rec)}
                  className="shrink-0 rounded-xl bg-[#059669]/12 px-3 py-2 text-xs font-bold text-[#059669] hover:bg-[#059669]/20 dark:text-[#34D399]"
                >
                  + Log
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Card 3: Today's Meals */}
      <section
        aria-label="Today's meals"
        className="nv-card space-y-4 p-5 sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="nv-serif text-2xl font-normal text-[var(--nv-ink)]">
            {isHi ? "आज के भोजन" : "Today's meals"}
          </h2>
          <Link
            href="/history"
            className="text-xs font-semibold text-[var(--nv-ink-muted)] hover:text-[var(--nv-ink)]"
          >
            {isHi ? "पूरा इतिहास →" : "All History →"}
          </Link>
        </div>

        {todayScans.length === 0 ? (
          <div className="nv-card-nested flex flex-col items-start justify-between gap-4 p-5 sm:flex-row sm:items-center">
            <div className="space-y-1">
              <div className="text-sm font-bold text-[var(--nv-ink)]">
                {isHi
                  ? "आज अभी तक कोई भोजन लॉग नहीं है"
                  : "No meals logged yet today"}
              </div>
              <p className="text-xs text-[var(--nv-ink-muted)]">
                Tap <strong>Scan Meal</strong> above to analyze your breakfast or lunch photo, or load an example Indian day to explore.
              </p>
            </div>
            <button
              type="button"
              onClick={handleLoadSampleDay}
              className="shrink-0 rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface)] px-3.5 py-2 text-xs font-semibold text-[var(--nv-gold)] hover:border-[var(--nv-gold)]"
            >
              Load Sample Day (Poha + Thali)
            </button>
          </div>
        ) : (
          <div className="space-y-2.5">
            {todayScans.map((scan) => {
              const Icon = mealBadgeIcon(scan.meal_type);
              const cal = Math.round(scan.analysis?.macros?.calories?.value ?? 0);
              const prot = Math.round(
                scan.analysis?.macros?.proteinGrams?.value ?? 0
              );
              return (
                <button
                  key={scan.id}
                  type="button"
                  onClick={() =>
                    router.push(`/overview?scanId=${encodeURIComponent(scan.id)}`)
                  }
                  className="nv-card-nested flex w-full items-center justify-between gap-3 p-3.5 text-left transition-colors hover:border-[#059669]"
                >
                  <div className="flex min-w-0 items-center gap-3.5">
                    {scan.image_data_url ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={scan.image_data_url}
                        alt={scan.primary_food}
                        className="h-12 w-12 shrink-0 rounded-xl border border-[var(--nv-border)] object-cover"
                      />
                    ) : (
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface)] text-[#059669] dark:text-[#34D399]">
                        <Icon className="h-5 w-5" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="text-xs font-semibold uppercase tracking-wider text-[var(--nv-ink-muted)]">
                        {mealLabelText(scan.meal_type, isHi)}
                      </div>
                      <div className="truncate text-base font-bold text-[var(--nv-ink)]">
                        {scan.primary_food}
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2.5">
                    <div className="text-right font-mono tabular-nums">
                      <div className="text-sm font-bold text-[var(--nv-ink)]">
                        {cal} kcal
                      </div>
                      <div className="text-xs text-[#059669] dark:text-[#34D399]">
                        {prot} g P
                      </div>
                    </div>
                    <ChevronRight className="h-4 w-4 text-[var(--nv-ink-muted)]" />
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* Saved My Kitchen 1-Tap Repeat Strip */}
        {kitchenRecipes.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 border-t border-[var(--nv-border)] pt-3 text-xs">
            <span className="font-semibold text-[var(--nv-gold)]">
              My Kitchen 1-Tap:
            </span>
            {kitchenRecipes.slice(0, 3).map((rec) => (
              <button
                key={rec.id}
                type="button"
                onClick={() => handleOneTapKitchenRecipe(rec)}
                className="rounded-full border border-[#D97706]/35 bg-[#F59E0B]/10 px-3 py-1 font-semibold text-[#B45309] hover:bg-[#F59E0B]/20 dark:text-[#F3CA7A]"
              >
                + {rec.name} ({rec.calories} kcal)
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Bottom Cohesive Shortcuts Bar: Plan, Food DNA & Body Journey */}
      <div className="grid gap-3 sm:grid-cols-3">
        <Link
          href="/dashboard#weekly-plan"
          className="nv-card flex items-center justify-between gap-3 p-4 transition-colors hover:border-[#059669]"
        >
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-[#059669] dark:text-[#34D399]">
              Plan &amp; My Kitchen
            </div>
            <div className="mt-0.5 text-sm font-bold text-[var(--nv-ink)]">
              ₹100/Day Budget Meal Planner
            </div>
          </div>
          <ArrowRight className="h-4 w-4 shrink-0 text-[var(--nv-ink-muted)]" />
        </Link>

        <Link
          href="/dna"
          className="nv-card flex items-center justify-between gap-3 p-4 transition-colors hover:border-[#059669]"
        >
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-[#059669] dark:text-[#34D399]">
              Signature Report
            </div>
            <div className="mt-0.5 text-sm font-bold text-[var(--nv-ink)]">
              NutriVision Food DNA
            </div>
          </div>
          <ArrowRight className="h-4 w-4 shrink-0 text-[var(--nv-ink-muted)]" />
        </Link>

        <Link
          href="/overview?tab=anatomy"
          className="nv-card flex items-center justify-between gap-3 p-4 transition-colors hover:border-[var(--nv-gold)]"
        >
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-[var(--nv-gold)]">
              NutriVision Body Journey
            </div>
            <div className="mt-0.5 text-sm font-bold text-[var(--nv-ink)]">
              Explore 2D/3D Digestion &amp; Organs
            </div>
          </div>
          <ArrowRight className="h-4 w-4 shrink-0 text-[var(--nv-ink-muted)]" />
        </Link>
      </div>
    </div>
  );
}
