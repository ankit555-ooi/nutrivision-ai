"use client";

import { ShieldCheck } from "lucide-react";
import type { FoodAnalysisResult } from "@/types/nutrition";
import { buildTrustProvenanceSummary } from "@/lib/nutrition-engine";

export function TrustProvenancePanel({
  analysis,
  isDemoSample = false,
  compact = false,
}: {
  analysis: FoodAnalysisResult;
  isDemoSample?: boolean;
  compact?: boolean;
}) {
  const trust = buildTrustProvenanceSummary(analysis, { isDemoSample });

  const rows = [
    {
      label: "Food Identification",
      badge: trust.foodIdentification.sourceLabel,
      detail: trust.foodIdentification.detail,
    },
    {
      label: "Serving Size",
      badge: trust.servingSize.sourceLabel,
      detail: trust.servingSize.detail,
    },
    {
      label: "Food Composition",
      badge: trust.foodComposition.sourceLabel,
      detail: trust.foodComposition.detail,
    },
    {
      label: "Final Calculation",
      badge: trust.finalCalculation.sourceLabel,
      detail: trust.finalCalculation.detail,
    },
  ];

  return (
    <section
      aria-label="NutriVision Trust Engine provenance"
      className={`rounded-2xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] ${
        compact ? "space-y-2.5 p-3.5" : "space-y-3 p-4 sm:p-5"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-[#059669] dark:text-[#34D399]" />
          <span className="text-xs font-bold uppercase tracking-wider text-[var(--nv-ink)]">
            NutriVision Trust Engine • Data Provenance
          </span>
        </div>
        <span className="rounded-full border border-[#B6842D]/35 bg-[#F5EBD8] px-2.5 py-0.5 font-mono text-[10.5px] font-bold text-[#8F651C] dark:border-[#E5B869]/35 dark:bg-[#241E14] dark:text-[#E5B869]">
          Calibrated Confidence: {trust.confidenceCalibration.score}%
        </span>
      </div>

      <div className={`grid gap-2 ${compact ? "sm:grid-cols-2" : "md:grid-cols-2"}`}>
        {rows.map((row) => (
          <div
            key={row.label}
            className="rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface)] px-3 py-2.5 text-xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-1.5">
              <span className="font-semibold text-[var(--nv-ink-muted)]">
                {row.label}
              </span>
              <span className="rounded-md bg-[#059669]/12 px-2 py-0.5 text-[10.5px] font-bold text-[#059669] dark:text-[#34D399]">
                {row.badge}
              </span>
            </div>
            <p className="mt-1 text-[11px] leading-snug text-[var(--nv-ink-muted)]">
              {row.detail}
            </p>
          </div>
        ))}
      </div>

      <p className="text-[11px] text-[var(--nv-ink-muted)]">
        {trust.confidenceCalibration.note}
      </p>
    </section>
  );
}
