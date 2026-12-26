"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  Compass,
  DatabaseZap,
  UserCheck,
} from "lucide-react";
import { DEMO_SAMPLE_MEALS, type DemoSampleMeal } from "@/lib/demo-data";
import { addStoredScan } from "@/lib/local-store";
import { FoodAnalysisDashboard } from "@/components/food-analysis-dashboard";

interface ExhibitionStation {
  step: string;
  title: string;
  targetId: string;
  scienceFocus: string;
  visitorPrompt: string;
}

const EXHIBITION_STATIONS: ExhibitionStation[] = [
  {
    step: "01",
    title: "Plate Segmentation",
    targetId: "demo-station-vision",
    scienceFocus:
      "A single meal photograph is separated into individual components with visual cues, alternative guesses, and per-item confidence scores.",
    visitorPrompt:
      "Adjust the serving weight (g) below to watch calories, macros, and vitamins scale immediately.",
  },
  {
    step: "02",
    title: "Portion Ranges & Macros",
    targetId: "demo-station-macros",
    scienceFocus:
      "Because 2D photos cannot measure bowl depth or hidden cooking oils, each value is shown as a min–max range alongside daily profile targets.",
    visitorPrompt:
      "Check the Energy Split donut and Daily Target bar chart directly below the macro tiles.",
  },
  {
    step: "03",
    title: "Muscle & Organ Map",
    targetId: "demo-station-body",
    scienceFocus:
      "Nutrients are mapped onto an interactive Front and Back muscle and organ diagram with evidence tags.",
    visitorPrompt:
      "Flip between Front View and Back View or click a specific muscle group (like Quadriceps or Lats) to isolate it.",
  },
  {
    step: "04",
    title: "Goal Alignment",
    targetId: "demo-station-insights",
    scienceFocus:
      "Insights adapt to the selected sample profile (Muscle Gain, Vegetarian Maintenance, or Weight Loss), checking allergens and meal timing.",
    visitorPrompt:
      "Switch between the 3 sample meals above to compare how recommendations shift.",
  },
  {
    step: "05",
    title: "Storage & Safety",
    targetId: "demo-station-safety",
    scienceFocus:
      "Summarizes fridge/freezer timelines and visible spoilage signs while clearly listing what a photograph cannot detect.",
    visitorPrompt:
      "Review 'Cannot Be Detected From a Photo' and context questions to refine safety.",
  },
  {
    step: "06",
    title: "Data Provenance",
    targetId: "demo-station-science",
    scienceFocus:
      "Separates visual photo estimates from general nutrition references and profile-based suggestions.",
    visitorPrompt:
      "Inspect the 3 provenance columns and confidence rationale at the end of the report.",
  },
];

export function DemoWalkthrough() {
  const [selectedMealId, setSelectedMealId] = useState<string>(
    DEMO_SAMPLE_MEALS[0].id
  );
  const [stationIndex, setStationIndex] = useState<number>(0);
  const [loadedToWorkspace, setLoadedToWorkspace] = useState(false);

  const activeMeal: DemoSampleMeal =
    DEMO_SAMPLE_MEALS.find((m) => m.id === selectedMealId) ??
    DEMO_SAMPLE_MEALS[0];
  const activeStation = EXHIBITION_STATIONS[stationIndex];

  const jumpToStation = (idx: number) => {
    setStationIndex(idx);
    const targetId = EXHIBITION_STATIONS[idx]?.targetId;
    if (targetId && typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("nv-jump-station", { detail: targetId }));
      window.setTimeout(() => {
        document
          .getElementById(targetId)
          ?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 60);
    }
  };

  const handleLoadSamplesIntoWorkspace = () => {
    const now = Date.now();
    DEMO_SAMPLE_MEALS.forEach((meal, idx) => {
      addStoredScan({
        id: meal.id,
        primary_food: meal.analysis.primaryFood,
        serving_description: meal.analysis.estimatedServingSize.description,
        serving_grams_estimate:
          meal.analysis.estimatedServingSize.gramsEstimate,
        confidence_score: meal.analysis.scientificExplanation.overallConfidence,
        meal_type: meal.mealType,
        image_data_url: meal.imageUrl,
        created_at: new Date(now - idx * 86400000).toISOString(),
        analysis: meal.analysis,
      });
    });
    setLoadedToWorkspace(true);
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      {/* Clean Sample Showcase Header */}
      <section className="nv-card flex flex-wrap items-center justify-between gap-4 bg-[var(--nv-surface)] p-6">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#B6842D]/30 bg-[var(--nv-gold-soft)] px-3 py-1 text-xs font-semibold text-[var(--nv-gold)] dark:border-[#E5B869]/30">
            Sample Data • Works offline without an API key or account
          </div>
          <h1 className="nv-serif mt-2.5 text-3xl font-normal tracking-tight text-[var(--nv-ink)] sm:text-4xl">
            Interactive Food Intelligence Walkthrough
          </h1>
          <p className="mt-1 text-sm text-[var(--nv-ink-muted)]">
            Switch between 3 preloaded sample meals below or step through the
            6-station tour to inspect every part of a nutrition report.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={handleLoadSamplesIntoWorkspace}
            className="inline-flex items-center gap-2 rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] px-4 py-2.5 text-xs font-semibold text-[var(--nv-ink)] transition-colors hover:border-[var(--nv-border-hover)]"
          >
            {loadedToWorkspace ? (
              <>
                <Check className="h-4 w-4 text-[var(--nv-gold)]" />
                Samples Loaded
              </>
            ) : (
              <>
                <DatabaseZap className="h-4 w-4 text-[var(--nv-gold)]" />
                Load Samples to Dashboard
              </>
            )}
          </button>

          <Link
            href="/scanner"
            className="inline-flex items-center gap-2 rounded-xl bg-[#B6842D] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#9E7122] dark:bg-[#E5B869] dark:text-[#0B0B0D] dark:hover:bg-[#ECC67F]"
          >
            <Camera className="h-4 w-4" />
            Live Scanner
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </section>

      {loadedToWorkspace && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--nv-border)] bg-[var(--nv-mint)] px-4 py-2.5 text-xs text-[var(--nv-forest)]">
          <span>
            Loaded all 3 sample meals into your browser&apos;s{" "}
            <strong>Dashboard</strong> and <strong>History</strong>.
          </span>
          <Link href="/dashboard" className="font-bold hover:underline">
            Open Dashboard →
          </Link>
        </div>
      )}

      {/* Sample Meal Selector */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-[var(--nv-ink)]">
            1. Select a sample meal
          </h2>
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--nv-ink-muted)]">
            <UserCheck className="h-3.5 w-3.5 text-[var(--nv-gold)]" />
            Profile: <strong className="text-[var(--nv-ink)]">{activeMeal.profileLabel}</strong>
          </span>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {DEMO_SAMPLE_MEALS.map((meal) => {
            const active = meal.id === activeMeal.id;
            return (
              <button
                key={meal.id}
                type="button"
                onClick={() => setSelectedMealId(meal.id)}
                className={`nv-card flex flex-col overflow-hidden text-left transition-all ${
                  active
                    ? "ring-2 ring-[#B6842D] dark:ring-[#E5B869]"
                    : "hover:border-[#B6842D]/50 dark:hover:border-[#E5B869]/50"
                }`}
              >
                <div className="relative h-36 w-full overflow-hidden border-b border-[var(--nv-border)] bg-[var(--nv-surface-muted)]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={meal.imageUrl}
                    alt={meal.analysis.primaryFood}
                    className="h-full w-full object-cover"
                  />
                  {active && (
                    <span className="absolute top-2.5 right-2.5 rounded-full bg-[#B6842D] px-2.5 py-0.5 text-[11px] font-semibold text-white dark:bg-[#E5B869] dark:text-[#0B0B0D]">
                      Selected
                    </span>
                  )}
                </div>

                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    <span className="text-[11px] font-medium text-[var(--nv-gold)]">
                      {meal.badge}
                    </span>
                    <h3 className="mt-1 text-sm font-bold text-[var(--nv-ink)]">
                      {meal.analysis.primaryFood}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-[var(--nv-ink-muted)]">
                      {meal.tagline}
                    </p>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-2 border-t border-[var(--nv-border)] pt-2.5 font-mono text-[11px] font-medium text-[var(--nv-ink)] tabular-nums">
                    <span>~{meal.analysis.macros.calories.value} kcal</span>
                    <span>• {meal.analysis.macros.proteinGrams.value}g P</span>
                    <span>• {meal.analysis.macros.fiberGrams.value}g Fiber</span>
                    <span>• {meal.analysis.scientificExplanation.overallConfidence}% conf.</span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Guided Exhibition Tour */}
      <section className="nv-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--nv-border)] pb-3.5">
          <div className="flex items-center gap-2">
            <Compass className="h-4 w-4 text-[var(--nv-gold)]" />
            <h2 className="text-sm font-bold text-[var(--nv-ink)]">
              2. Guided walkthrough
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                jumpToStation(
                  stationIndex > 0
                    ? stationIndex - 1
                    : EXHIBITION_STATIONS.length - 1
                )
              }
              className="inline-flex items-center gap-1 rounded-lg border border-[var(--nv-border)] bg-[var(--nv-bg)] px-2.5 py-1.5 text-xs font-medium text-[var(--nv-ink)] hover:bg-[var(--nv-surface-muted)]"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Prev
            </button>
            <span className="font-mono text-xs font-semibold text-[var(--nv-ink-muted)]">
              {stationIndex + 1} / {EXHIBITION_STATIONS.length}
            </span>
            <button
              type="button"
              onClick={() =>
                jumpToStation((stationIndex + 1) % EXHIBITION_STATIONS.length)
              }
              className="inline-flex items-center gap-1 rounded-lg bg-[#1b4332] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#245741] dark:bg-[#52b788] dark:text-[#0c1210]"
            >
              Next Station
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div className="mt-3.5 grid gap-2 sm:grid-cols-3 lg:grid-cols-6">
          {EXHIBITION_STATIONS.map((st, idx) => {
            const active = idx === stationIndex;
            return (
              <button
                key={st.step}
                type="button"
                onClick={() => jumpToStation(idx)}
                className={`rounded-lg border px-3 py-2 text-left text-xs transition-colors ${
                  active
                    ? "border-[#1b4332] bg-[var(--nv-mint)] font-semibold text-[var(--nv-forest)] dark:border-[#52b788]"
                    : "border-[var(--nv-border)] bg-[var(--nv-bg)] text-[var(--nv-ink-muted)] hover:text-[var(--nv-ink)]"
                }`}
              >
                <div className="font-mono text-[10px] opacity-75">
                  {st.step}
                </div>
                <div className="mt-0.5 truncate">{st.title}</div>
              </button>
            );
          })}
        </div>

        <div className="mt-3.5 grid gap-3 rounded-xl border border-[var(--nv-border)] bg-[var(--nv-bg)] p-4 md:grid-cols-12">
          <div className="md:col-span-7">
            <div className="text-xs font-bold text-[#1b4332] dark:text-[#52b788]">
              {activeStation.step}. {activeStation.title}
            </div>
            <p className="mt-1 text-xs leading-relaxed text-[var(--nv-ink)] sm:text-sm">
              {activeStation.scienceFocus}
            </p>
          </div>
          <div className="rounded-lg border border-[var(--nv-border)] bg-[var(--nv-surface)] p-3 md:col-span-5">
            <div className="text-[11px] font-semibold text-[var(--nv-ink-muted)]">
              Try it below
            </div>
            <p className="mt-1 text-xs leading-relaxed text-[var(--nv-ink)]">
              {activeStation.visitorPrompt}
            </p>
          </div>
        </div>
      </section>

      {/* Full Interactive Analysis Dashboard */}
      <FoodAnalysisDashboard
        key={activeMeal.id}
        initialAnalysis={activeMeal.analysis}
        profile={activeMeal.profile}
        imageUrl={activeMeal.imageUrl}
        isDemo
      />
    </div>
  );
}
