"use client";

import { Flame } from "lucide-react";
import type { FoodAnalysisResult, UserProfile } from "@/types/nutrition";

export function CalorieAndMacroShowcase({
  analysis,
  profile,
  compact = false,
}: {
  analysis: FoodAnalysisResult;
  profile?: Partial<UserProfile> | null;
  compact?: boolean;
}) {
  const dailyCalTarget = profile?.daily_calorie_target ?? 2100;
  const calValue = analysis.macros.calories.value;
  const calPct = Math.min(100, Math.round((calValue / Math.max(1, dailyCalTarget)) * 100));
  const remainingKcal = Math.max(0, dailyCalTarget - calValue);

  const proteinKcal = analysis.macros.proteinGrams.value * 4;
  const carbsKcal = analysis.macros.carbohydratesGrams.value * 4;
  const fatKcal = analysis.macros.fatGrams.value * 9;
  const totalMacroKcal = Math.max(1, proteinKcal + carbsKcal + fatKcal);

  const proteinPct = Math.round((proteinKcal / totalMacroKcal) * 100);
  const carbsPct = Math.round((carbsKcal / totalMacroKcal) * 100);
  const fatPct = Math.max(0, 100 - proteinPct - carbsPct);

  // Radial ring math
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - calPct / 100);

  const macroCards = [
    {
      label: "Calories",
      est: analysis.macros.calories,
      target: dailyCalTarget,
      barColor: "bg-[#B6842D] dark:bg-[#E5B869]",
      accent: "border-[#B6842D]/35 bg-[var(--nv-gold-soft)]/50 dark:border-[#E5B869]/35",
      highlight: true,
    },
    {
      label: "Protein",
      est: analysis.macros.proteinGrams,
      target: profile?.daily_protein_target ?? 120,
      barColor: "bg-[#C45B3E] dark:bg-[#E07A5F]",
      accent: "",
      highlight: false,
    },
    {
      label: "Carbs",
      est: analysis.macros.carbohydratesGrams,
      target: profile?.daily_carbs_target ?? 240,
      barColor: "bg-[#B9854B] dark:bg-[#D99B66]",
      accent: "",
      highlight: false,
    },
    {
      label: "Fats",
      est: analysis.macros.fatGrams,
      target: profile?.daily_fat_target ?? 70,
      barColor: "bg-[#B6842D] dark:bg-[#E5B869]",
      accent: "",
      highlight: false,
    },
    {
      label: "Fiber",
      est: analysis.macros.fiberGrams,
      target: profile?.daily_fiber_target ?? 30,
      barColor: "bg-[#7A756C] dark:bg-[#8E8C86]",
      accent: "",
      highlight: false,
    },
    ...(analysis.macros.sodiumMg
      ? [
          {
            label: "Sodium",
            est: analysis.macros.sodiumMg,
            target: 2300,
            barColor: "bg-[#635F58] dark:bg-[#5E5C57]",
            accent: "",
            highlight: false,
          },
        ]
      : []),
  ];

  return (
    <div className="space-y-4">
      {/* HERO CALORIE RING + ENERGY RATIO STRIP */}
      <div className="nv-card grid items-center gap-5 p-5 sm:p-6 lg:grid-cols-12">
        {/* Radial Calorie Gauge */}
        <div className="flex items-center gap-5 lg:col-span-5">
          <div className="relative h-28 w-28 shrink-0">
            <svg viewBox="0 0 112 112" className="h-full w-full -rotate-90">
              <circle
                cx="56"
                cy="56"
                r={radius}
                fill="none"
                stroke="var(--nv-border)"
                strokeWidth="10"
              />
              <circle
                cx="56"
                cy="56"
                r={radius}
                fill="none"
                stroke="var(--nv-gold)"
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center tabular-nums">
              <span className="text-xl font-extrabold tracking-tight text-[var(--nv-ink)]">
                {calValue}
              </span>
              <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--nv-ink-muted)]">
                kcal
              </span>
            </div>
          </div>

          <div className="min-w-0 space-y-1">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[var(--nv-mint)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--nv-forest)]">
              <Flame className="h-3 w-3" />
              {calPct}% of {dailyCalTarget.toLocaleString()} kcal goal
            </div>
            <div className="text-sm font-bold text-[var(--nv-ink)] tabular-nums">
              Est. range {analysis.macros.calories.min}–{analysis.macros.calories.max} kcal
            </div>
            <p className="text-xs text-[var(--nv-ink-muted)] tabular-nums">
              ~{remainingKcal.toLocaleString()} kcal remaining in daily budget •{" "}
              {Math.round(
                (calValue / Math.max(1, analysis.estimatedServingSize.gramsEstimate)) * 100
              )}{" "}
              kcal / 100 g
            </p>
          </div>
        </div>

        {/* Macro Energy Split Bar */}
        <div className="space-y-3 border-t border-[var(--nv-border)] pt-4 lg:col-span-7 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--nv-ink-muted)]">
              Caloric Energy Split
            </span>
            <span className="font-mono text-xs text-[var(--nv-ink-muted)] tabular-nums">
              P {proteinPct}% • C {carbsPct}% • F {fatPct}%
            </span>
          </div>

          <div className="flex h-3 w-full overflow-hidden rounded-full bg-[var(--nv-track)]">
            <div
              className="h-full bg-[#C45B3E] dark:bg-[#E07A5F]"
              style={{ width: `${proteinPct}%` }}
              title={`Protein ${proteinPct}%`}
            />
            <div
              className="h-full bg-[#B9854B] dark:bg-[#D99B66]"
              style={{ width: `${carbsPct}%` }}
              title={`Carbs ${carbsPct}%`}
            />
            <div
              className="h-full bg-[#B6842D] dark:bg-[#E5B869]"
              style={{ width: `${fatPct}%` }}
              title={`Fats ${fatPct}%`}
            />
          </div>

          <div className="grid grid-cols-3 gap-2 text-xs tabular-nums">
            <div className="rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] px-3 py-2">
              <div className="flex items-center gap-1.5 text-[11px] text-[var(--nv-ink-muted)]">
                <span className="h-2 w-2 rounded-full bg-[#C45B3E] dark:bg-[#E07A5F]" />
                Protein ({proteinPct}%)
              </div>
              <div className="mt-0.5 font-mono font-bold text-[var(--nv-ink)]">
                {analysis.macros.proteinGrams.value} g • {proteinKcal} kcal
              </div>
            </div>
            <div className="rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] px-3 py-2">
              <div className="flex items-center gap-1.5 text-[11px] text-[var(--nv-ink-muted)]">
                <span className="h-2 w-2 rounded-full bg-[#B9854B] dark:bg-[#D99B66]" />
                Carbs ({carbsPct}%)
              </div>
              <div className="mt-0.5 font-mono font-bold text-[var(--nv-ink)]">
                {analysis.macros.carbohydratesGrams.value} g • {carbsKcal} kcal
              </div>
            </div>
            <div className="rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] px-3 py-2">
              <div className="flex items-center gap-1.5 text-[11px] text-[var(--nv-ink-muted)]">
                <span className="h-2 w-2 rounded-full bg-[#B6842D] dark:bg-[#E5B869]" />
                Fats ({fatPct}%)
              </div>
              <div className="mt-0.5 font-mono font-bold text-[var(--nv-ink)]">
                {analysis.macros.fatGrams.value} g • {fatKcal} kcal
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 6 MACRO TILES WITH TARGET BARS */}
      <div className={`grid grid-cols-2 gap-3 sm:grid-cols-3 ${compact ? "lg:grid-cols-6" : "lg:grid-cols-6"}`}>
        {macroCards.map((card) => {
          const pct = Math.min(
            100,
            Math.round((card.est.value / Math.max(1, card.target)) * 100)
          );
          return (
            <div key={card.label} className={`nv-card p-3.5 ${card.accent}`}>
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[var(--nv-ink-muted)]">
                  {card.label}
                </span>
                <span className={`h-2 w-2 rounded-full ${card.barColor}`} />
              </div>
              <div className="mt-1.5 text-xl font-extrabold text-[var(--nv-ink)] tabular-nums sm:text-2xl">
                {card.est.value}
                <span className="ml-1 text-xs font-medium text-[var(--nv-ink-muted)]">
                  {card.est.unit}
                </span>
              </div>
              <div className="mt-0.5 font-mono text-[10.5px] text-[var(--nv-ink-muted)] tabular-nums">
                {card.est.min}–{card.est.max} {card.est.unit}
              </div>
              <div className="mt-2">
                <div className="flex items-center justify-between text-[10px] text-[var(--nv-ink-muted)]">
                  <span>Goal</span>
                  <span className="font-mono font-semibold text-[var(--nv-ink)]">
                    {pct}%
                  </span>
                </div>
                <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[var(--nv-border)]">
                  <div
                    className={`h-full rounded-full ${card.barColor}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {(analysis.macros.sugarGrams || analysis.macros.saturatedFatGrams) && (
        <div className="flex flex-wrap gap-2.5">
          {analysis.macros.sugarGrams && (
            <div className="inline-flex items-center gap-2 rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface)] px-3.5 py-1.5 text-xs tabular-nums">
              <span className="font-semibold text-[var(--nv-ink-muted)]">Sugars:</span>
              <span className="font-extrabold text-[var(--nv-ink)]">
                {analysis.macros.sugarGrams.value} {analysis.macros.sugarGrams.unit}
              </span>
              <span className="font-mono text-[11px] text-[var(--nv-ink-muted)]">
                ({analysis.macros.sugarGrams.min}–{analysis.macros.sugarGrams.max} g)
              </span>
            </div>
          )}
          {analysis.macros.saturatedFatGrams && (
            <div className="inline-flex items-center gap-2 rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface)] px-3.5 py-1.5 text-xs tabular-nums">
              <span className="font-semibold text-[var(--nv-ink-muted)]">Saturated Fat:</span>
              <span className="font-extrabold text-[var(--nv-ink)]">
                {analysis.macros.saturatedFatGrams.value}{" "}
                {analysis.macros.saturatedFatGrams.unit}
              </span>
              <span className="font-mono text-[11px] text-[var(--nv-ink-muted)]">
                ({analysis.macros.saturatedFatGrams.min}–
                {analysis.macros.saturatedFatGrams.max} g)
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
