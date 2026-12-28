"use client";

import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  AlertTriangle,
  Bookmark,
  BookmarkCheck,
  BookOpen,
  CheckCircle2,
  Clock,
  Download,
  Dumbbell,
  MessageSquareText,
  Printer,
  Scale,
  Share2,
  ThermometerSnowflake,
  Utensils,
} from "lucide-react";
import type { FoodAnalysisResult, UserProfile } from "@/types/nutrition";
import {
  buildAnalysisReportMarkdown,
  resolveExpiryAndLabelInfo,
  resolveHealthAssessment,
  scaleAnalysisByGrams,
} from "@/lib/nutrition-helpers";
import { isFoodSavedByScanId } from "@/lib/local-store";
import { saveFavoriteFood } from "@/lib/data-store";
import { EvidenceBadge, SectionHeader } from "@/components/ui/primitives";
import { CalorieAndMacroShowcase } from "@/components/calorie-macro-showcase";
import { VitaminsMineralsPanel } from "@/components/vitamins-minerals-panel";
import { ShareCardModal } from "@/components/share-card-modal";
import { FoodDnaCard } from "@/components/food-dna-card";
import { TrustProvenancePanel } from "@/components/trust-provenance-panel";

const MacroDistributionCharts = dynamic(
  () =>
    import("@/components/nutrition-charts").then(
      (m) => m.MacroDistributionCharts
    ),
  {
    ssr: false,
    loading: () => (
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="nv-card h-80 animate-pulse bg-[var(--nv-surface-muted)]" />
        <div className="nv-card h-80 animate-pulse bg-[var(--nv-surface-muted)]" />
      </div>
    ),
  }
);

const BodyImpactVisualizer = dynamic(
  () =>
    import("@/components/body-impact-visualizer").then(
      (m) => m.BodyImpactVisualizer
    ),
  {
    ssr: false,
    loading: () => (
      <div className="nv-card h-[460px] animate-pulse bg-[var(--nv-surface-muted)]" />
    ),
  }
);

type ReportTab = "macros" | "body" | "goals" | "safety" | "all";

export function FoodAnalysisDashboard({
  initialAnalysis,
  profile,
  scanId,
  imageUrl,
  isDemo = false,
  onCorrectionRequest,
}: {
  initialAnalysis: FoodAnalysisResult;
  profile?: Partial<UserProfile> | null;
  scanId?: string | null;
  imageUrl?: string | null;
  isDemo?: boolean;
  onCorrectionRequest?: () => void;
}) {
  const [servingGrams, setServingGrams] = useState<number>(
    initialAnalysis.estimatedServingSize.gramsEstimate
  );
  const [saved, setSaved] = useState<boolean>(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [reportTab, setReportTab] = useState<ReportTab>("macros");
  const [shareModalOpen, setShareModalOpen] = useState(false);

  useEffect(() => {
    const effectiveId = scanId ?? (isDemo ? "demo" : null);
    queueMicrotask(() => {
      setSaved(isFoodSavedByScanId(effectiveId));
      setServingGrams(initialAnalysis.estimatedServingSize.gramsEstimate);
    });
  }, [scanId, isDemo, initialAnalysis]);

  useEffect(() => {
    const onJump = (evt: Event) => {
      const targetId = (evt as CustomEvent<string>).detail;
      if (targetId === "demo-station-body") setReportTab("body");
      else if (targetId === "demo-station-insights") setReportTab("goals");
      else if (targetId === "demo-station-safety" || targetId === "demo-station-science")
        setReportTab("safety");
      else if (targetId === "demo-station-macros" || targetId === "demo-station-vision")
        setReportTab("macros");
    };
    window.addEventListener("nv-jump-station", onJump);
    return () => window.removeEventListener("nv-jump-station", onJump);
  }, []);

  const analysis = useMemo(
    () => scaleAnalysisByGrams(initialAnalysis, servingGrams),
    [initialAnalysis, servingGrams]
  );

  const healthScore = useMemo(
    () => resolveHealthAssessment(analysis),
    [analysis]
  );
  const expiryInfo = useMemo(
    () => resolveExpiryAndLabelInfo(analysis),
    [analysis]
  );

  const handleDownloadReport = () => {
    const md = buildAnalysisReportMarkdown(analysis, isDemo);
    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${analysis.primaryFood.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-nutrivision-report.md`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleSaveFood = async () => {
    const effectiveScanId = scanId ?? (isDemo ? "demo" : null);
    const res = await saveFavoriteFood({
      scanId: effectiveScanId,
      analysis,
    });

    if (res.ok) {
      setSaved(true);
      setSaveMessage(
        res.savedToCloud
          ? "Saved to your Supabase Cloud & local food library."
          : "Saved to your food library in History."
      );
    } else {
      setSaveMessage("Unable to save food item.");
    }
  };

  const chatHref = scanId
    ? `/chat?scanId=${encodeURIComponent(scanId)}`
    : isDemo
      ? "/chat?demo=1"
      : "/chat";

  const showMacros = reportTab === "macros" || reportTab === "all";
  const showBody = reportTab === "body" || reportTab === "all";
  const showGoals = reportTab === "goals" || reportTab === "all";
  const showSafety = reportTab === "safety" || reportTab === "all";

  return (
    <div className="space-y-6">
      {/* 1. FOOD OVERVIEW CARD */}
      <section id="demo-station-vision" className="nv-card overflow-hidden p-6 sm:p-8">
        <div className="grid gap-6 lg:grid-cols-12">
          {imageUrl && (
            <div className="lg:col-span-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={imageUrl}
                alt={analysis.primaryFood}
                className="h-56 w-full rounded-2xl border border-[var(--nv-border)] object-cover lg:h-full"
              />
            </div>
          )}
          <div className={imageUrl ? "lg:col-span-8" : "lg:col-span-12"}>
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  {isDemo && (
                    <span className="rounded-full bg-[#DDF5E5] px-3 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#102F25] dark:bg-[#1b4132] dark:text-[#c7f0d4]">
                      Demo Mode Sample
                    </span>
                  )}
                  <EvidenceBadge level="estimated" />
                  <span className="rounded-full border border-[var(--nv-border)] px-3 py-0.5 text-[11px] font-semibold text-[var(--nv-ink-muted)]">
                    Confidence: {analysis.scientificExplanation.overallConfidence}%
                  </span>
                </div>
                <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-[var(--nv-ink)] sm:text-3xl">
                  {analysis.primaryFood}
                </h2>
                <p className="mt-1 text-sm text-[var(--nv-ink-muted)]">
                  Estimated Serving: {analysis.estimatedServingSize.description} (
                  {analysis.estimatedServingSize.minGrams}–
                  {analysis.estimatedServingSize.maxGrams} g range)
                </p>
                {analysis.alternativeIdentifications.length > 0 && (
                  <p className="mt-1.5 text-xs text-[var(--nv-ink-muted)]">
                    <strong>Alternative possibilities:</strong>{" "}
                    {analysis.alternativeIdentifications.join(", ")}
                  </p>
                )}

                {/* Health Score % Verdict + Label/Expiry Strip */}
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--nv-ink-muted)]">
                        Health Score
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 font-mono text-xs font-bold ${
                          healthScore.isHealthy
                            ? "bg-[var(--nv-gold-soft)] text-[var(--nv-gold)]"
                            : "bg-[var(--nv-coral-soft)] text-[var(--nv-coral)]"
                        }`}
                      >
                        {healthScore.isHealthy
                          ? `${healthScore.healthPercentage}% Healthy`
                          : `${healthScore.healthPercentage}% • Limit`}
                      </span>
                    </div>
                    <div className="mt-1 text-xs font-bold text-[var(--nv-ink)]">
                      {healthScore.verdictLabel}
                    </div>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-[var(--nv-ink-muted)]">
                      {healthScore.verdictSummary}
                    </p>
                    {healthScore.potentialDiseaseRisks &&
                      healthScore.potentialDiseaseRisks.length > 0 && (
                        <p className="mt-1.5 border-t border-[var(--nv-border)] pt-1.5 text-[11px] leading-snug text-[var(--nv-coral)]">
                          <strong>Health Risk Watch:</strong>{" "}
                          <span className="text-[var(--nv-ink-muted)]">
                            {healthScore.potentialDiseaseRisks[0]}
                          </span>
                        </p>
                      )}
                  </div>

                  <div className="rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--nv-ink-muted)]">
                        {expiryInfo.labelType === "labelled_packaged"
                          ? "Packaged Expiry Dates"
                          : "Freshness & Storage"}
                      </span>
                      <span className="rounded-full border border-[var(--nv-border)] bg-[var(--nv-surface)] px-2 py-0.5 text-[10px] font-bold uppercase text-[var(--nv-gold)]">
                        {expiryInfo.expiryStatus === "fresh_safe"
                          ? "In Date"
                          : expiryInfo.expiryStatus === "use_soon"
                            ? "Use Soon"
                            : expiryInfo.expiryStatus === "expired_or_spoiled"
                              ? "Expired"
                              : expiryInfo.expiryStatus === "estimated_shelf_life"
                                ? "Fresh Guide"
                                : "Check Pack"}
                      </span>
                    </div>
                    <div className="mt-1.5 space-y-0.5 text-[11.5px] text-[var(--nv-ink)]">
                      <div>
                        <strong>Made / Cooked:</strong>{" "}
                        <span className="text-[var(--nv-ink-muted)]">
                          {expiryInfo.manufacturingDate ?? "Check pack stamp"}
                        </span>
                      </div>
                      <div>
                        <strong>Eat By / Best Before:</strong>{" "}
                        <span className="text-[var(--nv-ink-muted)]">
                          {expiryInfo.expiryDate ?? expiryInfo.shelfLifeWindow}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="no-print flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleSaveFood}
                  disabled={saved}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--nv-border)] bg-[var(--nv-bg)] px-3.5 py-2 text-xs font-semibold text-[var(--nv-ink)] transition-colors hover:bg-[var(--nv-mint)]/60 disabled:opacity-70"
                >
                  {saved ? (
                    <BookmarkCheck className="h-4 w-4 text-[#4C9A52]" />
                  ) : (
                    <Bookmark className="h-4 w-4" />
                  )}
                  {saved ? "Saved" : "Save Food"}
                </button>
                <button
                  type="button"
                  onClick={() => setShareModalOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#059669]/35 bg-[#059669]/12 px-3.5 py-2 text-xs font-bold text-[#059669] transition-colors hover:bg-[#059669]/20 dark:text-[#34D399]"
                >
                  <Share2 className="h-4 w-4" />
                  Share Story Card
                </button>
                <button
                  type="button"
                  onClick={handleDownloadReport}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--nv-border)] bg-[var(--nv-bg)] px-3.5 py-2 text-xs font-semibold text-[var(--nv-ink)] transition-colors hover:bg-[var(--nv-surface-muted)]"
                >
                  <Download className="h-4 w-4" />
                  Download Report
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--nv-border)] bg-[var(--nv-bg)] px-3.5 py-2 text-xs font-semibold text-[var(--nv-ink)] transition-colors hover:bg-[var(--nv-surface-muted)]"
                >
                  <Printer className="h-4 w-4" />
                  Print / PDF
                </button>
                <Link
                  href={chatHref}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#102F25] px-3.5 py-2 text-xs font-semibold text-white dark:bg-[#8BCB88] dark:text-[#102F25]"
                >
                  <MessageSquareText className="h-4 w-4" />
                  Ask AI Expert
                </Link>
              </div>
            </div>

            {saveMessage && (
              <p className="mt-2 text-xs font-medium text-[#4C9A52]">
                {saveMessage}
              </p>
            )}

            {/* Multi-Food Identification Breakdown */}
            <div className="mt-5">
              <div className="text-xs font-semibold uppercase tracking-wider text-[var(--nv-ink-muted)]">
                Identified Plate Components
              </div>
              <div className="mt-2 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {analysis.identifiedFoods.map((item, idx) => (
                  <div
                    key={`${item.name}-${idx}`}
                    className="rounded-xl border border-[var(--nv-border)] bg-[var(--nv-bg)] p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[var(--nv-ink)]">
                        {item.name}
                      </span>
                      <span className="rounded-full bg-[var(--nv-gold-soft)] px-2 py-0.5 font-mono text-[11px] font-bold text-[var(--nv-gold)]">
                        {item.confidence}%
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-[var(--nv-ink-muted)]">
                      {item.category} — {item.visualCues}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Interactive Serving Size Correction */}
            <div className="no-print mt-5 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[var(--nv-border)] bg-[var(--nv-bg)] px-4 py-3">
              <div className="flex items-center gap-2.5 text-xs text-[var(--nv-ink)]">
                <Scale className="h-4 w-4 text-[#4C9A52]" />
                <span>
                  <strong>Adjust Serving Weight (g):</strong> Scale estimates if
                  your actual portion differs
                </span>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={10}
                  max={3000}
                  value={servingGrams}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    if (val > 0) setServingGrams(val);
                  }}
                  aria-label="Serving weight in grams"
                  className="w-24 rounded-lg border border-[var(--nv-border)] bg-[var(--nv-surface)] px-2.5 py-1.5 text-xs font-bold text-[var(--nv-ink)]"
                />
                <span className="text-xs text-[var(--nv-ink-muted)]">g</span>
                <button
                  type="button"
                  onClick={() =>
                    setServingGrams(initialAnalysis.estimatedServingSize.gramsEstimate)
                  }
                  className="rounded-lg border border-[var(--nv-border)] px-2.5 py-1.5 text-xs font-medium text-[var(--nv-ink-muted)] hover:text-[var(--nv-ink)]"
                >
                  Reset
                </button>
                {onCorrectionRequest && (
                  <button
                    type="button"
                    onClick={onCorrectionRequest}
                    className="rounded-lg bg-[var(--nv-gold-soft)] px-2.5 py-1.5 text-xs font-bold text-[var(--nv-gold)]"
                  >
                    Correct Food / Re-Scan
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* PLAIN-ENGLISH QUICK VERDICT STRIP */}
        <div className="mt-6 grid gap-3 rounded-2xl border border-[var(--nv-border)] bg-[var(--nv-mint)]/35 p-4 md:grid-cols-12 md:items-center">
          <div className="md:col-span-7">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--nv-forest)]">
              Meal Summary at a Glance
            </div>
            <p className="mt-1 text-xs leading-relaxed font-medium text-[var(--nv-ink)] sm:text-sm">
              {analysis.personalizedInsights.summary}
            </p>
          </div>
          <div className="grid grid-cols-3 gap-2 md:col-span-5">
            <div className="rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface)] p-2.5 text-center">
              <div className="text-[10px] font-medium text-[var(--nv-ink-muted)]">Energy</div>
              <div className="mt-0.5 font-mono text-sm font-extrabold text-[var(--nv-ink)]">
                {analysis.macros.calories.value} kcal
              </div>
            </div>
            <div className="rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface)] p-2.5 text-center">
              <div className="text-[10px] font-medium text-[var(--nv-ink-muted)]">Protein</div>
              <div className="mt-0.5 font-mono text-sm font-extrabold text-[var(--nv-coral)]">
                {analysis.macros.proteinGrams.value} g
              </div>
            </div>
            <div className="rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface)] p-2.5 text-center">
              <div className="text-[10px] font-medium text-[var(--nv-ink-muted)]">Best Timing</div>
              <div className="mt-0.5 truncate text-xs font-bold text-[var(--nv-ink)]">
                {analysis.suitableMealTimings.bestTimings[0] ?? "Any meal"}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* COMPACT ZERO-SCROLL SECTION TABS */}
      <nav
        id="report-tabs"
        aria-label="Report view tabs"
        className="no-print sticky top-20 z-20 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--nv-border)] bg-[var(--nv-surface)] p-2"
      >
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: "macros", label: "01 Calories & Macros" },
              { id: "body", label: "02 3D Body Map" },
              { id: "goals", label: "03 Goals, Benefits & Swaps" },
              { id: "safety", label: "04 Storage & Science" },
            ] as const
          ).map((tab) => {
            const active = reportTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setReportTab(tab.id)}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold ${
                  active
                    ? "bg-[#B6842D] text-white dark:bg-[#E5B869] dark:text-[#0B0B0D]"
                    : "text-[var(--nv-ink-muted)] hover:bg-[var(--nv-surface-muted)] hover:text-[var(--nv-ink)]"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setReportTab((t) => (t === "all" ? "macros" : "all"))}
          className={`rounded-xl border px-3 py-1.5 text-xs font-semibold ${
            reportTab === "all"
              ? "border-[#B6842D] bg-[var(--nv-gold-soft)] text-[var(--nv-gold)] dark:border-[#E5B869]"
              : "border-[var(--nv-border)] bg-[var(--nv-surface-nested)] text-[var(--nv-ink-muted)] hover:text-[var(--nv-ink)]"
          }`}
        >
          {reportTab === "all" ? "Compact Tab View" : "Show All (Scroll)"}
        </button>
      </nav>

      {/* 2. NUTRITIONAL BREAKDOWN CARDS + CALORIE RING */}
      {showMacros && (
        <>
          <FoodDnaCard
            analysis={analysis}
            imageUrl={imageUrl}
            isIllustrativeExample={isDemo}
            compact
          />

          <section id="demo-station-macros" className="scroll-mt-28 space-y-4">
            <SectionHeader
              step="01"
              title="Calories, Macros & Daily Target Share"
              subtitle="Calorie ring against daily plan, macronutrient energy split, and realistic min–max uncertainty intervals."
            />
            <CalorieAndMacroShowcase analysis={analysis} profile={profile} />
          </section>

          {/* 3. RECHARTS MACRONUTRIENT CHARTS */}
          <MacroDistributionCharts analysis={analysis} profile={profile} />

          {/* 4. VITAMINS & MINERALS */}
          <section id="demo-station-vitamins" className="scroll-mt-28">
            <VitaminsMineralsPanel analysis={analysis} maxItems={12} />
          </section>
        </>
      )}

      {/* F. INTERACTIVE HUMAN BODY IMPACT VISUALIZER */}
      {showBody && (
        <div id="demo-station-body" className="scroll-mt-28">
          <SectionHeader
            step="03"
            title="Interactive 3D Muscle & Organ Map"
            subtitle="Rotate 360°, switch Cutaway 3D vs Full Muscles, or click any muscle or organ to inspect."
          />
          <BodyImpactVisualizer
            items={analysis.bodyImpact}
            foodName={analysis.primaryFood}
          />
        </div>
      )}

      {/* 5 & 6. BENEFITS & POSSIBLE RISKS / LIMITATIONS */}
      {showGoals && (
        <>
          <section id="demo-station-benefits" className="scroll-mt-28 space-y-3">
        <SectionHeader
          step="04"
          title="Health Benefits, Allergens & Watch-Outs"
          subtitle="Balanced view of nutritional strengths alongside allergens or preparation-dependent limits."
        />
        <div className="grid gap-6 lg:grid-cols-2">
        <div className="nv-card p-6">
          <h3 className="flex items-center gap-2 text-lg font-extrabold text-[var(--nv-ink)]">
            <CheckCircle2 className="h-5 w-5 text-[var(--nv-gold)]" />
            Potential Nutritional Benefits
          </h3>
          <div className="mt-4 space-y-3">
            {analysis.potentialBenefits.map((b) => (
              <div
                key={b.title}
                className="rounded-2xl border border-[var(--nv-border)] bg-[var(--nv-bg)] p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-bold text-[var(--nv-ink)]">
                    {b.title}
                  </span>
                  <EvidenceBadge level={b.evidenceLevel} />
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--nv-ink-muted)] sm:text-sm">
                  {b.description}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="nv-card p-6">
          <h3 className="flex items-center gap-2 text-lg font-extrabold text-[var(--nv-ink)]">
            <AlertTriangle className="h-5 w-5 text-[#c77d1a]" />
            Dietary Limitations & Excess-Intake Risks
          </h3>
          <div className="mt-4 space-y-3">
            {analysis.dietaryLimitations.map((lim) => (
              <div
                key={lim.category}
                className="rounded-2xl border border-[var(--nv-border)] bg-[var(--nv-bg)] p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-bold text-[var(--nv-ink)]">
                    {lim.category}
                  </span>
                  <div className="flex flex-wrap gap-1">
                    {lim.relevantProfiles.map((rp) => (
                      <span
                        key={rp}
                        className="rounded-full bg-[var(--nv-warning-bg)] px-2 py-0.5 text-[10px] font-semibold text-[var(--nv-warning-ink)]"
                      >
                        {rp}
                      </span>
                    ))}
                  </div>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--nv-ink-muted)]">
                  {lim.description}
                </p>
              </div>
            ))}

            {analysis.excessiveConsumptionRisks.map((risk) => (
              <div
                key={risk.title}
                className="rounded-2xl border border-[var(--nv-border)] bg-[var(--nv-warning-bg)]/55 p-4"
              >
                <div className="text-sm font-bold text-[var(--nv-ink)]">
                  {risk.title}
                </div>
                <p className="mt-1 text-xs leading-relaxed text-[var(--nv-ink-muted)]">
                  {risk.description}
                </p>
                <p className="mt-1.5 text-[11px] font-semibold text-[var(--nv-warning-ink)]">
                  Context: {risk.thresholdContext}
                </p>
              </div>
            ))}
          </div>
        </div>
        </div>
      </section>

      {/* 7 & 8. PERSONALIZED FITNESS INSIGHTS, PORTION, TIMING, PAIRINGS & ALTERNATIVES */}
      <section id="demo-station-insights" className="scroll-mt-28 space-y-3">
        <SectionHeader
          step="05"
          title="Goal Alignment, Pairings & Smarter Swaps"
          subtitle="Tailored timing, synergistic side dishes, and lower-calorie or higher-protein alternatives."
        />
        <div className="grid gap-6 lg:grid-cols-12">
        <div className="nv-card space-y-4 p-6 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-lg font-extrabold text-[var(--nv-ink)]">
              <Dumbbell className="h-5 w-5 text-[var(--nv-gold)]" />
              Fitness &amp; Sports Fueling
            </h3>
          </div>

          <div className="rounded-2xl bg-[var(--nv-mint)]/45 p-4 text-sm font-medium text-[var(--nv-ink)]">
            {analysis.personalizedInsights.summary}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-[var(--nv-border)] bg-[var(--nv-bg)] p-3.5">
              <div className="text-xs font-bold uppercase tracking-wider text-[var(--nv-ink-muted)]">
                Fitness Goal Alignment
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-[var(--nv-ink)]">
                {analysis.personalizedInsights.fitnessGoalAlignment}
              </p>
            </div>
            <div className="rounded-xl border border-[var(--nv-border)] bg-[var(--nv-bg)] p-3.5">
              <div className="text-xs font-bold uppercase tracking-wider text-[var(--nv-ink-muted)]">
                Allergy & Restriction Check
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-[var(--nv-ink)]">
                {analysis.personalizedInsights.allergyAndRestrictionCheck}
              </p>
            </div>
            <div className="rounded-xl border border-[var(--nv-border)] bg-[var(--nv-bg)] p-3.5">
              <div className="text-xs font-bold uppercase tracking-wider text-[var(--nv-ink-muted)]">
                Sports Nutrition Insight
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-[var(--nv-ink)]">
                {analysis.personalizedInsights.sportsNutritionNote}
              </p>
            </div>
            <div className="rounded-xl border border-[var(--nv-border)] bg-[var(--nv-bg)] p-3.5">
              <div className="text-xs font-bold uppercase tracking-wider text-[var(--nv-ink-muted)]">
                Micronutrient Awareness
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-[var(--nv-ink)]">
                {analysis.personalizedInsights.deficiencyAwarenessNote}
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-[var(--nv-border)] bg-[var(--nv-bg)] p-4">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--nv-ink)]">
              <Clock className="h-4 w-4 text-[#4C9A52]" />
              Suitable Meal Timings: {analysis.suitableMealTimings.bestTimings.join(" • ")}
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-[var(--nv-ink-muted)]">
              {analysis.suitableMealTimings.contextNotes}{" "}
              {analysis.suitableMealTimings.prePostWorkoutNote}
            </p>
          </div>
        </div>

        {/* Modular Features: Pairings, Smart Alternatives, Knowledge Card */}
        <div className="space-y-6 lg:col-span-5">
          <div className="nv-card p-6">
            <h3 className="flex items-center gap-2 text-base font-extrabold text-[var(--nv-ink)]">
              <Utensils className="h-4 w-4 text-[#4C9A52]" />
              Food Pairing Recommendations
            </h3>
            <div className="mt-3 space-y-2.5">
              {analysis.foodPairings.map((pair) => (
                <div
                  key={pair.pairingName}
                  className="rounded-xl border border-[var(--nv-border)] bg-[var(--nv-bg)] p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[var(--nv-ink)]">
                      {pair.pairingName}
                    </span>
                    <span className="rounded-full bg-[var(--nv-mint)] px-2 py-0.5 text-[10px] font-semibold text-[#102F25] dark:text-[#DDF5E5]">
                      {pair.nutrientSynergy}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[var(--nv-ink-muted)]">
                    {pair.reason}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="nv-card p-6">
            <h3 className="text-base font-extrabold text-[var(--nv-ink)]">
              Smart Food Alternative Finder
            </h3>
            <div className="mt-3 space-y-2.5">
              {analysis.smartAlternatives.map((alt) => (
                <div
                  key={alt.name}
                  className="rounded-xl border border-[var(--nv-border)] bg-[var(--nv-bg)] p-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-1">
                    <span className="text-xs font-bold text-[var(--nv-ink)]">
                      {alt.name}
                    </span>
                    <span className="text-[11px] font-semibold text-[#4C9A52]">
                      {alt.bestForGoal}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[var(--nv-ink-muted)]">
                    {alt.reason}
                  </p>
                  <div className="mt-1.5 flex gap-3 font-mono text-[11px] text-[var(--nv-ink)]">
                    <span>{alt.calorieDeltaNote}</span>
                    <span>•</span>
                    <span>{alt.proteinDeltaNote}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="nv-dark-panel p-5">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#86efac]">
              <BookOpen className="h-4 w-4" />
              Food Knowledge Card
            </div>
            <h4 className="mt-2 text-base font-bold text-white">{analysis.knowledgeCard.title}</h4>
            <p className="mt-1.5 text-xs leading-relaxed text-white/90">
              {analysis.knowledgeCard.fact}
            </p>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/20 pt-2.5 text-[11px] text-white/80">
              <span>Key Focus: {analysis.knowledgeCard.compoundHighlight}</span>
              <span>{analysis.knowledgeCard.sourceNote}</span>
            </div>
          </div>
        </div>
        </div>
          </section>
        </>
      )}

      {/* 9. FOOD STORAGE & SAFETY GUIDANCE */}
      {showSafety && (
        <>
          <section id="demo-station-safety" className="nv-card scroll-mt-28 p-6">
        <SectionHeader
          step="06"
          title="Freshness, Storage & Food Safety"
          subtitle="How long leftovers keep safely, visual spoilage checks, and what photos cannot detect."
          rightSlot={
            <Link
              href="/safety"
              className="text-xs font-bold text-[#4C9A52] hover:underline dark:text-[#8BCB88]"
            >
              Interactive Safety Checker →
            </Link>
          }
        />

        <p className="mt-4 rounded-xl bg-[var(--nv-bg)] px-4 py-3 text-xs leading-relaxed text-[var(--nv-ink)]">
          <strong>Handling Guidance:</strong> {analysis.foodSafety.generalGuidance}{" "}
          <span className="text-[var(--nv-ink-muted)]">
            ({expiryInfo.labelType === "labelled_packaged" ? "Labelled Food" : "Unlabelled Food"} — Mfg:{" "}
            {expiryInfo.manufacturingDate ?? "N/A"}, Exp / Window: {expiryInfo.expiryDate ?? expiryInfo.shelfLifeWindow})
          </span>
        </p>

        <div className="mt-5 grid gap-4 md:grid-cols-3">
          <div className="rounded-2xl border border-[var(--nv-border)] bg-[var(--nv-bg)] p-4">
            <div className="flex items-center gap-2 text-xs font-bold uppercase text-[var(--nv-ink)]">
              <ThermometerSnowflake className="h-4 w-4 text-[#4C9A52]" />
              Storage & Shelf-Life
            </div>
            <ul className="mt-2.5 space-y-1.5 text-xs leading-relaxed text-[var(--nv-ink-muted)]">
              <li>
                <strong>Room Temp:</strong> {analysis.storageRecommendations.roomTemp}
              </li>
              <li>
                <strong>Refrigeration:</strong> {analysis.storageRecommendations.refrigeration}
              </li>
              <li>
                <strong>Freezing:</strong> {analysis.storageRecommendations.freezing}
              </li>
              <li>
                <strong>Typical Range:</strong>{" "}
                {analysis.storageRecommendations.typicalShelfLifeRange}
              </li>
            </ul>
          </div>

          <div className="rounded-2xl border border-[var(--nv-border)] bg-[var(--nv-bg)] p-4">
            <div className="text-xs font-bold uppercase text-[var(--nv-ink)]">
              Common Spoilage Signs
            </div>
            <ul className="mt-2.5 list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-[var(--nv-ink-muted)]">
              {analysis.foodSafety.spoilageSigns.map((sign) => (
                <li key={sign}>{sign}</li>
              ))}
            </ul>
            <p className="mt-3 text-xs text-[var(--nv-ink-muted)]">
              <strong>Packaging:</strong> {analysis.storageRecommendations.packagingNotes}
            </p>
          </div>

          <div className="rounded-2xl border border-[var(--nv-border)] bg-[var(--nv-warning-bg)]/45 p-4">
            <div className="text-xs font-bold uppercase text-[var(--nv-warning-ink)]">
              Cannot Be Detected From a Photo
            </div>
            <ul className="mt-2.5 list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-[var(--nv-ink)]">
              {analysis.foodSafety.cannotDetectFromPhoto.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        </div>

        {analysis.foodSafety.followUpQuestions.length > 0 && (
          <div className="mt-4 rounded-2xl border border-[var(--nv-border)] bg-[var(--nv-bg)] p-4">
            <div className="text-xs font-bold uppercase tracking-wider text-[var(--nv-ink-muted)]">
              Context Questions That Improve Accuracy &amp; Safety
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              {analysis.foodSafety.followUpQuestions.map((q) => (
                <span
                  key={q}
                  className="rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface)] px-3 py-1.5 text-xs text-[var(--nv-ink)]"
                >
                  {q}
                </span>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* 10. SCIENTIFIC EXPLANATION & CONFIDENCE WARNINGS */}
      <section id="demo-station-science" className="nv-card scroll-mt-28 space-y-4 p-6">
        <SectionHeader
          step="07"
          title="How These Estimates Were Calculated"
          subtitle="Transparency into what came from visual cues vs. nutrition tables vs. goal heuristics."
        />
        <TrustProvenancePanel analysis={analysis} />
        <p className="mt-2 text-sm leading-relaxed text-[var(--nv-ink-muted)]">
          {analysis.scientificExplanation.mechanismSummary}
        </p>
        <p className="mt-1.5 text-xs text-[var(--nv-ink-muted)]">
          <strong>Confidence Rationale ({analysis.scientificExplanation.overallConfidence}%):</strong>{" "}
          {analysis.scientificExplanation.confidenceRationale}
        </p>

        <div className="mt-5 grid gap-4 md:grid-cols-3">
          <div className="rounded-2xl border border-[var(--nv-border)] bg-[var(--nv-bg)] p-4">
            <div className="text-xs font-bold uppercase tracking-wider text-[var(--nv-ink)]">
              1. Visual Estimates (Photo)
            </div>
            <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-[var(--nv-ink-muted)]">
              {analysis.scientificExplanation.dataClassification.estimatedFromPhoto.map(
                (item) => (
                  <li key={item}>{item}</li>
                )
              )}
            </ul>
          </div>

          <div className="rounded-2xl border border-[var(--nv-border)] bg-[var(--nv-bg)] p-4">
            <div className="text-xs font-bold uppercase tracking-wider text-[var(--nv-ink)]">
              2. General Nutrition Evidence
            </div>
            <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-[var(--nv-ink-muted)]">
              {analysis.scientificExplanation.dataClassification.generalNutritionEvidence.map(
                (item) => (
                  <li key={item}>{item}</li>
                )
              )}
            </ul>
          </div>

          <div className="rounded-2xl border border-[var(--nv-border)] bg-[var(--nv-bg)] p-4">
            <div className="text-xs font-bold uppercase tracking-wider text-[var(--nv-ink)]">
              3. AI Personalized Suggestions
            </div>
            <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-[var(--nv-ink-muted)]">
              {analysis.scientificExplanation.dataClassification.aiPersonalizedSuggestions.map(
                (item) => (
                  <li key={item}>{item}</li>
                )
              )}
            </ul>
          </div>
        </div>

        <div className="mt-4 rounded-2xl border border-[var(--nv-border)] bg-[var(--nv-surface-muted)] p-4">
          <div className="text-xs font-bold uppercase tracking-wider text-[var(--nv-ink)]">
            Uncertainties & Limitations
          </div>
          <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-[var(--nv-ink-muted)]">
            {analysis.scientificExplanation.uncertaintiesAndLimitations.map((u) => (
              <li key={u}>{u}</li>
            ))}
          </ul>
        </div>
          </section>
        </>
      )}

      <ShareCardModal
        open={shareModalOpen}
        onClose={() => setShareModalOpen(false)}
        analysis={analysis}
        imageUrl={imageUrl}
        onShareFeedback={(msg) => setSaveMessage(msg)}
      />
    </div>
  );
}
