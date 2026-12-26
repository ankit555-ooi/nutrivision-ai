"use client";

import { useEffect, useState } from "react";
import { Calculator, Check, Crown, Sparkles, X } from "lucide-react";
import { useLanguage } from "@/components/language-provider";

const PRO_SIX_PILLARS = [
  "Adaptive 7-day Indian meal plan (Indian Budget Mode)",
  "Budget-based grocery list with custom local pricing",
  "Meal swaps based on preferences & skipped meals",
  "Weekly nutrition report and real logged trends",
  "Higher AI scan allowance with fair-use caps",
  "Cloud backup and multi-device sync",
];

interface LiveCostTelemetry {
  successfulScansInstance: number;
  estCostPerScanInr: number;
  estDailySpendInr: number;
  limit: number;
}

export function ProUpgradeModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { copy, language } = useLanguage();
  const [joined, setJoined] = useState(false);
  const [showEconomics, setShowEconomics] = useState(false);
  const [mau, setMau] = useState(10000);
  const [conversionPct, setConversionPct] = useState(3);
  const [varCostPerSubInr, setVarCostPerSubInr] = useState(40);
  const [telemetry, setTelemetry] = useState<LiveCostTelemetry | null>(null);

  useEffect(() => {
    if (!open || !showEconomics) return;
    let cancelled = false;
    fetch("/api/status", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (!cancelled && d?.dailyBudget) {
          setTelemetry({
            successfulScansInstance: d.dailyBudget.successfulScansInstance ?? 0,
            estCostPerScanInr: d.dailyBudget.estCostPerScanInr ?? 0.08,
            estDailySpendInr: d.dailyBudget.estDailySpendInr ?? 0,
            limit: d.dailyBudget.limit ?? 2500,
          });
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [open, showEconomics]);

  if (!open) return null;

  const p = copy.proModal;
  const payingSubscribers = Math.round((mau * conversionPct) / 100);
  const grossMonthlyInr = payingSubscribers * 149;
  const afterSubscriberVarCostInr =
    grossMonthlyInr - payingSubscribers * varCostPerSubInr;

  const handleJoinWaitlist = async () => {
    setJoined(true);
    try {
      await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: "Pro ₹149/mo Access",
          role: "User",
          rating: 5,
          likedMost: "Smart Indian Budget Meal Planner & Pro System",
          message: `Interested in NutriVision Pro ₹149/mo (language: ${language})`,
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
      <div className="nv-card relative my-auto max-h-[90vh] w-full max-w-xl overflow-y-auto p-5 sm:p-6">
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
            NUTRIVISION PRO • ₹149 / MONTH
          </span>
          <h2 id="pro-modal-title" className="mt-2 text-2xl font-bold text-[var(--nv-ink)]">
            {p.title}
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-[var(--nv-ink-muted)]">
            Built as a recurring weekly Indian nutrition system—safety checks, edits, and My Kitchen always remain free. Launch focus: Free vs ₹149/month Pro before testing annual/founding pricing.
          </p>
        </div>

        {/* Two Launch Plans Only: Free (₹0) & Pro Monthly (₹149/mo) */}
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="nv-card-nested flex flex-col justify-between p-4">
            <div>
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-sm font-bold text-[var(--nv-ink)]">{p.freeTitle}</span>
                <span className="font-mono text-sm font-bold text-[var(--nv-ink-muted)]">
                  ₹0 / mo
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

          <div className="flex flex-col justify-between rounded-2xl border border-[#10B981]/50 bg-[#10B981]/8 p-4 dark:bg-[#0F241C]">
            <div>
              <div className="flex items-baseline justify-between gap-2">
                <span className="inline-flex items-center gap-1 text-sm font-bold text-[#059669] dark:text-[#34D399]">
                  <Sparkles className="h-3.5 w-3.5" />
                  NutriVision Pro
                </span>
                <span className="font-mono text-sm font-bold text-[var(--nv-ink)]">
                  ₹149 / mo
                </span>
              </div>
              <ul className="mt-3 space-y-2 text-xs text-[var(--nv-ink)]">
                {PRO_SIX_PILLARS.map((pt) => (
                  <li key={pt} className="flex items-start gap-2">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#10B981]" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* Toggleable Unit Economics & Live Cost Tracker */}
        <div className="mt-3 rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] p-3 text-xs">
          <button
            type="button"
            onClick={() => setShowEconomics((v) => !v)}
            className="flex w-full items-center justify-between font-bold text-[var(--nv-ink)]"
          >
            <span className="inline-flex items-center gap-1.5">
              <Calculator className="h-3.5 w-3.5 text-[var(--nv-gold)]" />
              Unit Economics &amp; AI Cost Tracker (Illustrative)
            </span>
            <span className="text-[11px] font-semibold text-[#059669] dark:text-[#34D399]">
              {showEconomics ? "Hide" : "Open Calculator"}
            </span>
          </button>

          {showEconomics && (
            <div className="mt-3 space-y-3 border-t border-[var(--nv-border)] pt-3">
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="mb-0.5 block text-[10px] text-[var(--nv-ink-muted)]">
                    Monthly Active Users
                  </label>
                  <input
                    type="number"
                    min={100}
                    step={500}
                    value={mau}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      if (Number.isFinite(v) && v >= 0) setMau(v);
                    }}
                    className="h-7 w-full rounded-lg border border-[var(--nv-border)] bg-[var(--nv-surface)] px-2 font-mono text-xs font-bold text-[var(--nv-ink)]"
                  />
                </div>
                <div>
                  <label className="mb-0.5 block text-[10px] text-[var(--nv-ink-muted)]">
                    Paid Conversion (%)
                  </label>
                  <input
                    type="number"
                    min={0.5}
                    max={50}
                    step={0.5}
                    value={conversionPct}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      if (Number.isFinite(v) && v >= 0) setConversionPct(v);
                    }}
                    className="h-7 w-full rounded-lg border border-[var(--nv-border)] bg-[var(--nv-surface)] px-2 font-mono text-xs font-bold text-[var(--nv-ink)]"
                  />
                </div>
                <div>
                  <label className="mb-0.5 block text-[10px] text-[var(--nv-ink-muted)]">
                    Var. Cost / Sub (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={5}
                    value={varCostPerSubInr}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      if (Number.isFinite(v) && v >= 0) setVarCostPerSubInr(v);
                    }}
                    className="h-7 w-full rounded-lg border border-[var(--nv-border)] bg-[var(--nv-surface)] px-2 font-mono text-xs font-bold text-[var(--nv-ink)]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 rounded-lg bg-[var(--nv-surface)] p-2.5 text-center font-mono">
                <div>
                  <div className="text-[10px] text-[var(--nv-ink-muted)]">Subscribers</div>
                  <div className="text-sm font-bold text-[var(--nv-ink)]">
                    {payingSubscribers.toLocaleString("en-IN")}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-[var(--nv-ink-muted)]">Gross Revenue</div>
                  <div className="text-sm font-bold text-[var(--nv-gold)]">
                    ₹{grossMonthlyInr.toLocaleString("en-IN")}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-[var(--nv-ink-muted)]">After Sub Var Cost</div>
                  <div className="text-sm font-bold text-[#059669] dark:text-[#34D399]">
                    ₹{afterSubscriberVarCostInr.toLocaleString("en-IN")}
                  </div>
                </div>
              </div>

              <p className="text-[10px] leading-snug text-[var(--nv-ink-muted)]">
                Illustrative gross scenario (not a forecast or net profit): excludes free-user AI costs, hosting, marketing, taxes, payment gateway fees, and refunds. Annual (₹999) &amp; Founding (₹99/mo) tests follow only after ₹149 retention validation.
              </p>

              {telemetry && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#059669]/25 bg-[#059669]/10 px-2.5 py-1.5 font-mono text-[10px]">
                  <span className="text-[var(--nv-ink)]">
                    Live Instance Successful Scans: <strong>{telemetry.successfulScansInstance}</strong> / {telemetry.limit} cap
                  </span>
                  <span className="text-[#059669] dark:text-[#34D399]">
                    Est. AI API Spend Today: ₹{telemetry.estDailySpendInr.toFixed(2)} (~₹{telemetry.estCostPerScanInr}/scan)
                  </span>
                </div>
              )}
            </div>
          )}
        </div>

        {joined && (
          <div className="mt-3 rounded-xl border border-[#10B981]/40 bg-[#10B981]/12 px-4 py-2.5 text-center text-xs font-semibold text-[#059669] dark:text-[#6EE7B7]">
            {p.waitlistDone}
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
