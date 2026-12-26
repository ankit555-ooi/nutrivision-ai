"use client";

import { useMemo } from "react";
import Link from "next/link";
import { Flame, MessageSquareText, Sparkles, Trophy, Utensils } from "lucide-react";
import { buildDailyCoachBrief } from "@/lib/daily-coach";
import type { CloudAwareScan } from "@/lib/data-store";
import type { FoodScanRecord, UserProfile } from "@/types/nutrition";

export function DailyCoachCard({
  profile,
  scans,
  onQuickLogQuery,
}: {
  profile: UserProfile;
  scans: Array<CloudAwareScan | FoodScanRecord>;
  onQuickLogQuery?: (query: string) => void;
}) {
  const brief = useMemo(
    () => buildDailyCoachBrief({ profile, scans }),
    [profile, scans]
  );

  return (
    <section
      id="daily-coach"
      aria-label="NutriVision Daily Coach"
      className="nv-card space-y-3.5 border-[#059669]/35 p-5 sm:p-6 dark:border-[#10B981]/30"
    >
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
          <p className="text-xs text-[var(--nv-ink-muted)] tabular-nums">
            {brief.coachSummary}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/chat"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] px-3 py-2 text-xs font-semibold text-[var(--nv-ink)] hover:border-[#059669]"
          >
            <MessageSquareText className="h-3.5 w-3.5 text-[#059669] dark:text-[#34D399]" />
            Ask Coach
          </Link>
        </div>
      </div>

      {/* Remaining Daily Macros Strip */}
      <div className="grid grid-cols-3 gap-2.5 tabular-nums">
        <div className="nv-card-nested px-3 py-2.5">
          <div className="flex items-center gap-1 text-[10.5px] font-semibold uppercase text-[var(--nv-ink-muted)]">
            <Flame className="h-3 w-3 text-[#C45B3E] dark:text-[#E07A5F]" />
            Left Today
          </div>
          <div className="mt-0.5 text-base font-bold text-[var(--nv-ink)]">
            {brief.remainingCalories} kcal
          </div>
          <div className="text-[10.5px] text-[var(--nv-ink-muted)]">
            {brief.eatenCalories} eaten
          </div>
        </div>
        <div className="nv-card-nested px-3 py-2.5">
          <div className="text-[10.5px] font-semibold uppercase text-[var(--nv-ink-muted)]">
            Protein Gap
          </div>
          <div className="mt-0.5 text-base font-bold text-[#059669] dark:text-[#34D399]">
            {brief.remainingProtein}g left
          </div>
          <div className="text-[10.5px] text-[var(--nv-ink-muted)]">
            {brief.eatenProtein}g logged
          </div>
        </div>
        <div className="nv-card-nested px-3 py-2.5">
          <div className="text-[10.5px] font-semibold uppercase text-[var(--nv-ink-muted)]">
            Fiber Gap
          </div>
          <div className="mt-0.5 text-base font-bold text-[#D97706] dark:text-[#F3CA7A]">
            {brief.remainingFiber}g left
          </div>
          <div className="text-[10.5px] text-[var(--nv-ink-muted)]">
            {brief.eatenFiber}g logged
          </div>
        </div>
      </div>

      {/* Coached Next-Meal Recommendation */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#059669]/25 bg-[#059669]/8 p-3.5 text-xs">
        <div className="min-w-0 flex-1 space-y-1">
          <div className="inline-flex items-center gap-1.5 font-bold uppercase tracking-wider text-[10.5px] text-[#059669] dark:text-[#34D399]">
            <Utensils className="h-3 w-3" />
            Next Suggested Meal • {brief.nextMealLabel}
          </div>
          <div className="text-sm font-bold text-[var(--nv-ink)]">
            {brief.quickSuggestionTitle}
          </div>
          <p className="text-[11.5px] text-[var(--nv-ink-muted)]">
            {brief.quickSuggestionReason}
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {onQuickLogQuery ? (
            <button
              type="button"
              onClick={() => onQuickLogQuery(brief.suggestedQuickQuery)}
              className="rounded-xl bg-[#059669] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#047857] dark:bg-[#10B981] dark:text-[#04140E]"
            >
              Scan This Next
            </button>
          ) : (
            <Link
              href={`/scanner?q=${encodeURIComponent(brief.suggestedQuickQuery)}`}
              className="rounded-xl bg-[#059669] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#047857] dark:bg-[#10B981] dark:text-[#04140E]"
            >
              Log Suggested Meal
            </Link>
          )}
        </div>
      </div>

      {/* Crisp Action Chips */}
      <div className="flex flex-wrap gap-1.5 text-[11px]">
        {brief.actionChips.map((chip) => (
          <span
            key={chip}
            className="rounded-full border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] px-2.5 py-0.5 font-medium text-[var(--nv-ink-muted)]"
          >
            ✓ {chip}
          </span>
        ))}
      </div>
    </section>
  );
}
