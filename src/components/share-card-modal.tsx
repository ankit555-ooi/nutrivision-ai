"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  Copy,
  Download,
  Film,
  Lock,
  Share2,
  Sparkles,
  X,
} from "lucide-react";
import type { FoodAnalysisResult } from "@/types/nutrition";
import {
  DEFAULT_SHARE_OPTIONS,
  generateShareReportCardBlob,
  generateShareReportCardDataUrl,
  LAUNCH_REELS_IDEAS,
  shareOrDownloadMealCard,
  type ShareCardFormat,
} from "@/lib/share-card";

export function ShareCardModal({
  open,
  onClose,
  analysis,
  imageUrl,
  onShareFeedback,
}: {
  open: boolean;
  onClose: () => void;
  analysis: FoodAnalysisResult;
  imageUrl?: string | null;
  onShareFeedback?: (msg: string) => void;
}) {
  const router = useRouter();
  const [modalTab, setModalTab] = useState<"card" | "reels">("card");
  const [format, setFormat] = useState<ShareCardFormat>("story");
  const [includePhoto, setIncludePhoto] = useState(Boolean(imageUrl));
  const [includeCalories, setIncludeCalories] = useState(
    DEFAULT_SHARE_OPTIONS.includeCalories
  );
  const [includeMacros, setIncludeMacros] = useState(
    DEFAULT_SHARE_OPTIONS.includeMacros
  );
  const [includeCarbsFats, setIncludeCarbsFats] = useState(
    DEFAULT_SHARE_OPTIONS.includeCarbsFats
  );
  const [includeItemsBreakdown, setIncludeItemsBreakdown] = useState(
    DEFAULT_SHARE_OPTIONS.includeItemsBreakdown
  );
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [copiedCaption, setCopiedCaption] = useState(false);
  const [busyAction, setBusyAction] = useState(false);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    void generateShareReportCardDataUrl(analysis, {
      format,
      imageUrl: imageUrl ?? null,
      includePhoto: includePhoto && Boolean(imageUrl),
      includeCalories,
      includeMacros,
      includeCarbsFats,
      includeItemsBreakdown,
    }).then((url) => {
      if (!cancelled) setPreviewUrl(url);
    });
    return () => {
      cancelled = true;
    };
  }, [
    open,
    analysis,
    imageUrl,
    format,
    includePhoto,
    includeCalories,
    includeMacros,
    includeCarbsFats,
    includeItemsBreakdown,
  ]);

  if (!open) return null;

  const shareOpts = {
    format,
    imageUrl: imageUrl ?? null,
    includePhoto: includePhoto && Boolean(imageUrl),
    includeCalories,
    includeMacros,
    includeCarbsFats,
    includeItemsBreakdown,
  };

  const handleShareNow = async () => {
    setBusyAction(true);
    try {
      const res = await shareOrDownloadMealCard(analysis, shareOpts);
      if (res === "shared") {
        onShareFeedback?.("Shared NutriVision Story Card ✓");
      } else if (res === "downloaded") {
        onShareFeedback?.("Saved Share Card PNG for WhatsApp Status / IG Stories ✓");
      } else {
        onShareFeedback?.("Could not export Share Card image.");
      }
    } finally {
      setBusyAction(false);
    }
  };

  const handleDownloadOnly = async () => {
    setBusyAction(true);
    try {
      const blob = await generateShareReportCardBlob(analysis, shareOpts);
      if (!blob) return;
      const slug = analysis.primaryFood
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .slice(0, 32);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `nutrivision-${slug || "meal"}-${format}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      onShareFeedback?.(`Downloaded ${format === "story" ? "9:16 Story" : "1:1 Square"} PNG ✓`);
    } finally {
      setBusyAction(false);
    }
  };

  const captionText = `Scanned "${analysis.primaryFood}" on NutriVision${
    includeCalories ? `: ~${Math.round(analysis.macros.calories.value)} est. kcal` : ""
  }${
    includeMacros
      ? ` • ${analysis.macros.proteinGrams.value}g Protein • ${analysis.macros.fiberGrams.value}g Fiber`
      : ""
  } (estimated nutrition). Check your meal: https://nutrilens-ai-sepia.vercel.app`;

  const handleCopyCaption = async () => {
    try {
      await navigator.clipboard.writeText(captionText);
      setCopiedCaption(true);
      setTimeout(() => setCopiedCaption(false), 2500);
      onShareFeedback?.("Copied share caption to clipboard ✓");
    } catch {
      onShareFeedback?.("Could not copy caption.");
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-card-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/75 p-4 backdrop-blur-md"
    >
      <div className="nv-card relative my-auto max-h-[92vh] w-full max-w-2xl overflow-y-auto p-5 sm:p-6">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close share card builder"
          className="absolute top-4 right-4 rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] p-1.5 text-[var(--nv-ink-muted)] hover:text-[var(--nv-ink)]"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Header & Sub-Tab Switcher */}
        <div className="space-y-3 pr-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#059669]/35 bg-[#059669]/12 px-2.5 py-0.5 font-mono text-[10.5px] font-bold uppercase tracking-wider text-[#059669] dark:text-[#34D399]">
                <Share2 className="h-3 w-3" />
                NutriVision Share Cards
              </span>
              <h2
                id="share-card-modal-title"
                className="nv-serif mt-1 text-2xl font-normal text-[var(--nv-ink)]"
              >
                Share Meal Report (Privacy-Safe)
              </h2>
            </div>

            <div className="inline-flex rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setModalTab("card")}
                className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 font-semibold ${
                  modalTab === "card"
                    ? "bg-[#059669] text-white dark:bg-[#10B981] dark:text-[#04140E]"
                    : "text-[var(--nv-ink-muted)]"
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" />
                Card Builder
              </button>
              <button
                type="button"
                onClick={() => setModalTab("reels")}
                className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 font-semibold ${
                  modalTab === "reels"
                    ? "bg-[#B6842D] text-white dark:bg-[#E5B869] dark:text-[#0B0B0D]"
                    : "text-[var(--nv-ink-muted)]"
                }`}
              >
                <Film className="h-3.5 w-3.5" />
                Reels &amp; Shorts Ideas (5)
              </button>
            </div>
          </div>
        </div>

        {modalTab === "card" ? (
          <div className="mt-4 grid gap-5 md:grid-cols-2">
            {/* Left: Live Branded Preview */}
            <div className="flex flex-col items-center justify-center rounded-2xl border border-[var(--nv-border)] bg-[#090B0D] p-3">
              {previewUrl ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={previewUrl}
                  alt={`Preview of NutriVision ${format} share card`}
                  className={`rounded-xl border border-[#262E35] object-contain shadow-lg ${
                    format === "story" ? "max-h-[380px]" : "max-h-[320px]"
                  }`}
                />
              ) : (
                <div className="flex h-[320px] items-center justify-center text-xs text-[#8B9A94]">
                  Rendering preview…
                </div>
              )}
            </div>

            {/* Right: Format + Privacy-Safe Field Controls */}
            <div className="flex flex-col justify-between space-y-4 text-xs">
              <div className="space-y-3">
                {/* Card Format */}
                <div className="space-y-1.5">
                  <span className="font-bold text-[var(--nv-ink)]">
                    Destination Format
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setFormat("story")}
                      className={`rounded-xl border px-3 py-2 text-left font-semibold transition-colors ${
                        format === "story"
                          ? "border-[#059669] bg-[#059669]/12 text-[#059669] dark:text-[#34D399]"
                          : "border-[var(--nv-border)] bg-[var(--nv-surface-nested)] text-[var(--nv-ink-muted)]"
                      }`}
                    >
                      <div>WhatsApp / IG Story</div>
                      <div className="font-mono text-[10px] opacity-80">9:16 Vertical</div>
                    </button>
                    <button
                      type="button"
                      onClick={() => setFormat("square")}
                      className={`rounded-xl border px-3 py-2 text-left font-semibold transition-colors ${
                        format === "square"
                          ? "border-[#059669] bg-[#059669]/12 text-[#059669] dark:text-[#34D399]"
                          : "border-[var(--nv-border)] bg-[var(--nv-surface-nested)] text-[var(--nv-ink-muted)]"
                      }`}
                    >
                      <div>Gym Group / Post</div>
                      <div className="font-mono text-[10px] opacity-80">1:1 Square</div>
                    </button>
                  </div>
                </div>

                {/* Granular Toggles: Choose What to Share */}
                <div className="space-y-1.5">
                  <span className="font-bold text-[var(--nv-ink)]">
                    Choose What to Include on Card
                  </span>
                  <div className="space-y-1.5">
                    {[
                      {
                        label: "Include Meal Photo",
                        checked: includePhoto && Boolean(imageUrl),
                        disabled: !imageUrl,
                        onToggle: () => setIncludePhoto((v) => !v),
                      },
                      {
                        label: "Estimated Calories (Est. kcal)",
                        checked: includeCalories,
                        disabled: false,
                        onToggle: () => setIncludeCalories((v) => !v),
                      },
                      {
                        label: "Protein & Fiber",
                        checked: includeMacros,
                        disabled: false,
                        onToggle: () => setIncludeMacros((v) => !v),
                      },
                      {
                        label: "Carbs & Fats",
                        checked: includeCarbsFats,
                        disabled: false,
                        onToggle: () => setIncludeCarbsFats((v) => !v),
                      },
                      {
                        label: "Dish Items List",
                        checked: includeItemsBreakdown,
                        disabled: false,
                        onToggle: () => setIncludeItemsBreakdown((v) => !v),
                      },
                    ].map((row) => (
                      <label
                        key={row.label}
                        className={`flex items-center justify-between rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] px-3 py-2 ${
                          row.disabled ? "opacity-50" : "cursor-pointer hover:border-[#059669]"
                        }`}
                      >
                        <span className="font-medium text-[var(--nv-ink)]">
                          {row.label}
                        </span>
                        <input
                          type="checkbox"
                          checked={row.checked}
                          disabled={row.disabled}
                          onChange={row.onToggle}
                          className="h-4 w-4 accent-[#059669]"
                        />
                      </label>
                    ))}
                  </div>
                </div>

                {/* Strict Privacy Guarantee */}
                <div className="flex items-start gap-2 rounded-xl border border-[#059669]/25 bg-[#059669]/8 px-3 py-2 text-[11px] text-[var(--nv-ink-muted)]">
                  <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#059669] dark:text-[#34D399]" />
                  <span>
                    <strong className="text-[var(--nv-ink)]">Privacy protected:</strong>{" "}
                    Body weight, food allergies, medical conditions, and personal profile info are never included on share cards.
                  </span>
                </div>
              </div>

              {/* Actions */}
              <div className="space-y-2 border-t border-[var(--nv-border)] pt-3">
                <button
                  type="button"
                  disabled={busyAction}
                  onClick={() => void handleShareNow()}
                  className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#059669] px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#047857] disabled:opacity-60 dark:bg-[#10B981] dark:text-[#04140E]"
                >
                  <Share2 className="h-3.5 w-3.5" />
                  Share to WhatsApp Status / Stories
                </button>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={busyAction}
                    onClick={() => void handleDownloadOnly()}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] px-3 py-2 text-xs font-semibold text-[var(--nv-ink)] hover:border-[var(--nv-gold)]"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Download PNG
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleCopyCaption()}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] px-3 py-2 text-xs font-semibold text-[var(--nv-ink)] hover:border-[#059669]"
                  >
                    {copiedCaption ? (
                      <Check className="h-3.5 w-3.5 text-[#059669]" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    {copiedCaption ? "Copied ✓" : "Copy Caption"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-4 space-y-3 text-xs">
            <div className="rounded-xl border border-[#D97706]/30 bg-[#F59E0B]/10 px-3.5 py-2.5 text-[11.5px] text-[var(--nv-ink)]">
              <strong className="text-[#B45309] dark:text-[#F3CA7A]">
                Credible Creator Tip:
              </strong>{" "}
              Show real portion corrections, label checks, and honest estimate ranges rather than claiming 100% AI accuracy. Tap any hook below to jump straight into that demo flow!
            </div>

            <div className="space-y-2.5">
              {LAUNCH_REELS_IDEAS.map((idea, idx) => (
                <div
                  key={idea.id}
                  className="nv-card-nested flex flex-wrap items-center justify-between gap-3 p-3.5"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="font-mono text-[10px] font-bold uppercase text-[#059669] dark:text-[#34D399]">
                      Short Video #{idx + 1}
                    </div>
                    <h3 className="text-sm font-bold text-[var(--nv-ink)]">
                      &ldquo;{idea.hook}&rdquo;
                    </h3>
                    <p className="text-[11.5px] leading-snug text-[var(--nv-ink-muted)]">
                      {idea.angle}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      router.push(idea.ctaPath);
                    }}
                    className="shrink-0 rounded-xl bg-[#059669]/12 px-3 py-2 text-[11.5px] font-bold text-[#059669] hover:bg-[#059669]/20 dark:text-[#34D399]"
                  >
                    {idea.ctaLabel} &rarr;
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
