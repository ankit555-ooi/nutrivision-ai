"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  Camera,
  Cloud,
  Droplets,
  Flame,
  GitCompareArrows,
  HardDrive,
  Loader2,
  MessageSquareText,
  Printer,
  ShieldCheck,
  Target,
  User,
} from "lucide-react";
import {
  DEFAULT_PROFILE,
  getStoredProfile,
  getStoredSavedFoods,
  getStoredScans,
} from "@/lib/local-store";
import {
  getLocalDateKey,
  loadFoodScans,
  loadSavedFoods,
  loadUserProfile,
  saveUserProfile,
  type CloudAwareScan,
} from "@/lib/data-store";
import { FITNESS_GOAL_LABELS, type FitnessGoal, type UserProfile } from "@/types/nutrition";
import { computeIndianBmi } from "@/lib/nutrition-helpers";
import { useRouter } from "next/navigation";
import { EmptyState } from "@/components/ui/primitives";
import { CloudStatusBanner } from "@/components/cloud-status-banner";
import { useAuth } from "@/components/auth-provider";
import { DailyCoachCard } from "@/components/daily-coach-card";
import { MyKitchenPanel } from "@/components/my-kitchen-panel";
import { WeeklyPlanPanel } from "@/components/weekly-plan-panel";
import {
  getKitchenRecipes,
  loadPrivateKitchenRecipesFromCloud,
  type FamilyRecipe,
} from "@/lib/kitchen-memory";

const WeeklyTrendsChart = dynamic(
  () =>
    import("@/components/nutrition-charts").then((m) => m.WeeklyTrendsChart),
  {
    ssr: false,
    loading: () => (
      <div className="h-64 w-full animate-pulse rounded-xl bg-[var(--nv-surface-muted)]" />
    ),
  }
);

export default function DashboardPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [scans, setScans] = useState<CloudAwareScan[]>([]);
  const [kitchenRecipes, setKitchenRecipes] = useState<FamilyRecipe[]>([]);
  const [savedCount, setSavedCount] = useState(0);
  const [dataSource, setDataSource] = useState<"cloud" | "local">("local");
  const [todayKey, setTodayKey] = useState<string>("");
  const [waterGlasses, setWaterGlasses] = useState<number>(0);
  const [dayBuckets, setDayBuckets] = useState<
    Array<{ key: string; dateLabel: string }>
  >([]);

  const updateHydration = (delta: number) => {
    setWaterGlasses((prev) => {
      const next = Math.max(0, Math.min(12, prev + delta));
      if (typeof window !== "undefined" && todayKey) {
        try {
          window.localStorage.setItem(`nutrivision-water-${todayKey}`, String(next));
        } catch {
          // ignore storage quota errors
        }
      }
      return next;
    });
  };

  const loadDashboard = useCallback(async () => {
    const now = new Date();
    const buckets: Array<{ key: string; dateLabel: string }> = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      buckets.push({
        key: getLocalDateKey(d),
        dateLabel: d.toLocaleDateString(undefined, { weekday: "short" }),
      });
    }

    const localToday = getLocalDateKey(now);
    setTodayKey(localToday);
    setDayBuckets(buckets);
    if (typeof window !== "undefined") {
      try {
        const storedWater = window.localStorage.getItem(
          `nutrivision-water-${localToday}`
        );
        if (storedWater !== null) {
          const parsed = Number(storedWater);
          if (!Number.isNaN(parsed)) setWaterGlasses(parsed);
        }
      } catch {
        // ignore storage errors
      }
    }

    // Paint local storage immediately (0ms perceived load) before cloud refresh
    setProfile(getStoredProfile());
    setScans(
      getStoredScans().map((s) => ({ ...s, source: "local" as const }))
    );
    setKitchenRecipes(getKitchenRecipes());
    setSavedCount(getStoredSavedFoods().length);
    setLoading(false);

    const [profRes, scansRes, savedRes, cloudKitchenRes] = await Promise.all([
      loadUserProfile(),
      loadFoodScans(),
      loadSavedFoods(),
      loadPrivateKitchenRecipesFromCloud(),
    ]);

    setProfile(profRes.profile);
    setScans(scansRes.scans);
    setSavedCount(savedRes.items.length);
    if (cloudKitchenRes && cloudKitchenRes.length > 0) {
      setKitchenRecipes(cloudKitchenRes);
    }
    setDataSource(scansRes.source);
  }, []);

  useEffect(() => {
    if (!authLoading) {
      queueMicrotask(() => {
        void loadDashboard();
      });
    }
  }, [authLoading, user?.id, loadDashboard]);

  const todayTotals = useMemo(() => {
    if (!todayKey) {
      return {
        calories: 0,
        protein: 0,
        carbs: 0,
        fat: 0,
        fiber: 0,
        mealsCount: 0,
      };
    }
    return scans.reduce(
      (acc, scan) => {
        if (getLocalDateKey(scan.created_at) !== todayKey) return acc;
        const m = scan.analysis.macros;
        return {
          calories: acc.calories + Number(m.calories.value || 0),
          protein: acc.protein + Number(m.proteinGrams.value || 0),
          carbs: acc.carbs + Number(m.carbohydratesGrams.value || 0),
          fat: acc.fat + Number(m.fatGrams.value || 0),
          fiber: acc.fiber + Number(m.fiberGrams.value || 0),
          mealsCount: acc.mealsCount + 1,
        };
      },
      { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0, mealsCount: 0 }
    );
  }, [scans, todayKey]);

  const weeklyTrends = useMemo(() => {
    const days = dayBuckets.map((b) => ({
      ...b,
      calories: 0,
      protein: 0,
    }));

    const byKey = new Map(days.map((d) => [d.key, d]));
    for (const scan of scans) {
      const key = getLocalDateKey(scan.created_at);
      const bucket = byKey.get(key);
      if (bucket) {
        bucket.calories += Math.round(
          Number(scan.analysis.macros.calories.value || 0)
        );
        bucket.protein += Math.round(
          Number(scan.analysis.macros.proteinGrams.value || 0)
        );
      }
    }
    return days;
  }, [scans, dayBuckets]);

  if (loading) {
    return (
      <div className="flex justify-center py-24">
        <Loader2 className="h-8 w-8 animate-spin text-[var(--nv-gold)]" />
      </div>
    );
  }

  const calTarget = profile?.daily_calorie_target ?? 2000;
  const protTarget = profile?.daily_protein_target ?? 65;
  const carbTarget = profile?.daily_carbs_target ?? 260;
  const fatTarget = profile?.daily_fat_target ?? 62;
  const fiberTarget = profile?.daily_fiber_target ?? 30;
  const goalLabel =
    FITNESS_GOAL_LABELS[(profile?.fitness_goal as FitnessGoal) ?? "general_fitness"];
  const bmiSummary = computeIndianBmi(
    profile?.height_cm ?? DEFAULT_PROFILE.height_cm,
    profile?.weight_kg ?? DEFAULT_PROFILE.weight_kg
  );

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
      <CloudStatusBanner onSynced={loadDashboard} />

      {/* Header */}
      <div className="nv-dark-panel flex flex-wrap items-center justify-between gap-4 p-6 sm:p-8">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E5B869]/30 bg-[#241E14] px-3 py-1 text-xs font-semibold text-[#E5B869]">
              <Target className="h-3.5 w-3.5" />
              Goal: {goalLabel}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#34D399]/30 bg-[#0F281F] px-3 py-1 text-xs font-semibold text-[#6EE7B7]">
              {bmiSummary.bmi != null
                ? `BMI ${bmiSummary.bmi} (${bmiSummary.category})`
                : bmiSummary.category}{" "}
              • {protTarget}g protein/day
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-[#26262B] bg-[#1C1C21] px-2.5 py-1 text-[11px] font-semibold text-[#F6F4EE]">
              {dataSource === "cloud" ? (
                <>
                  <Cloud className="h-3 w-3 text-[#E5B869]" />
                  Supabase Cloud
                </>
              ) : (
                <>
                  <HardDrive className="h-3 w-3 text-[#E5B869]" />
                  Local Device
                </>
              )}
            </span>
          </div>
          <h1 className="nv-serif mt-3 text-3xl font-normal tracking-tight text-[#F6F4EE] sm:text-4xl">
            Welcome{profile?.full_name ? `, ${profile.full_name}` : ""}
          </h1>
          <p className="mt-1 text-sm text-[#8E8C86]">
            {todayTotals.mealsCount > 0
              ? `You have logged ${todayTotals.mealsCount} meal(s) today across ${scans.length} total scans.`
              : "No meals scanned today yet. Upload or capture a photo to start tracking today's nutrition."}
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Link
            href="/scanner"
            className="inline-flex items-center gap-2 rounded-xl bg-[#E5B869] px-4 py-2.5 text-xs font-bold text-[#0B0B0D] transition-colors hover:bg-[#ECC67F]"
          >
            <Camera className="h-4 w-4" />
            Scan Food
          </Link>
          <Link
            href="/profile"
            className="inline-flex items-center gap-2 rounded-xl border border-[#26262B] bg-[#111114] px-4 py-2.5 text-xs font-semibold text-[#F6F4EE] hover:border-[#35353D]"
          >
            <User className="h-4 w-4" />
            Edit Profile
          </Link>
          <button
            type="button"
            onClick={() => window.print()}
            className="no-print inline-flex items-center gap-2 rounded-xl border border-[#26262B] bg-[#111114] px-4 py-2.5 text-xs font-semibold text-[#E5B869] hover:border-[#E5B869]/50"
          >
            <Printer className="h-4 w-4" />
            Print PDF
          </button>
        </div>
      </div>

      {/* Daily Nutrition Goal Tracker */}
      <section className="nv-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-extrabold text-[var(--nv-ink)]">
              Daily Nutrition Goal Tracker (Today)
            </h2>
            <p className="text-xs text-[var(--nv-ink-muted)]">
              Aggregated from your scanned meals today •{" "}
              {Math.max(0, Math.round(calTarget - todayTotals.calories))} kcal remaining
            </p>
          </div>
          <Link
            href="/history"
            className="font-mono text-xs font-semibold text-[#4C9A52] hover:underline dark:text-[#8BCB88]"
          >
            Saved Library: {savedCount} items
          </Link>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {[
            {
              label: "Calories",
              current: Math.round(todayTotals.calories),
              target: calTarget,
              unit: "kcal",
            },
            {
              label: "Protein",
              current: Math.round(todayTotals.protein),
              target: protTarget,
              unit: "g",
            },
            {
              label: "Carbs",
              current: Math.round(todayTotals.carbs),
              target: carbTarget,
              unit: "g",
            },
            {
              label: "Fat",
              current: Math.round(todayTotals.fat),
              target: fatTarget,
              unit: "g",
            },
            {
              label: "Fiber",
              current: Math.round(todayTotals.fiber),
              target: fiberTarget,
              unit: "g",
            },
          ].map((item) => {
            const rawPct = Math.round(
              (item.current / Math.max(1, item.target)) * 100
            );
            const pct = Math.min(100, rawPct);
            return (
              <div
                key={item.label}
                className="rounded-2xl border border-[var(--nv-border)] bg-[var(--nv-bg)] p-4"
              >
                <div className="flex items-center justify-between text-xs font-semibold text-[var(--nv-ink-muted)]">
                  <span>{item.label}</span>
                  <span className="font-mono">{rawPct}%</span>
                </div>
                <div className="mt-2 text-lg font-extrabold text-[var(--nv-ink)]">
                  {item.current}{" "}
                  <span className="text-xs font-normal text-[var(--nv-ink-muted)]">
                    / {item.target} {item.unit}
                  </span>
                </div>
                <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[var(--nv-border)]">
                  <div
                    className={`h-full rounded-full transition-all ${
                      rawPct > 110
                        ? "bg-[#C45B3E] dark:bg-[#E07A5F]"
                        : "bg-[#B6842D] dark:bg-[#E5B869]"
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Hydration & Logging Consistency Strip */}
      <section className="grid gap-4 md:grid-cols-2">
        <div className="nv-card flex flex-wrap items-center justify-between gap-4 p-5">
          <div className="flex items-center gap-3.5">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#B6842D]/30 bg-[var(--nv-gold-soft)] text-[var(--nv-gold)] dark:border-[#E5B869]/30">
              <Droplets className="h-5 w-5" />
            </span>
            <div>
              <div className="text-sm font-bold text-[var(--nv-ink)]">
                Daily Hydration Target
              </div>
              <div className="text-xs text-[var(--nv-ink-muted)] tabular-nums">
                {waterGlasses === 0
                  ? "0 / 8 glasses (0 ml logged — tap + to record water)"
                  : `${waterGlasses} / 8 glasses (~${waterGlasses * 250} ml water logged today)`}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => updateHydration(-1)}
              aria-label="Remove one glass of water"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] text-sm font-bold text-[var(--nv-ink)] hover:border-[var(--nv-border-hover)]"
            >
              -
            </button>
            <span className="min-w-[36px] text-center font-mono text-sm font-bold text-[var(--nv-gold)] tabular-nums">
              {waterGlasses}/8
            </span>
            <button
              type="button"
              onClick={() => updateHydration(1)}
              aria-label="Add one glass of water"
              className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#B6842D] text-sm font-bold text-white hover:bg-[#9E7122] dark:bg-[#E5B869] dark:text-[#0B0B0D] dark:hover:bg-[#ECC67F]"
            >
              +
            </button>
          </div>
        </div>

        <div className="nv-card flex items-center justify-between gap-4 p-5">
          <div className="flex items-center gap-3.5">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#C45B3E]/30 bg-[var(--nv-coral-soft)] text-[var(--nv-coral)] dark:border-[#E07A5F]/30">
              <Flame className="h-5 w-5" />
            </span>
            <div>
              <div className="text-sm font-bold text-[var(--nv-ink)]">
                7-Day Logging Consistency
              </div>
              <div className="text-xs text-[var(--nv-ink-muted)] tabular-nums">
                {weeklyTrends.filter((d) => d.calories > 0).length} active day(s) recorded across {scans.length} meal scans
              </div>
            </div>
          </div>
          <span className="rounded-full border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] px-3 py-1 font-mono text-xs font-semibold text-[var(--nv-ink)] tabular-nums">
            {savedCount} saved
          </span>
        </div>
      </section>

      {/* Weekly Trends + Quick Actions */}
      <div className="grid gap-6 lg:grid-cols-12">
        <section className="nv-card p-6 lg:col-span-8">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="nv-serif flex items-center gap-2 text-2xl font-normal text-[var(--nv-ink)]">
                <Activity className="h-5 w-5 text-[var(--nv-gold)]" />
                7-Day Logged Nutrition Trends
              </h2>
              <p className="text-xs text-[var(--nv-ink-muted)]">
                Calories &amp; protein across your past 7 days of scans
              </p>
            </div>
          </div>
          <div className="mt-4">
            <WeeklyTrendsChart data={weeklyTrends} />
          </div>
        </section>

        <section className="nv-card flex flex-col justify-between p-6 lg:col-span-4">
          <div>
            <h2 className="text-lg font-extrabold text-[var(--nv-ink)]">
              Quick Intelligence Tools
            </h2>
            <div className="mt-4 space-y-2.5">
              <Link
                href="/compare"
                className="flex items-center justify-between rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] px-4 py-3 text-xs font-semibold text-[var(--nv-ink)] hover:border-[var(--nv-gold)]"
              >
                <span className="flex items-center gap-2">
                  <GitCompareArrows className="h-4 w-4 text-[var(--nv-gold)]" />
                  Compare Two Foods
                </span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                href="/chat"
                className="flex items-center justify-between rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] px-4 py-3 text-xs font-semibold text-[var(--nv-ink)] hover:border-[var(--nv-gold)]"
              >
                <span className="flex items-center gap-2">
                  <MessageSquareText className="h-4 w-4 text-[var(--nv-gold)]" />
                  Ask AI Food Expert
                </span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                href="/safety"
                className="flex items-center justify-between rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] px-4 py-3 text-xs font-semibold text-[var(--nv-ink)] hover:border-[var(--nv-gold)]"
              >
                <span className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-[var(--nv-coral)]" />
                  Freshness &amp; Storage Guide
                </span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                href="/demo"
                className="flex items-center justify-between rounded-xl border border-[#B6842D]/30 bg-[var(--nv-gold-soft)] px-4 py-3 text-xs font-semibold text-[var(--nv-gold)] dark:border-[#E5B869]/30"
              >
                <span className="flex items-center gap-2">
                  <Activity className="h-4 w-4" />
                  View Sample Demo Dashboard
                </span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </section>
      </div>

      {/* Adaptive Weekly Plan Promise (₹149/mo Pro Showcase powered by real logged meals) */}
      <WeeklyPlanPanel
        profile={profile ?? DEFAULT_PROFILE}
        scans={scans}
        kitchenRecipes={kitchenRecipes}
        onQuickLogSlot={(q) => router.push(`/scanner?q=${encodeURIComponent(q)}`)}
      />

      {/* Priority 1 & Priority 2: NutriVision Daily Coach + My Kitchen Recipe Memory */}
      <DailyCoachCard
        profile={profile ?? DEFAULT_PROFILE}
        scans={scans}
        onQuickLogQuery={(q) => router.push(`/scanner?q=${encodeURIComponent(q)}`)}
        onMealLogged={() => void loadDashboard()}
        onToggleAllergy={(allergy) => {
          const base = profile ?? DEFAULT_PROFILE;
          const has = base.food_allergies.includes(allergy);
          const nextProfile: UserProfile = {
            ...base,
            food_allergies: has
              ? base.food_allergies.filter((a) => a !== allergy)
              : [...base.food_allergies, allergy],
          };
          setProfile(nextProfile);
          void saveUserProfile(nextProfile).catch(() => {});
        }}
      />

      <MyKitchenPanel
        recipes={kitchenRecipes}
        onRecipesChange={setKitchenRecipes}
        onMealLogged={() => void loadDashboard()}
      />

      {/* Recent Scans */}
      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-extrabold text-[var(--nv-ink)]">
            Recent Food Scans
          </h2>
          <Link
            href="/history"
            className="text-xs font-bold text-[#4C9A52] hover:underline dark:text-[#8BCB88]"
          >
            View All History →
          </Link>
        </div>

        {scans.length === 0 ? (
          <EmptyState
            icon={<Camera className="h-6 w-6" />}
            title="Your scan history is empty"
            description="We never populate fake scan metrics. Upload a meal photograph in the AI Scanner to start building your personal nutrition timeline."
            action={
              <Link
                href="/scanner"
                className="rounded-xl bg-[#102F25] px-5 py-2.5 text-xs font-bold text-white dark:bg-[#8BCB88] dark:text-[#102F25]"
              >
                Scan First Meal
              </Link>
            }
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {scans.slice(0, 6).map((s) => {
              const m = s.analysis.macros;
              return (
                <Link
                  key={s.id}
                  href={`/analysis/${s.id}`}
                  className="nv-card flex flex-col justify-between p-5 transition-transform hover:-translate-y-0.5"
                >
                  <div>
                    <div className="flex items-center justify-between text-[11px] text-[var(--nv-ink-muted)]">
                      <span className="rounded-full bg-[var(--nv-mint)] px-2.5 py-0.5 font-bold uppercase text-[#102F25] dark:text-[#DDF5E5]">
                        {s.meal_type.replace("_", " ")}
                      </span>
                      <span>{new Date(s.created_at).toLocaleDateString()}</span>
                    </div>
                    <h3 className="mt-2.5 text-base font-bold text-[var(--nv-ink)]">
                      {s.primary_food}
                    </h3>
                    <p className="mt-0.5 text-xs text-[var(--nv-ink-muted)]">
                      {s.serving_description}
                    </p>
                  </div>
                  <div className="mt-3 flex items-center justify-between border-t border-[var(--nv-border)] pt-3">
                    <div className="flex gap-2.5 font-mono text-xs text-[var(--nv-ink)]">
                      <span>{Math.round(m.calories.value)} kcal</span>
                      <span>• {Math.round(m.proteinGrams.value)}g P</span>
                      <span>• {Math.round(m.carbohydratesGrams.value)}g C</span>
                    </div>
                    <span className="text-[10px] font-semibold uppercase text-[var(--nv-ink-muted)]">
                      {s.source}
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
