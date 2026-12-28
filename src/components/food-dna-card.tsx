"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Check,
  Dna,
  GitCompareArrows,
  Languages,
  Link2,
  Lock,
  Share2,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import type { FoodAnalysisResult } from "@/types/nutrition";
import {
  buildFoodDnaReport,
  encodeFoodDnaShareToken,
} from "@/lib/food-dna";
import { EditableThaliPanel } from "@/components/editable-thali-panel";
import { ShareCardModal } from "@/components/share-card-modal";
import { TrustProvenancePanel } from "@/components/trust-provenance-panel";

export function FoodDnaCard({
  analysis,
  imageUrl,
  isIllustrativeExample = false,
  onAnalysisChange,
  onOpenBodyJourney,
  compact = false,
}: {
  analysis: FoodAnalysisResult;
  imageUrl?: string | null;
  isIllustrativeExample?: boolean;
  onAnalysisChange?: (updated: FoodAnalysisResult) => void;
  onOpenBodyJourney?: () => void;
  compact?: boolean;
}) {
  const router = useRouter();
  const [dnaLang, setDnaLang] = useState<"en" | "hi">("en");
  const [editOpen, setEditOpen] = useState(false);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const report = buildFoodDnaReport(analysis, { isIllustrativeExample });
  const isHi = dnaLang === "hi";

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  };

  const handleCopyPublicShareLink = async () => {
    try {
      const token = encodeFoodDnaShareToken(analysis);
      const origin =
        typeof window !== "undefined"
          ? window.location.origin
          : "https://nutrilens-ai-sepia.vercel.app";
      const shareUrl = `${origin}/dna?d=${encodeURIComponent(token)}`;
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 3000);
      showToast(
        isHi
          ? "पब्लिक व प्राइवेसी-सेफ Food DNA लिंक कॉपी किया गया ✓"
          : "Copied public privacy-safe Food DNA link ✓"
      );
    } catch {
      showToast("Unable to copy share link.");
    }
  };

  return (
    <section
      aria-label="NutriVision Food DNA Meal Intelligence Report"
      className={`nv-card space-y-5 border-[#059669]/35 dark:border-[#10B981]/30 ${
        compact ? "p-4 sm:p-5" : "p-5 sm:p-7"
      }`}
    >
      {/* Header Row: Brand + English/Hindi Switcher */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#059669]/35 bg-[#059669]/12 px-2.5 py-0.5 font-mono text-[10.5px] font-bold uppercase tracking-wider text-[#059669] dark:text-[#34D399]">
              <Dna className="h-3.5 w-3.5" />
              NutriVision Food DNA
            </span>
            <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--nv-ink-muted)]">
              Meal Intelligence Report
            </span>
            {report.isIllustrativeExample && (
              <span className="rounded-full border border-[#D97706]/35 bg-[#F59E0B]/12 px-2 py-0.5 text-[10px] font-bold text-[#B45309] dark:text-[#F3CA7A]">
                Illustrative Example
              </span>
            )}
          </div>
          <h2 className="nv-serif text-3xl font-normal tracking-tight text-[var(--nv-ink)] sm:text-4xl">
            {report.dishName}
          </h2>
          <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--nv-ink-muted)]">
            <span>{isHi ? report.servingLabelHi : report.servingLabelEn}</span>
            <span>•</span>
            <span className="font-mono font-semibold text-[#059669] dark:text-[#34D399]">
              {report.confidencePct}% {isHi ? "विश्वसनीयता" : "confidence"}
            </span>
            <span>•</span>
            <span className="font-mono">
              {report.calMin}–{report.calMax} kcal {isHi ? "रेंज" : "range"}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setDnaLang((l) => (l === "en" ? "hi" : "en"))}
          aria-label="Toggle Hindi or English explanation"
          className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] px-3 py-2 text-xs font-bold text-[var(--nv-ink)] hover:border-[#059669]"
        >
          <Languages className="h-3.5 w-3.5 text-[#059669] dark:text-[#34D399]" />
          <span>{isHi ? "हिंदी (Switch to EN)" : "EN / हिंदी"}</span>
        </button>
      </div>

      {toast && (
        <div className="rounded-xl border border-[#059669]/35 bg-[#059669]/12 px-3.5 py-2 text-xs font-semibold text-[#059669] dark:text-[#34D399]">
          {toast}
        </div>
      )}

      {/* Hero Metrics Strip: Calories | Protein | Fiber */}
      <div className="grid grid-cols-3 gap-2.5 sm:gap-3.5">
        <div className="nv-card-nested p-3.5 text-center sm:p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--nv-ink-muted)]">
            {isHi ? "कैलोरी" : "Calories"}
          </div>
          <div className="mt-1 font-mono text-2xl font-extrabold text-[var(--nv-ink)] tabular-nums sm:text-3xl">
            {report.calories}
          </div>
          <div className="text-[11px] font-medium text-[var(--nv-ink-muted)]">kcal</div>
        </div>

        <div className="nv-card-nested p-3.5 text-center sm:p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--nv-ink-muted)]">
            {isHi ? "प्रोटीन" : "Protein"}
          </div>
          <div className="mt-1 font-mono text-2xl font-extrabold text-[#059669] tabular-nums dark:text-[#34D399] sm:text-3xl">
            {report.proteinG} g
          </div>
          <div className="text-[11px] font-medium text-[var(--nv-ink-muted)]">
            {isHi ? "मांसपेशियां" : "Muscle fuel"}
          </div>
        </div>

        <div className="nv-card-nested p-3.5 text-center sm:p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--nv-ink-muted)]">
            {isHi ? "फाइबर" : "Fiber"}
          </div>
          <div className="mt-1 font-mono text-2xl font-extrabold text-[#B6842D] tabular-nums dark:text-[#E5B869] sm:text-3xl">
            {report.fiberG} g
          </div>
          <div className="text-[11px] font-medium text-[var(--nv-ink-muted)]">
            {isHi ? "पाचन" : "Digestive aid"}
          </div>
        </div>
      </div>

      {/* Nutrient Fingerprint Bars & Body Connection */}
      <div className="grid gap-4 lg:grid-cols-2">
        {/* Nutrient Fingerprint */}
        <div className="nv-card-nested space-y-3 p-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--nv-ink)]">
              {isHi ? "पोषक तत्व फिंगरप्रिंट (Nutrient Fingerprint)" : "Nutrient fingerprint"}
            </h3>
            <span className="font-mono text-[10px] text-[var(--nv-ink-muted)]">
              % meal benchmark
            </span>
          </div>

          <div className="space-y-2.5">
            {report.fingerprint.map((bar) => (
              <div key={bar.id} className="space-y-1">
                <div className="flex items-center justify-between text-xs font-semibold tabular-nums">
                  <span className="text-[var(--nv-ink)]">
                    {isHi ? bar.labelHi : bar.labelEn}{" "}
                    <span className="font-mono text-[11px] font-normal text-[var(--nv-ink-muted)]">
                      ({bar.grams} g)
                    </span>
                  </span>
                  <span className="font-mono font-bold text-[var(--nv-ink)]">
                    {bar.pct}%
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--nv-track)]">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{ width: `${bar.pct}%`, backgroundColor: bar.accentHex }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Body Connection + One Useful Improvement */}
        <div className="flex flex-col justify-between gap-3">
          <div className="nv-card-nested space-y-3 p-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--nv-ink)]">
                {isHi ? "शरीर से संबंध (Body Connection)" : "Body connection"}
              </h3>
              <button
                type="button"
                onClick={() => {
                  if (onOpenBodyJourney) onOpenBodyJourney();
                  else router.push("/overview?tab=anatomy");
                }}
                className="inline-flex items-center gap-1 text-[11px] font-bold text-[#059669] hover:underline dark:text-[#34D399]"
              >
                <Sparkles className="h-3 w-3" />
                {isHi ? "3D शरीर में देखें →" : "Interactive 3D Body →"}
              </button>
            </div>

            <div className="space-y-2.5 text-xs">
              {report.bodyConnections.map((bc) => (
                <div
                  key={bc.organId}
                  className="rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface)] px-3 py-2"
                >
                  <div className="font-bold text-[var(--nv-ink)]">
                    {isHi ? bc.titleHi : bc.titleEn}
                  </div>
                  <p className="mt-0.5 text-[11.5px] leading-snug text-[var(--nv-ink-muted)]">
                    {isHi ? bc.descHi : bc.descEn}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-[#059669]/30 bg-[#059669]/10 p-3.5 text-xs">
            <div className="font-bold uppercase tracking-wider text-[10.5px] text-[#059669] dark:text-[#34D399]">
              {isHi ? "एक उपयोगी सुधार" : "One useful improvement"}
            </div>
            <p className="mt-1 font-semibold leading-snug text-[var(--nv-ink)]">
              {isHi ? report.improvementHi : report.improvementEn}
            </p>
          </div>
        </div>
      </div>

      {/* Inline Editable Portion Control */}
      {editOpen && onAnalysisChange && (
        <EditableThaliPanel
          analysis={analysis}
          language={dnaLang}
          onRecalculated={onAnalysisChange}
        />
      )}

      {/* Action Strip: Share Image, Public Link, Edit Portions, Compare, 3D */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--nv-border)] pt-3 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShareModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#059669] px-3.5 py-2 font-bold text-white hover:bg-[#047857] dark:bg-[#10B981] dark:text-[#04140E]"
          >
            <Share2 className="h-3.5 w-3.5" />
            {isHi ? "शेयर इमेज बनाएं" : "Share Image"}
          </button>

          <button
            type="button"
            onClick={() => void handleCopyPublicShareLink()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] px-3 py-2 font-semibold text-[var(--nv-ink)] hover:border-[#059669]"
          >
            {copiedLink ? (
              <Check className="h-3.5 w-3.5 text-[#059669]" />
            ) : (
              <Link2 className="h-3.5 w-3.5 text-[var(--nv-gold)]" />
            )}
            {copiedLink
              ? "Copied Public Link ✓"
              : isHi
                ? "पब्लिक लिंक कॉपी"
                : "Copy Privacy-Safe Link"}
          </button>

          {onAnalysisChange && (
            <button
              type="button"
              onClick={() => setEditOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] px-3 py-2 font-semibold text-[var(--nv-ink)] hover:border-[#059669]"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-[#059669] dark:text-[#34D399]" />
              {editOpen
                ? "Close Portion Editor"
                : isHi
                  ? "मात्रा बदलें"
                  : "Edit Portions"}
            </button>
          )}

          <Link
            href={`/compare?a=${encodeURIComponent(report.dishName)}`}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] px-3 py-2 font-semibold text-[var(--nv-ink)] hover:border-[var(--nv-gold)]"
          >
            <GitCompareArrows className="h-3.5 w-3.5 text-[var(--nv-gold)]" />
            {isHi ? "तुलना करें" : "Compare Meal"}
          </Link>
        </div>

        <span className="inline-flex items-center gap-1 text-[10.5px] text-[var(--nv-ink-muted)]">
          <Lock className="h-3 w-3 text-[#059669] dark:text-[#34D399]" />
          {isHi
            ? "पब्लिक लिंक में वजन या एलर्जी शामिल नहीं होती"
            : "Public links omit weight, allergies & personal data"}
        </span>
      </div>

      <ShareCardModal
        open={shareModalOpen}
        onClose={() => setShareModalOpen(false)}
        analysis={analysis}
        imageUrl={imageUrl}
        onShareFeedback={(msg) => showToast(msg)}
      />

      <TrustProvenancePanel
        analysis={analysis}
        isDemoSample={isIllustrativeExample}
        compact
      />
    </section>
  );
}
