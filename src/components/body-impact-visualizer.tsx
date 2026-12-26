"use client";

import { useMemo, useState } from "react";
import {
  Dumbbell,
  Info,
  Layers,
  RotateCw,
  Utensils,
} from "lucide-react";
import type { FoodAnalysisResult, OrganId } from "@/types/nutrition";
import { getAnatomyDietGuide } from "@/lib/anatomy-nutrition-guide";
import { computeOrganTonesFromItems } from "@/lib/nutrition-helpers";
import { EvidenceBadge } from "@/components/ui/primitives";
import {
  ANATOMY_MUSCLE_CATALOG,
  Anatomy3DViewer,
  type AnatomyLayerMode,
} from "@/components/anatomy-3d-viewer";

type BodyImpactItem = FoodAnalysisResult["bodyImpact"][number];
type CategoryFilter = "all" | "benefits" | "risks" | "support";
type BodyView = "front" | "back";

interface SystemMeta {
  id: OrganId;
  label: string;
  view: "front" | "back" | "both";
}

const SYSTEMS: SystemMeta[] = [
  { id: "muscles", label: "Muscles", view: "both" },
  { id: "heart", label: "Heart", view: "front" },
  { id: "brain", label: "Brain", view: "both" },
  { id: "liver", label: "Liver", view: "front" },
  { id: "stomach", label: "Stomach", view: "front" },
  { id: "intestines", label: "Intestines", view: "front" },
  { id: "kidneys", label: "Kidneys", view: "back" },
  { id: "bones", label: "Bones", view: "both" },
  { id: "skin", label: "Skin", view: "both" },
];

const CATEGORY_LABELS: Record<CategoryFilter, string> = {
  all: "All Nutritional Insights",
  benefits: "Potential benefits",
  risks: "Excessive consumption risks",
  support: "Nutritional support",
};

export function BodyImpactVisualizer({
  items,
  foodName,
}: {
  items: BodyImpactItem[];
  foodName: string;
}) {
  const [view, setView] = useState<BodyView>("front");
  const [layerMode, setLayerMode] = useState<AnatomyLayerMode>("combined");
  const [category, setCategory] = useState<CategoryFilter>("all");
  const [selectedOrgan, setSelectedOrgan] = useState<OrganId>(
    items[0]?.organId ?? "muscles"
  );
  const [focusedMuscleLabel, setFocusedMuscleLabel] = useState<string | null>(
    null
  );

  const filteredItems = useMemo(() => {
    if (category === "all") return items;
    return items.filter((item) => item.category === category);
  }, [items, category]);

  const highlightedOrgans = useMemo(() => {
    const map = new Map<OrganId, BodyImpactItem[]>();
    for (const item of filteredItems) {
      const list = map.get(item.organId) ?? [];
      list.push(item);
      map.set(item.organId, list);
    }
    return map;
  }, [filteredItems]);

  const activeDetails = useMemo(() => {
    const matching = filteredItems.filter((i) => i.organId === selectedOrgan);
    if (matching.length > 0) return matching;
    return items.filter((i) => i.organId === selectedOrgan);
  }, [filteredItems, items, selectedOrgan]);

  const activeSystem = SYSTEMS.find((o) => o.id === selectedOrgan);
  const anatomyDiet = getAnatomyDietGuide(selectedOrgan, focusedMuscleLabel);

  const organTones = useMemo(() => {
    return computeOrganTonesFromItems(items);
  }, [items]);

  const selectOrgan = (id: OrganId, muscleLabel: string | null = null) => {
    setSelectedOrgan(id);
    setFocusedMuscleLabel(muscleLabel);
    if (muscleLabel) {
      const found = ANATOMY_MUSCLE_CATALOG.find((m) => m.label === muscleLabel);
      if (found) setView(found.side);
    }
  };

  const anteriorMuscles = ANATOMY_MUSCLE_CATALOG.filter((m) => m.side === "front");
  const posteriorMuscles = ANATOMY_MUSCLE_CATALOG.filter((m) => m.side === "back");

  return (
    <div className="nv-card p-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--nv-border)] pb-5">
        <div>
          <h3 className="nv-serif text-2xl font-normal text-[var(--nv-ink)]">
            3D Muscle &amp; Organ Explorer
          </h3>
          <p className="mt-1 text-xs text-[var(--nv-ink-muted)]">
            Rotate 360° or click any sculpted muscle or organ to view nutritional context for{" "}
            <strong className="text-[var(--nv-ink)]">{foodName}</strong>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Category Dropdown */}
          <label className="sr-only" htmlFor="body-category-select">
            Filter body impact category
          </label>
          <select
            id="body-category-select"
            value={category}
            onChange={(e) => setCategory(e.target.value as CategoryFilter)}
            className="rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] px-3 py-2 text-xs font-semibold text-[var(--nv-ink)] outline-none focus:border-[var(--nv-gold)]"
          >
            {(Object.keys(CATEGORY_LABELS) as CategoryFilter[]).map((key) => (
              <option key={key} value={key}>
                {CATEGORY_LABELS[key]}
              </option>
            ))}
          </select>

          {/* Layer Mode Toggle */}
          <div className="inline-flex rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] p-1">
            {(
              [
                { id: "combined", label: "Cutaway" },
                { id: "muscles", label: "Muscles" },
                { id: "skeleton", label: "Skeleton" },
                { id: "vascular", label: "Vessels & Organs" },
              ] as const
            ).map((mode) => (
              <button
                key={mode.id}
                type="button"
                onClick={() => {
                  setLayerMode(mode.id);
                  if (mode.id === "skeleton") {
                    setSelectedOrgan("bones");
                    setFocusedMuscleLabel(null);
                  } else if (mode.id === "muscles") {
                    setSelectedOrgan("muscles");
                    setFocusedMuscleLabel(null);
                  }
                }}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                  layerMode === mode.id
                    ? "bg-[#B6842D] text-white dark:bg-[#E5B869] dark:text-[#0B0B0D]"
                    : "text-[var(--nv-ink-muted)] hover:text-[var(--nv-ink)]"
                }`}
              >
                {mode.label}
              </button>
            ))}
          </div>

          {/* Front / Back Toggle */}
          <div className="inline-flex rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] p-1">
            <button
              type="button"
              onClick={() => setView("front")}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                view === "front"
                  ? "bg-[#B6842D] text-white dark:bg-[#E5B869] dark:text-[#0B0B0D]"
                  : "text-[var(--nv-ink-muted)] hover:text-[var(--nv-ink)]"
              }`}
            >
              Front View
            </button>
            <button
              type="button"
              onClick={() => setView("back")}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                view === "back"
                  ? "bg-[#B6842D] text-white dark:bg-[#E5B869] dark:text-[#0B0B0D]"
                  : "text-[var(--nv-ink-muted)] hover:text-[var(--nv-ink)]"
              }`}
            >
              Back View
            </button>
          </div>
        </div>
      </div>

      <div className="mt-6 grid items-start gap-8 lg:grid-cols-12">
        {/* Interactive 3D Anatomical Canvas */}
        <div className="flex flex-col items-center rounded-2xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] p-4 lg:col-span-5">
          <div className="mb-2 flex w-full items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-[var(--nv-ink-muted)]">
            <span className="inline-flex items-center gap-1.5">
              <Layers className="h-3.5 w-3.5 text-[var(--nv-gold)]" />
              {view === "front" ? "3D Anterior Anatomy" : "3D Posterior Anatomy"}
            </span>
            <button
              type="button"
              onClick={() => setView((v) => (v === "front" ? "back" : "front"))}
              className="inline-flex items-center gap-1 font-bold text-[var(--nv-gold)] hover:underline"
            >
              <RotateCw className="h-3 w-3" />
              Flip View
            </button>
          </div>

          <div className="mb-2.5 flex h-7 w-full items-center justify-center rounded-lg border border-[var(--nv-border)] bg-[var(--nv-surface)] px-3 text-xs font-bold text-[var(--nv-ink)]">
            {focusedMuscleLabel && selectedOrgan === "muscles"
              ? focusedMuscleLabel
              : `${activeSystem?.label ?? "Muscles"} — Drag to rotate or tap region`}
          </div>

          <Anatomy3DViewer
            view={view}
            layerMode={layerMode}
            onChangeLayerMode={(nextMode) => {
              setLayerMode(nextMode);
              if (nextMode === "skeleton") {
                setSelectedOrgan("bones");
                setFocusedMuscleLabel(null);
              } else if (nextMode === "muscles") {
                setSelectedOrgan("muscles");
                setFocusedMuscleLabel(null);
              }
            }}
            selectedOrgan={selectedOrgan}
            focusedMuscleLabel={focusedMuscleLabel}
            muscleTone={organTones.muscles}
            organTones={organTones}
            onSelectOrgan={selectOrgan}
            onChangeView={setView}
          />

          {/* Legend */}
          <div className="mt-3 flex flex-wrap items-center justify-center gap-3 text-[11px] text-[var(--nv-ink-muted)]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#22C55E]" />
              Good Effect (Green)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#EF4444]" />
              Harmful / Caution (Red)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#E5B869]" />
              Selected Focus
            </span>
          </div>
        </div>

        {/* Right: Quick System & Muscle Selector + Detailed Insights */}
        <div className="space-y-4 lg:col-span-7">
          {/* System Pills */}
          <div>
            <div className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[var(--nv-ink-muted)]">
              Body Systems &amp; Organs
            </div>
            <div className="flex flex-wrap gap-2">
              {SYSTEMS.map((sys) => {
                const count = highlightedOrgans.get(sys.id)?.length ?? 0;
                const isSelected = selectedOrgan === sys.id;
                return (
                  <button
                    key={sys.id}
                    type="button"
                    onClick={() => {
                      selectOrgan(sys.id);
                      if (sys.view === "back") setView("back");
                      if (sys.view === "front") setView("front");
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${
                      isSelected
                        ? "bg-[#B6842D] text-white dark:bg-[#E5B869] dark:text-[#0B0B0D]"
                        : count > 0
                          ? "border border-[#B6842D]/30 bg-[var(--nv-gold-soft)] text-[var(--nv-gold)]"
                          : "border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] text-[var(--nv-ink-muted)]"
                    }`}
                  >
                    {sys.label}
                    {count > 0 && (
                      <span className="rounded-full bg-black/10 px-1.5 py-0.5 text-[10px] dark:bg-white/15">
                        {count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Full Anterior + Posterior 3D Muscle Selector */}
          <div className="space-y-3 rounded-2xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] p-3.5">
            <div className="flex items-center justify-between gap-2 text-[11px] font-bold uppercase tracking-wider text-[var(--nv-ink-muted)]">
              <span className="inline-flex items-center gap-1.5">
                <Dumbbell className="h-3.5 w-3.5 text-[var(--nv-coral)]" />
                All 3D Sculpted Muscle Groups ({ANATOMY_MUSCLE_CATALOG.length})
              </span>
              {focusedMuscleLabel && (
                <button
                  type="button"
                  onClick={() => setFocusedMuscleLabel(null)}
                  className="text-[11px] font-bold text-[var(--nv-gold)] hover:underline"
                >
                  Highlight All
                </button>
              )}
            </div>

            <div className="space-y-2">
              <div>
                <div className="mb-1 text-[10px] font-bold uppercase tracking-wider text-[var(--nv-ink-muted)]">
                  Anterior (Front) Muscles
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {anteriorMuscles.map((m) => {
                    const active =
                      selectedOrgan === "muscles" && focusedMuscleLabel === m.label;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => selectOrgan("muscles", m.label)}
                        className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                          active
                            ? "bg-[#C45B3E] text-white dark:bg-[#E07A5F] dark:text-[#0B0B0D]"
                            : "border border-[var(--nv-border)] bg-[var(--nv-surface)] text-[var(--nv-ink)] hover:border-[var(--nv-coral)]"
                        }`}
                      >
                        {m.shortLabel}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="mb-1 text-[10px] font-bold uppercase tracking-wider text-[var(--nv-ink-muted)]">
                  Posterior (Back) Muscles
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {posteriorMuscles.map((m) => {
                    const active =
                      selectedOrgan === "muscles" && focusedMuscleLabel === m.label;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => selectOrgan("muscles", m.label)}
                        className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                          active
                            ? "bg-[#C45B3E] text-white dark:bg-[#E07A5F] dark:text-[#0B0B0D]"
                            : "border border-[var(--nv-border)] bg-[var(--nv-surface)] text-[var(--nv-ink)] hover:border-[var(--nv-coral)]"
                        }`}
                      >
                        {m.shortLabel}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Selected Region Detail Card */}
          <div className="rounded-2xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="text-base font-bold text-[var(--nv-ink)]">
                  {activeSystem?.label ?? "Selected System"} Impact Notes
                </h4>
                {selectedOrgan === "muscles" && focusedMuscleLabel && (
                  <p className="mt-0.5 text-xs font-semibold text-[var(--nv-coral)]">
                    Selected 3D Muscle: {focusedMuscleLabel}
                  </p>
                )}
                {selectedOrgan === "bones" && focusedMuscleLabel && (
                  <p className="mt-0.5 text-xs font-semibold text-[var(--nv-gold)]">
                    Selected 3D Bone: {focusedMuscleLabel.replace(/^Bone:\s*/i, "")}
                  </p>
                )}
              </div>
              <span className="text-xs font-medium text-[var(--nv-ink-muted)]">
                {CATEGORY_LABELS[category]}
              </span>
            </div>

            {/* Recommended Foods to Keep Selected Muscle/Bone/Organ Healthier */}
            <div className="mt-4 rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface)] p-4">
              <div className="flex items-center gap-2">
                <Utensils className="h-4 w-4 text-[var(--nv-gold)]" />
                <h5 className="text-sm font-bold text-[var(--nv-ink)]">
                  {anatomyDiet.heading}
                </h5>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-[var(--nv-ink-muted)]">
                {anatomyDiet.whyItNeedsIt}
              </p>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {anatomyDiet.foodsToEat.map((food) => (
                  <div
                    key={food.name}
                    className="rounded-lg border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] p-2.5"
                  >
                    <div className="flex items-start justify-between gap-1.5">
                      <span className="text-xs font-bold text-[var(--nv-ink)]">
                        {food.name}
                      </span>
                      <span className="shrink-0 rounded-full bg-[var(--nv-gold-soft)] px-2 py-0.5 text-[10px] font-semibold text-[var(--nv-gold)]">
                        {food.keyNutrient}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-[var(--nv-ink-muted)]">
                      {food.benefit}
                    </p>
                  </div>
                ))}
              </div>
              <p className="mt-2.5 text-[11px] text-[var(--nv-ink-muted)]">
                <strong className="text-[var(--nv-gold)]">Tip:</strong>{" "}
                {anatomyDiet.dailyTip}
              </p>
            </div>

            {activeDetails.length === 0 ? (
              <div className="mt-4 flex items-start gap-2.5 text-sm text-[var(--nv-ink-muted)]">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-[var(--nv-gold)]" />
                <p>
                  No specific {category === "all" ? "" : `${category} `}notes
                  were flagged for {activeSystem?.label ?? "this region"} from
                  this food alone. Switch categories or choose another
                  highlighted muscle or organ.
                </p>
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                {activeDetails.map((detail, idx) => (
                  <div
                    key={`${detail.organId}-${detail.category}-${idx}`}
                    className="rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface)] p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-bold text-[var(--nv-ink)]">
                        {detail.headline}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                            detail.category === "risks"
                              ? "bg-[var(--nv-coral-soft)] text-[var(--nv-coral)]"
                              : "bg-[var(--nv-gold-soft)] text-[var(--nv-gold)]"
                          }`}
                        >
                          {detail.category === "risks"
                            ? "Excess Caution"
                            : detail.category === "benefits"
                              ? "Potential Benefit"
                              : "Nutritional Support"}
                        </span>
                        <EvidenceBadge level={detail.evidenceLevel} />
                      </div>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-[var(--nv-ink-muted)] sm:text-sm">
                      {detail.explanation}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
