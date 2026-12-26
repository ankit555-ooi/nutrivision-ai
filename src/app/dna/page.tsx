"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Camera, Dna } from "lucide-react";
import { FoodDnaCard } from "@/components/food-dna-card";
import {
  decodeFoodDnaShareToken,
  RAJMA_CHAWAL_SAMPLE_ANALYSIS,
} from "@/lib/food-dna";
import { DEMO_SAMPLE_MEALS } from "@/lib/demo-data";
import { getStoredScanById } from "@/lib/local-store";
import type { FoodAnalysisResult } from "@/types/nutrition";

function FoodDnaViewerInner() {
  const searchParams = useSearchParams();
  const tokenParam = searchParams.get("d");
  const sampleParam = searchParams.get("sample");
  const scanIdParam = searchParams.get("scanId");

  const [selectedSampleId, setSelectedSampleId] = useState<string>(
    sampleParam || "rajma-chawal"
  );
  const [customAnalysis, setCustomAnalysis] =
    useState<FoodAnalysisResult | null>(null);
  const [isIllustrative, setIsIllustrative] = useState<boolean>(true);

  useEffect(() => {
    if (tokenParam) {
      const decoded = decodeFoodDnaShareToken(tokenParam);
      if (decoded) {
        queueMicrotask(() => {
          setCustomAnalysis(decoded);
          setIsIllustrative(false);
        });
        return;
      }
    }
    if (scanIdParam) {
      const stored = getStoredScanById(scanIdParam);
      if (stored?.analysis) {
        queueMicrotask(() => {
          setCustomAnalysis(stored.analysis);
          setIsIllustrative(false);
        });
        return;
      }
    }
  }, [tokenParam, scanIdParam]);

  const activeSampleMeal =
    DEMO_SAMPLE_MEALS.find((m) => m.id === selectedSampleId) ?? null;

  const activeAnalysis: FoodAnalysisResult =
    customAnalysis ??
    (activeSampleMeal ? activeSampleMeal.analysis : RAJMA_CHAWAL_SAMPLE_ANALYSIS);

  const activeImageUrl =
    !customAnalysis && activeSampleMeal ? activeSampleMeal.imageUrl : null;

  const handleSelectPreset = (id: string) => {
    setCustomAnalysis(null);
    setSelectedSampleId(id);
    setIsIllustrative(true);
  };

  return (
    <div className="mx-auto max-w-[1000px] space-y-5 px-4 pt-5 pb-14 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase tracking-wider text-[#059669] dark:text-[#34D399]">
            <Dna className="h-3.5 w-3.5" />
            Public Privacy-Safe Report
          </div>
          <h1 className="nv-serif text-3xl font-normal text-[var(--nv-ink)] sm:text-4xl">
            NutriVision Food DNA
          </h1>
          <p className="text-xs text-[var(--nv-ink-muted)] sm:text-sm">
            One visual report connecting Indian dishes, nutrients, body functions, portions, and 3D exploration.
          </p>
        </div>

        <Link
          href="/scanner"
          className="inline-flex items-center gap-2 rounded-2xl bg-[#059669] px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#047857] dark:bg-[#10B981] dark:text-[#04140E]"
        >
          <Camera className="h-4 w-4" />
          Scan Your Own Meal
        </Link>
      </div>

      {/* Exhibition & Sample Switcher */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-semibold text-[var(--nv-ink-muted)]">
          Try Dish:
        </span>
        <button
          type="button"
          onClick={() => handleSelectPreset("rajma-chawal")}
          className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
            !customAnalysis && selectedSampleId === "rajma-chawal"
              ? "border-[#059669] bg-[#059669] text-white dark:bg-[#10B981] dark:text-[#04140E]"
              : "border-[var(--nv-border)] bg-[var(--nv-surface-nested)] text-[var(--nv-ink-muted)] hover:text-[var(--nv-ink)]"
          }`}
        >
          Rajma Chawal (Example)
        </button>
        {DEMO_SAMPLE_MEALS.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => handleSelectPreset(m.id)}
            className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
              !customAnalysis && selectedSampleId === m.id
                ? "border-[#059669] bg-[#059669] text-white dark:bg-[#10B981] dark:text-[#04140E]"
                : "border-[var(--nv-border)] bg-[var(--nv-surface-nested)] text-[var(--nv-ink-muted)] hover:text-[var(--nv-ink)]"
            }`}
          >
            {m.analysis.primaryFood.split(",")[0].split("&")[0].trim()}
          </button>
        ))}
      </div>

      <FoodDnaCard
        analysis={activeAnalysis}
        imageUrl={activeImageUrl}
        isIllustrativeExample={isIllustrative}
        onAnalysisChange={(updated) => {
          setCustomAnalysis(updated);
          setIsIllustrative(false);
        }}
      />
    </div>
  );
}

export default function FoodDnaPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-[1000px] px-6 py-12 text-xs text-[var(--nv-ink-muted)]">
          Loading NutriVision Food DNA…
        </div>
      }
    >
      <FoodDnaViewerInner />
    </Suspense>
  );
}
