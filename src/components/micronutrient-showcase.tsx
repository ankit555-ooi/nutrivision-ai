"use client";

import { useMemo, useState } from "react";
import { ArrowRight, Wheat } from "lucide-react";
import { useLanguage } from "@/components/language-provider";
import type { FoodAnalysisResult, OrganId } from "@/types/nutrition";

export type MicronutrientFilter = "all" | "mineral" | "vitamin";

interface ClassifiedMicro {
  symbol: string;
  kind: "mineral" | "vitamin";
  benefitTag: string;
  organTarget: OrganId;
  muscleFocus: string | null;
}

const KNOWN_MICRONUTRIENTS: Array<{
  match: string[];
  symbol: string;
  kind: "mineral" | "vitamin";
  benefitTag: string;
  organTarget: OrganId;
  muscleFocus: string | null;
}> = [
  {
    match: ["b12", "cobalamin"],
    symbol: "B12",
    kind: "vitamin",
    benefitTag: "Nerve & Energy",
    organTarget: "brain",
    muscleFocus: null,
  },
  {
    match: ["calcium"],
    symbol: "Ca",
    kind: "mineral",
    benefitTag: "Bone Matrix",
    organTarget: "bones",
    muscleFocus: null,
  },
  {
    match: ["zinc"],
    symbol: "Zn",
    kind: "mineral",
    benefitTag: "Immunity",
    organTarget: "muscles",
    muscleFocus: null,
  },
  {
    match: ["magnesium"],
    symbol: "Mg",
    kind: "mineral",
    benefitTag: "Muscle Recovery",
    organTarget: "muscles",
    muscleFocus: "Quadriceps (Thighs)",
  },
  {
    match: ["iron"],
    symbol: "Fe",
    kind: "mineral",
    benefitTag: "Oxygen Flow",
    organTarget: "heart",
    muscleFocus: null,
  },
  {
    match: ["potassium"],
    symbol: "K",
    kind: "mineral",
    benefitTag: "Heart & Fluid",
    organTarget: "heart",
    muscleFocus: null,
  },
  {
    match: ["folate", "b9", "folic"],
    symbol: "B9",
    kind: "vitamin",
    benefitTag: "Cell Renewal",
    organTarget: "brain",
    muscleFocus: null,
  },
  {
    match: ["b6", "pyridoxine"],
    symbol: "B6",
    kind: "vitamin",
    benefitTag: "Amino Support",
    organTarget: "muscles",
    muscleFocus: null,
  },
  {
    match: ["b1", "thiamin"],
    symbol: "B1",
    kind: "vitamin",
    benefitTag: "Carb Energy",
    organTarget: "brain",
    muscleFocus: null,
  },
  {
    match: ["b2", "riboflavin"],
    symbol: "B2",
    kind: "vitamin",
    benefitTag: "Cell Energy",
    organTarget: "liver",
    muscleFocus: null,
  },
  {
    match: ["b3", "niacin"],
    symbol: "B3",
    kind: "vitamin",
    benefitTag: "Metabolic Fuel",
    organTarget: "liver",
    muscleFocus: null,
  },
  {
    match: ["vitamin c", "ascorbic"],
    symbol: "C",
    kind: "vitamin",
    benefitTag: "Collagen & Immune",
    organTarget: "skin",
    muscleFocus: null,
  },
  {
    match: ["vitamin d"],
    symbol: "D",
    kind: "vitamin",
    benefitTag: "Bone & Mood",
    organTarget: "bones",
    muscleFocus: null,
  },
  {
    match: ["vitamin a", "retinol"],
    symbol: "A",
    kind: "vitamin",
    benefitTag: "Vision & Skin",
    organTarget: "skin",
    muscleFocus: null,
  },
  {
    match: ["vitamin e"],
    symbol: "E",
    kind: "vitamin",
    benefitTag: "Cell Defense",
    organTarget: "skin",
    muscleFocus: null,
  },
  {
    match: ["vitamin k"],
    symbol: "K1",
    kind: "vitamin",
    benefitTag: "Clot & Bone",
    organTarget: "bones",
    muscleFocus: null,
  },
  {
    match: ["phosphorus"],
    symbol: "P",
    kind: "mineral",
    benefitTag: "ATP & Bone",
    organTarget: "bones",
    muscleFocus: null,
  },
  {
    match: ["selenium"],
    symbol: "Se",
    kind: "mineral",
    benefitTag: "Thyroid Care",
    organTarget: "liver",
    muscleFocus: null,
  },
  {
    match: ["sodium"],
    symbol: "Na",
    kind: "mineral",
    benefitTag: "Fluid Balance",
    organTarget: "kidneys",
    muscleFocus: null,
  },
  {
    match: ["copper"],
    symbol: "Cu",
    kind: "mineral",
    benefitTag: "Connective Tissue",
    organTarget: "bones",
    muscleFocus: null,
  },
  {
    match: ["manganese"],
    symbol: "Mn",
    kind: "mineral",
    benefitTag: "Bone Enzyme",
    organTarget: "bones",
    muscleFocus: null,
  },
  {
    match: ["iodine"],
    symbol: "I",
    kind: "mineral",
    benefitTag: "Metabolic Rate",
    organTarget: "heart",
    muscleFocus: null,
  },
];

export function classifyMicronutrient(name: string): ClassifiedMicro {
  const lower = name.toLowerCase();
  for (const item of KNOWN_MICRONUTRIENTS) {
    if (item.match.some((kw) => lower.includes(kw))) {
      return {
        symbol: item.symbol,
        kind: item.kind,
        benefitTag: item.benefitTag,
        organTarget: item.organTarget,
        muscleFocus: item.muscleFocus,
      };
    }
  }
  const isVitamin = lower.includes("vitamin");
  const clean = name.replace(/vitamin\s*/i, "").trim();
  const fallbackSym = clean.slice(0, 2).replace(/\s+/g, "") || "Nu";
  return {
    symbol: fallbackSym,
    kind: isVitamin ? "vitamin" : "mineral",
    benefitTag: isVitamin ? "Vitality Support" : "Mineral Cofactor",
    organTarget: "muscles",
    muscleFocus: null,
  };
}

function deriveAbsorptionInsight(analysis: FoodAnalysisResult): {
  title: string;
  tip: string;
} {
  const primaryLower = analysis.primaryFood.toLowerCase();
  const hasIron = analysis.vitaminsAndMinerals.some((v) =>
    v.name.toLowerCase().includes("iron")
  );
  const hasVitD = analysis.vitaminsAndMinerals.some((v) =>
    v.name.toLowerCase().includes("vitamin d")
  );

  if (primaryLower.includes("dal") || primaryLower.includes("chilla") || hasIron) {
    return {
      title: "Iron Boost Tip",
      tip: "Add fresh lemon on dal for higher absorption",
    };
  }
  if (primaryLower.includes("dosa") || primaryLower.includes("idli")) {
    return {
      title: "Mineral Pairing Tip",
      tip: "Pair fermented batter with sambar or curd for higher uptake",
    };
  }
  if (hasVitD) {
    return {
      title: "Fat-Soluble Tip",
      tip: "Pair with ghee, nuts, or dairy to improve micronutrient uptake",
    };
  }
  const firstPairing = analysis.foodPairings[0];
  if (firstPairing) {
    return {
      title: "Pairing Tip",
      tip: `${firstPairing.pairingName} — ${firstPairing.reason}`,
    };
  }
  return {
    title: "Absorption Tip",
    tip: "Combine vitamin C herbs or citrus with plant-based meals",
  };
}

export interface InspectedNutrientPayload {
  name: string;
  symbol: string;
  organTarget: OrganId;
  muscleFocus: string | null;
}

export function MicronutrientShowcase({
  analysis,
  maxItems = 6,
  compactHeader = false,
  onInspectNutrient,
  onOpen3DBody,
}: {
  analysis: FoodAnalysisResult;
  maxItems?: number;
  compactHeader?: boolean;
  onInspectNutrient?: (payload: InspectedNutrientPayload) => void;
  onOpen3DBody?: () => void;
}) {
  const { copy } = useLanguage();
  const [filter, setFilter] = useState<MicronutrientFilter>("all");

  const items = useMemo(() => {
    return analysis.vitaminsAndMinerals.map((vm) => ({
      ...vm,
      ...classifyMicronutrient(vm.name),
    }));
  }, [analysis.vitaminsAndMinerals]);

  const filtered = useMemo(() => {
    const base =
      filter === "all" ? items : items.filter((it) => it.kind === filter);
    return base.slice(0, maxItems);
  }, [items, filter, maxItems]);

  const insight = deriveAbsorptionInsight(analysis);

  // Radial ring geometry
  const radius = 37;
  const circumference = 2 * Math.PI * radius;

  return (
    <section
      aria-label="Key Vitamins and Minerals"
      className="nv-card flex h-full min-w-0 flex-col justify-between p-4 sm:p-5"
    >
      <div>
        {/* Editorial Header + Segmented Filter Pill */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2
              className={`nv-serif font-normal tracking-tight text-[var(--nv-ink)] ${
                compactHeader ? "text-[28px] sm:text-[32px] leading-tight" : "text-3xl sm:text-4xl"
              }`}
            >
              {copy.overview.microTitle}
            </h2>
            {!compactHeader && (
              <p className="mt-1 text-[13px] text-[var(--nv-ink-muted)]">
                {copy.overview.microSub}
              </p>
            )}
          </div>

          <div
            className="inline-flex items-center rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] p-1 text-[13px]"
            role="group"
            aria-label="Filter micronutrients"
          >
            {(
              [
                { id: "all", label: copy.overview.filterAll },
                { id: "mineral", label: copy.overview.filterMinerals },
                { id: "vitamin", label: copy.overview.filterVitamins },
              ] as const
            ).map((opt, idx) => {
              const active = filter === opt.id;
              return (
                <div key={opt.id} className="inline-flex items-center">
                  {idx > 0 && (
                    <span
                      aria-hidden="true"
                      className="px-0.5 text-xs text-[var(--nv-border-hover)] select-none"
                    >
                      /
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => setFilter(opt.id)}
                    className={`rounded-lg px-3 py-1 text-[13px] font-medium transition-colors ${
                      active
                        ? "border border-[var(--nv-border-hover)] bg-[var(--nv-badge-bg)] font-semibold text-[var(--nv-ink)]"
                        : "border border-transparent text-[var(--nv-ink-muted)] hover:text-[var(--nv-ink)]"
                    }`}
                  >
                    {opt.label}
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* 3x2 Radial-Ring Biometric Grid */}
        {filtered.length === 0 ? (
          <div className="nv-card-nested mt-4 p-6 text-center text-sm text-[var(--nv-ink-muted)]">
            No {filter}s listed for this meal estimate. Select &ldquo;All&rdquo; to inspect every micronutrient.
          </div>
        ) : (
          <div className="mt-2.5 grid grid-cols-2 gap-2.5 sm:mt-3 sm:gap-3 lg:grid-cols-3">
            {filtered.map((vm) => {
              const isUnknownDv =
                vm.percentDailyValueEstimate === null ||
                vm.percentDailyValueEstimate === undefined;
              const dv = isUnknownDv
                ? 0
                : Math.max(0, Math.min(100, vm.percentDailyValueEstimate ?? 0));
              const dashOffset = circumference * (1 - dv / 100);
              const useGoldAccent =
                vm.kind === "vitamin" || vm.symbol === "Zn" || vm.symbol === "Fe";

              const ringStroke = isUnknownDv
                ? "var(--nv-border-hover)"
                : useGoldAccent
                  ? "#10B981"
                  : "#F59E0B";
              const textColor = isUnknownDv
                ? "text-[var(--nv-ink-muted)]"
                : useGoldAccent
                  ? "text-[#059669] dark:text-[#34D399]"
                  : "text-[#D97706] dark:text-[#F3CA7A]";
              const pillClasses = useGoldAccent
                ? "border-[#059669]/25 bg-[#059669]/10 text-[#059669] dark:border-[#34D399]/25 dark:bg-[#10B981]/12 dark:text-[#34D399]"
                : "border-[#D97706]/25 bg-[#D97706]/10 text-[#B45309] dark:border-[#F3CA7A]/25 dark:bg-[#F3CA7A]/12 dark:text-[#F3CA7A]";

              const interactive = Boolean(onInspectNutrient);

              return (
                <button
                  key={vm.name}
                  type="button"
                  onClick={() =>
                    onInspectNutrient?.({
                      name: vm.name,
                      symbol: vm.symbol,
                      organTarget: vm.organTarget,
                      muscleFocus: vm.muscleFocus,
                    })
                  }
                  disabled={!interactive}
                  title={
                    interactive
                      ? `Inspect ${vm.name} on 3D Body`
                      : vm.roleSummary
                  }
                  className={`nv-card-nested group relative flex flex-col items-center justify-between px-3 py-3 text-center transition-colors sm:px-4 sm:py-3.5 ${
                    interactive
                      ? "cursor-pointer hover:border-[#059669]/55 dark:hover:border-[#34D399]/50"
                      : "cursor-default"
                  }`}
                >
                  {/* Top Row: Monospace Symbol + Clear Daily Need Label */}
                  <div className="flex w-full items-center justify-between">
                    <span className="font-mono text-xs font-semibold tracking-wide text-[var(--nv-ink-muted)] group-hover:text-[var(--nv-ink)]">
                      {vm.symbol}
                    </span>
                    <span className="text-[10px] font-medium text-[var(--nv-ink-muted)]/85">
                      {copy.overview.dailyNeed}
                    </span>
                  </div>

                  {/* Precision SVG Circular Progress Ring */}
                  <div className="relative my-0.5 h-[58px] w-[58px] sm:my-1 sm:h-[78px] sm:w-[78px]">
                    <svg viewBox="0 0 94 94" className="h-full w-full -rotate-90">
                      <circle
                        cx="47"
                        cy="47"
                        r={radius}
                        fill="none"
                        stroke="var(--nv-track)"
                        strokeWidth="7"
                      />
                      <circle
                        cx="47"
                        cy="47"
                        r={radius}
                        fill="none"
                        stroke={ringStroke}
                        strokeWidth="7"
                        strokeLinecap="round"
                        strokeDasharray={isUnknownDv ? "4 6" : circumference}
                        strokeDashoffset={isUnknownDv ? 0 : dashOffset}
                        className="transition-[stroke-dashoffset] duration-500 ease-out"
                      />
                    </svg>
                    <div className="absolute inset-0 flex items-center justify-center">
                      <span
                        className={`${
                          isUnknownDv
                            ? "text-[11px] font-semibold uppercase tracking-wide"
                            : "text-[18px] font-bold tracking-tight tabular-nums sm:text-[21px]"
                        } ${textColor}`}
                      >
                        {isUnknownDv ? "N/A" : `${dv}%`}
                      </span>
                    </div>
                  </div>

                  {/* Nutrient Name + Exact Amount + Low-Contrast Benefit Pill */}
                  <div className="mt-0.5 flex flex-col items-center">
                    <div className="line-clamp-1 text-[13px] font-semibold leading-tight text-[var(--nv-ink)] sm:text-[15px]">
                      {vm.name}
                    </div>
                    <div className="mt-0.5 font-mono text-[11px] text-[var(--nv-ink-muted)] tabular-nums sm:mt-1 sm:text-[12.5px]">
                      {isUnknownDv ? "Unknown (% DV)" : `${vm.amount} ${vm.unit}`}
                    </div>
                    <span
                      className={`mt-1.5 inline-flex rounded-full border px-2 py-0.5 text-[10px] font-medium sm:mt-2.5 sm:px-3 sm:text-[11.5px] ${pillClasses}`}
                    >
                      {vm.benefitTag}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Split Card Footer Strip */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--nv-border)] pt-3">
        <div className="flex min-w-0 flex-1 items-start gap-2 text-[13px] text-[var(--nv-ink-muted)] sm:items-center">
          <Wheat className="mt-0.5 h-4 w-4 shrink-0 text-[#059669] sm:mt-0 dark:text-[#34D399]" />
          <span className="leading-snug sm:truncate">
            <strong className="font-semibold text-[var(--nv-ink)]">
              {insight.title}:
            </strong>{" "}
            {insight.tip}
          </span>
        </div>

        {onOpen3DBody && (
          <button
            type="button"
            onClick={onOpen3DBody}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#059669] px-4 py-2.5 text-[13px] font-bold text-white shadow-sm transition-colors hover:bg-[#047857] dark:bg-[#10B981] dark:text-[#04140E] dark:hover:bg-[#34D399]"
          >
            {copy.overview.see3DBody.replace(" →", "")}
            <ArrowRight className="h-4 w-4" />
          </button>
        )}
      </div>
    </section>
  );
}
