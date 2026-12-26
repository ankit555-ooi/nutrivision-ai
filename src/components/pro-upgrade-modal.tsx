"use client";

import { useState } from "react";
import { Check, Crown, Sparkles, X } from "lucide-react";
import { useLanguage } from "@/components/language-provider";

export function ProUpgradeModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { copy, language } = useLanguage();
  const [joined, setJoined] = useState(false);

  if (!open) return null;

  const p = copy.proModal;

  const handleJoinWaitlist = async () => {
    setJoined(true);
    try {
      await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: "Pro Early Access",
          role: "User",
          rating: 5,
          likedMost: "NutriVision Pro Waitlist",
          message: `Interested in NutriVision Pro (language: ${language})`,
        }),
      });
    } catch {
      // Ignore silent feedback failure
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pro-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/75 p-4 backdrop-blur-md"
    >
      <div className="nv-card relative w-full max-w-xl p-5 sm:p-6">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close upgrade modal"
          className="absolute top-4 right-4 rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] p-1.5 text-[var(--nv-ink-muted)] hover:text-[var(--nv-ink)]"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="pr-8">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D97706]/30 bg-[#F59E0B]/10 px-2.5 py-0.5 font-mono text-[10.5px] font-bold tracking-wider text-[#B45309] dark:text-[#F3CA7A]">
            <Crown className="h-3 w-3" />
            {p.badge}
          </span>
          <h2 id="pro-modal-title" className="mt-2 text-2xl font-bold text-[var(--nv-ink)]">
            {p.title}
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-[var(--nv-ink-muted)]">
            {p.subtitle}
          </p>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {/* Free Tier */}
          <div className="nv-card-nested flex flex-col justify-between p-4">
            <div>
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-sm font-bold text-[var(--nv-ink)]">{p.freeTitle}</span>
                <span className="font-mono text-sm font-bold text-[var(--nv-ink-muted)]">
                  {p.freePrice}
                </span>
              </div>
              <ul className="mt-3 space-y-2 text-xs text-[var(--nv-ink-muted)]">
                {p.freePoints.map((pt) => (
                  <li key={pt} className="flex items-start gap-2">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#10B981]" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Pro Tier */}
          <div className="flex flex-col justify-between rounded-2xl border border-[#10B981]/50 bg-[#10B981]/8 p-4 dark:bg-[#0F241C]">
            <div>
              <div className="flex items-baseline justify-between gap-2">
                <span className="inline-flex items-center gap-1 text-sm font-bold text-[#059669] dark:text-[#34D399]">
                  <Sparkles className="h-3.5 w-3.5" />
                  {p.proTitle}
                </span>
                <span className="font-mono text-sm font-bold text-[var(--nv-ink)]">
                  {p.proPrice}
                </span>
              </div>
              <ul className="mt-3 space-y-2 text-xs text-[var(--nv-ink)]">
                {p.proPoints.map((pt) => (
                  <li key={pt} className="flex items-start gap-2">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#10B981]" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {joined ? (
          <div className="mt-4 rounded-xl border border-[#10B981]/40 bg-[#10B981]/12 px-4 py-2.5 text-center text-xs font-semibold text-[#059669] dark:text-[#6EE7B7]">
            {p.waitlistDone}
          </div>
        ) : (
          <div className="mt-4 rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] px-3.5 py-2 text-[11px] text-[var(--nv-ink-muted)]">
            <strong className="text-[var(--nv-ink)]">Sustainable ₹149/mo promise:</strong> Safety checks &amp; corrections always remain free. Fair-use daily scan limits prevent runaway server costs while funding ongoing weekly plan &amp; sync value.
          </div>
        )}

        <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-[var(--nv-border)] pt-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] px-4 py-2 text-xs font-semibold text-[var(--nv-ink)] hover:border-[var(--nv-border-hover)]"
          >
            {p.closeBtn}
          </button>
          <button
            type="button"
            onClick={handleJoinWaitlist}
            disabled={joined}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#059669] px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#047857] disabled:opacity-70 dark:bg-[#10B981] dark:text-[#04140E] dark:hover:bg-[#34D399]"
          >
            <Crown className="h-3.5 w-3.5" />
            {joined ? p.waitlistDone : p.waitlistBtn}
          </button>
        </div>
      </div>
    </div>
  );
}
