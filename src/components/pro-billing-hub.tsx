"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Calculator,
  Check,
  CheckCircle2,
  CreditCard,
  Crown,
  Loader2,
  ShieldCheck,
  Sparkles,
  Wallet,
  Wrench,
} from "lucide-react";
import {
  fetchProServerStatus,
  isProPreviewEnabled,
  PRO_FEATURE_COMPARISON_ROWS,
  PRO_PRICE_INR,
  REVENUE_SCENARIO_MILESTONES,
  setProPreviewEnabled,
  type ProServerStatus,
} from "@/lib/pro-subscription";
import {
  EXAMPLE_LAUNCH_FUNNEL,
  getLocalFunnelMetrics,
  recordFunnelEvent,
  type LocalFunnelMetrics,
} from "@/lib/funnel-telemetry";

interface RazorpaySuccessResponse {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}

interface RazorpayCheckoutOptions {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  order_id: string;
  handler: (response: RazorpaySuccessResponse) => void | Promise<void>;
  theme?: { color?: string };
  modal?: { ondismiss?: () => void };
}

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayCheckoutOptions) => { open: () => void };
  }
}

export function loadRazorpayCheckoutScript(): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);

  return new Promise((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]'
    );
    if (existing) {
      existing.addEventListener("load", () => resolve(Boolean(window.Razorpay)), {
        once: true,
      });
      existing.addEventListener("error", () => resolve(false), { once: true });
      return;
    }

    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve(Boolean(window.Razorpay));
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export function ProBillingHub({
  compactModalMode = false,
  onProActivated,
}: {
  compactModalMode?: boolean;
  onProActivated?: () => void;
}) {
  const [status, setStatus] = useState<ProServerStatus | null>(null);
  const [loadingStatus, setLoadingStatus] = useState(true);
  const [previewOn, setPreviewOn] = useState(false);
  const [checkoutBusy, setCheckoutBusy] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [setupNeeded, setSetupNeeded] = useState(false);
  const [paymentReceipt, setPaymentReceipt] = useState<{
    paymentId: string;
    orderId: string;
    validUntil?: string;
  } | null>(null);

  // Interactive subscriber milestone calculator (defaults to 100 subscribers = ₹14,900/mo gross)
  const [subscriberCount, setSubscriberCount] = useState<number>(100);
  const [localFunnel, setLocalFunnel] = useState<LocalFunnelMetrics | null>(null);
  const [serverFunnel, setServerFunnel] = useState<{
    completionRatePct: number | null;
    failureRatePct: number | null;
    avgTimeToFirstResultMs: number | null;
    scansCompleted: number;
    mealsLogged: number;
    proActivations: number;
    proCancellations: number;
    aiCostEstimateInrToday: number;
  } | null>(null);

  const refreshStatus = useCallback(async () => {
    setLoadingStatus(true);
    const data = await fetchProServerStatus();
    setStatus(data);
    setPreviewOn(isProPreviewEnabled());
    if (data?.isProVerified && data.paymentId && data.orderId) {
      setPaymentReceipt({
        paymentId: data.paymentId,
        orderId: data.orderId,
        validUntil: data.validUntil ?? undefined,
      });
    }
    setLoadingStatus(false);
  }, []);

  useEffect(() => {
    queueMicrotask(() => {
      void refreshStatus();
      setLocalFunnel(getLocalFunnelMetrics());
    });
    fetch("/api/telemetry/funnel", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) setServerFunnel(d);
      })
      .catch(() => {});
  }, [refreshStatus]);

  const handlePayWithRazorpay = async () => {
    setCheckoutBusy(true);
    setCheckoutError(null);
    setSetupNeeded(false);
    recordFunnelEvent("pro_checkout_started");

    try {
      const orderRes = await fetch("/api/razorpay/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planMode: "monthly_149" }),
      });

      const orderJson = (await orderRes.json().catch(() => ({}))) as {
        orderId?: string;
        amount?: number;
        currency?: string;
        keyId?: string;
        setupRequired?: boolean;
        error?: string;
      };

      if (!orderRes.ok || !orderJson.orderId || !orderJson.keyId) {
        if (orderJson.setupRequired || orderRes.status === 503) {
          setSetupNeeded(true);
        }
        setCheckoutError(
          orderJson.error || "Could not create Razorpay payment order."
        );
        setCheckoutBusy(false);
        return;
      }

      const loaded = await loadRazorpayCheckoutScript();
      if (!loaded || !window.Razorpay) {
        setCheckoutError(
          "Razorpay Checkout script failed to load. Check network/ad-blocker and retry."
        );
        setCheckoutBusy(false);
        return;
      }

      const rzp = new window.Razorpay({
        key: orderJson.keyId,
        amount: orderJson.amount ?? PRO_PRICE_INR * 100,
        currency: orderJson.currency ?? "INR",
        name: "NutriVision AI",
        description: "NutriVision Pro (30 Days • Adaptive Weekly Meal System)",
        order_id: orderJson.orderId,
        theme: { color: "#E5B869" },
        modal: {
          ondismiss: () => {
            setCheckoutBusy(false);
          },
        },
        handler: async (resp) => {
          try {
            const verifyRes = await fetch("/api/razorpay/verify", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(resp),
            });
            const verifyJson = (await verifyRes.json().catch(() => ({}))) as {
              verified?: boolean;
              paymentId?: string;
              orderId?: string;
              validUntil?: string;
              error?: string;
            };
            if (!verifyRes.ok || !verifyJson.verified) {
              setCheckoutError(
                verifyJson.error ||
                  "Payment signature verification failed. Please contact support."
              );
            } else {
              setPaymentReceipt({
                paymentId: verifyJson.paymentId || resp.razorpay_payment_id,
                orderId: verifyJson.orderId || resp.razorpay_order_id,
                validUntil: verifyJson.validUntil,
              });
              recordFunnelEvent("pro_activated");
              await refreshStatus();
              onProActivated?.();
            }
          } catch {
            setCheckoutError(
              "Network error while verifying Razorpay payment signature."
            );
          } finally {
            setCheckoutBusy(false);
          }
        },
      });

      rzp.open();
    } catch {
      setCheckoutError("Network error while connecting to Razorpay.");
      setCheckoutBusy(false);
    }
  };

  const [cancellingPro, setCancellingPro] = useState(false);

  const handleCancelPro = async () => {
    setCancellingPro(true);
    setCheckoutError(null);
    try {
      await fetch("/api/pro/cancel", { method: "POST" });
      recordFunnelEvent("pro_cancelled");
      setProPreviewEnabled(false);
      setPreviewOn(false);
      setPaymentReceipt(null);
      await refreshStatus();
    } catch {
      setCheckoutError("Could not cancel Pro session. Please retry.");
    } finally {
      setCancellingPro(false);
    }
  };

  const togglePreviewMode = () => {
    const next = !previewOn;
    setProPreviewEnabled(next);
    setPreviewOn(next);
    if (next) onProActivated?.();
  };

  const grossMonthlyInr = subscriberCount * PRO_PRICE_INR;
  const annualizedGrossInr = grossMonthlyInr * 12;

  const isRazorpayActive = Boolean(status?.isProVerified);
  const razorpayMode = status?.razorpay?.mode ?? "setup_required";

  return (
    <div className={compactModalMode ? "space-y-4" : "mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8"}>
      {/* Hero / Value Positioning */}
      <section className="nv-dark-panel space-y-4 p-6 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[#E5B869]/35 bg-[#241E14] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#F3CA7A]">
              <Crown className="h-3.5 w-3.5" />
              NutriVision Pro • ₹{PRO_PRICE_INR} / Month
            </div>
            <h1 className="nv-serif text-2xl font-normal text-[#F6F4EE] sm:text-4xl">
              Sell Time Saved &amp; an Adaptive Weekly System — Not Basic Food Facts
            </h1>
            <p className="max-w-3xl text-xs leading-relaxed text-[#B6B3AC] sm:text-sm">
              Safety guidance, portion edits, 3D body anatomy, and daily logging stay 100% free. Pro turns your real home, hostel, or mess constraints into a living 7-day meal plan, budget grocery list, family profiles, and exportable reports.
            </p>
          </div>

          <div className="flex flex-col items-end gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold ${
                razorpayMode === "live"
                  ? "border-[#10B981]/40 bg-[#0F281F] text-[#6EE7B7]"
                  : razorpayMode === "test"
                    ? "border-[#E5B869]/40 bg-[#241E14] text-[#F3CA7A]"
                    : "border-[#F59E0B]/40 bg-[#231B0E] text-[#FCD34D]"
              }`}
            >
              <CreditCard className="h-3.5 w-3.5" />
              {loadingStatus
                ? "Checking Razorpay..."
                : razorpayMode === "live"
                  ? "Razorpay Live Connected"
                  : razorpayMode === "test"
                    ? "Razorpay Test Mode Ready"
                    : "Razorpay Keys Required"}
            </span>
          </div>
        </div>

        {/* Verified Receipt OR Checkout Action Bar */}
        {isRazorpayActive && paymentReceipt ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#10B981]/45 bg-[#0F281F] p-4 text-xs text-[#D1FAE5]">
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#34D399]" />
              <div>
                <div className="font-bold text-white">
                  NutriVision Pro Active (Verified via Razorpay)
                </div>
                <div className="mt-0.5 font-mono text-[11px] text-[#A7F3D0]">
                  Payment ID: {paymentReceipt.paymentId} • Order:{" "}
                  {paymentReceipt.orderId}
                </div>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href="/dashboard#weekly-plan"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#10B981] px-4 py-2 text-xs font-bold text-[#04140E]"
              >
                Open Adaptive Planner
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <button
                type="button"
                disabled={cancellingPro}
                onClick={handleCancelPro}
                className="rounded-xl border border-white/25 bg-black/25 px-3 py-2 text-xs font-semibold text-white hover:bg-black/45 disabled:opacity-60"
              >
                {cancellingPro ? "Cancelling..." : "Cancel Pro / Switch to Free"}
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              disabled={checkoutBusy}
              onClick={handlePayWithRazorpay}
              className="inline-flex items-center gap-2 rounded-xl bg-[#E5B869] px-5 py-2.5 text-xs font-bold text-[#0B0B0D] shadow-sm hover:bg-[#ECC67F] disabled:opacity-60 sm:text-sm"
            >
              {checkoutBusy ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Wallet className="h-4 w-4" />
              )}
              Pay ₹{PRO_PRICE_INR}/month via Razorpay (UPI / Card)
            </button>

            <button
              type="button"
              onClick={togglePreviewMode}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-4 py-2.5 text-xs font-semibold transition-colors ${
                previewOn
                  ? "border-[#10B981]/50 bg-[#0F281F] text-[#6EE7B7]"
                  : "border-[#2D3A34] bg-[#141A18] text-[#F6F4EE] hover:border-[#E5B869]"
              }`}
            >
              <Sparkles className="h-3.5 w-3.5 text-[#E5B869]" />
              {previewOn
                ? "Pro Preview: ON (Demo Mode)"
                : "Preview Pro System Locally (Demo)"}
            </button>

            <Link
              href="/dashboard#weekly-plan"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#E5B869] hover:underline"
            >
              Try the Weekly Planner →
            </Link>
          </div>
        )}

        {checkoutError && (
          <div className="rounded-xl border border-[#F59E0B]/40 bg-[#231B0E] p-3.5 text-xs text-[#FCD34D]">
            <div className="font-bold">{checkoutError}</div>
            {setupNeeded && (
              <div className="mt-2 space-y-1 text-[11px] text-[#E6E0D4]">
                <div className="flex items-center gap-1 font-semibold text-[#F3CA7A]">
                  <Wrench className="h-3.5 w-3.5" />
                  How to finish live Razorpay UPI / Card activation in 2 minutes:
                </div>
                <p>
                  1. Open Razorpay Dashboard &rarr; Account &amp; Settings &rarr; API Keys &rarr; Generate Key ID &amp; Secret.
                </p>
                <p>
                  2. Add <code className="font-mono text-white">RAZORPAY_KEY_ID</code> and{" "}
                  <code className="font-mono text-white">RAZORPAY_KEY_SECRET</code> (plus optional{" "}
                  <code className="font-mono text-white">RAZORPAY_WEBHOOK_SECRET</code>) to{" "}
                  <code className="font-mono text-white">.env.local</code> &amp; Vercel Environment Variables.
                </p>
                <p>
                  3. Set Webhook URL to{" "}
                  <code className="font-mono text-white">
                    https://nutrilens-ai-sepia.vercel.app/api/razorpay/webhook
                  </code>
                  . Meanwhile, click <strong>Preview Pro System Locally (Demo)</strong> above to test every Pro workflow.
                </p>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Free vs Pro Strict Feature Table */}
      <section className="nv-card overflow-hidden p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="nv-serif text-2xl font-normal text-[var(--nv-ink)]">
              Free vs. NutriVision Pro (₹149/month)
            </h2>
            <p className="text-xs text-[var(--nv-ink-muted)]">
              Core nutrition transparency stays free; Pro automates your weekly decisions and saves household planning time.
            </p>
          </div>
        </div>

        <div className="overflow-x-auto rounded-xl border border-[var(--nv-border)]">
          <table className="w-full min-w-[440px] border-collapse text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-[var(--nv-border)] bg-[var(--nv-surface-nested)] text-[11px] uppercase tracking-wider text-[var(--nv-ink-muted)]">
                <th className="px-4 py-3">Feature</th>
                <th className="px-4 py-3">Free (₹0)</th>
                <th className="px-4 py-3 text-[#059669] dark:text-[#34D399]">
                  Pro (₹149/mo)
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--nv-border)]">
              {PRO_FEATURE_COMPARISON_ROWS.map((row) => (
                <tr
                  key={row.feature}
                  className={
                    row.category === "pro_system"
                      ? "bg-[#059669]/4 dark:bg-[#10B981]/5"
                      : ""
                  }
                >
                  <td className="px-4 py-2.5 font-semibold text-[var(--nv-ink)]">
                    {row.feature}
                  </td>
                  <td className="px-4 py-2.5 text-[var(--nv-ink-muted)]">
                    {row.free}
                  </td>
                  <td className="px-4 py-2.5 font-semibold text-[#059669] dark:text-[#34D399]">
                    <span className="inline-flex items-center gap-1.5">
                      <Check className="h-3.5 w-3.5 shrink-0" />
                      {row.pro}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Revenue Scenarios & Sustainable Target (Interactive) */}
      <section className="nv-card space-y-4 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--nv-gold)]">
              <Calculator className="h-3.5 w-3.5" />
              Revenue Scenarios (₹149/month)
            </div>
            <h2 className="nv-serif mt-0.5 text-2xl font-normal text-[var(--nv-ink)]">
              First Target: 10 Real Paying Users — Before Scaling to 10,000
            </h2>
          </div>

          <div className="flex items-center gap-2 rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] px-3 py-2 text-xs">
            <span className="font-semibold text-[var(--nv-ink-muted)]">
              Simulate Subscribers:
            </span>
            {[10, 100, 1000, 10000].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setSubscriberCount(n)}
                className={`rounded-lg px-2 py-1 font-mono text-[11px] font-bold transition-colors ${
                  subscriberCount === n
                    ? "bg-[#B6842D] text-white dark:bg-[#E5B869] dark:text-[#0B0B0D]"
                    : "bg-[var(--nv-surface)] text-[var(--nv-ink-muted)] hover:text-[var(--nv-ink)]"
                }`}
              >
                {n.toLocaleString("en-IN")}
              </button>
            ))}
          </div>
        </div>

        {/* Highlight Readout */}
        <div className="grid gap-3 rounded-2xl border border-[#B6842D]/35 bg-[#241E14]/90 p-4 text-[#F6F4EE] sm:grid-cols-3">
          <div>
            <div className="text-[11px] uppercase tracking-wider text-[#B6B3AC]">
              Paying Subscribers
            </div>
            <div className="mt-0.5 font-mono text-2xl font-bold text-white tabular-nums">
              {subscriberCount.toLocaleString("en-IN")}
            </div>
            <div className="text-[11px] text-[#B6B3AC]">At ₹{PRO_PRICE_INR} / month</div>
          </div>
          <div>
            <div className="text-[11px] uppercase tracking-wider text-[#B6B3AC]">
              Gross Monthly Revenue
            </div>
            <div className="mt-0.5 font-mono text-2xl font-bold text-[#E5B869] tabular-nums">
              ₹{grossMonthlyInr.toLocaleString("en-IN")}
            </div>
            <div className="text-[11px] text-[#B6B3AC]">Recurring monthly gross</div>
          </div>
          <div>
            <div className="text-[11px] uppercase tracking-wider text-[#B6B3AC]">
              Annualized Gross Level
            </div>
            <div className="mt-0.5 font-mono text-2xl font-bold text-[#34D399] tabular-nums">
              ₹{annualizedGrossInr.toLocaleString("en-IN")}
            </div>
            <div className="text-[11px] text-[#B6B3AC]">Illustrative gross run rate</div>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {REVENUE_SCENARIO_MILESTONES.map((m) => (
            <div
              key={m.subscribers}
              className={`nv-card-nested space-y-1 p-3.5 text-xs ${
                m.subscribers === 10
                  ? "border-[#059669]/50"
                  : m.subscribers === 100
                    ? "border-[#B6842D]/45"
                    : ""
              }`}
            >
              <div className="text-[10.5px] font-bold uppercase tracking-wider text-[var(--nv-gold)]">
                {m.label}
              </div>
              <div className="font-mono text-base font-bold text-[var(--nv-ink)]">
                {m.subscribers.toLocaleString("en-IN")} subscribers
              </div>
              <div className="font-mono text-sm font-bold text-[#059669] dark:text-[#34D399]">
                ₹{m.monthlyInr.toLocaleString("en-IN")}/month gross
              </div>
              <div className="text-[11px] text-[var(--nv-ink-muted)]">{m.note}</div>
            </div>
          ))}
        </div>

        <div className="flex items-start gap-2 rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] px-3.5 py-2.5 text-[11.5px] text-[var(--nv-ink-muted)]">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[var(--nv-gold)]" />
          <span>
            Before AI costs, free-user usage, payment fees, taxes, hosting, refunds and marketing. This is not a profit forecast.
          </span>
        </div>
      </section>

      {!compactModalMode && (
        <section className="nv-card space-y-4 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#059669] dark:text-[#34D399]">
                Launch Funnel &amp; Product Telemetry
              </div>
              <h2 className="nv-serif text-2xl font-normal text-[var(--nv-ink)]">
                Example Launch Funnel (Targets, Not Predictions) &amp; Live Metrics
              </h2>
            </div>
            <span className="font-mono text-[11px] text-[var(--nv-ink-muted)]">
              Retention Active Days (This Device): {localFunnel?.activeDays.length ?? 0}
            </span>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-5">
            {EXAMPLE_LAUNCH_FUNNEL.map((step, i) => (
              <div
                key={step.stage}
                className="nv-card-nested flex flex-col justify-between p-3 text-xs"
              >
                <span className="font-mono text-[10px] text-[var(--nv-ink-muted)]">
                  Step {i + 1} Target
                </span>
                <div className="mt-1 font-mono text-xl font-bold text-[var(--nv-gold)]">
                  {step.target.toLocaleString("en-IN")}
                </div>
                <div className="mt-0.5 text-[11px] font-semibold text-[var(--nv-ink)]">
                  {step.stage}
                </div>
              </div>
            ))}
          </div>

          <div className="grid gap-2.5 sm:grid-cols-4">
            <div className="nv-card-nested p-3 text-xs">
              <div className="text-[var(--nv-ink-muted)]">Completion / Fail Rate</div>
              <div className="mt-1 font-mono text-sm font-bold text-[var(--nv-ink)]">
                {serverFunnel?.completionRatePct != null
                  ? `${serverFunnel.completionRatePct}% ok / ${serverFunnel.failureRatePct ?? 0}% fail`
                  : `${localFunnel?.scansCompleted ?? 0} scans ok`}
              </div>
            </div>
            <div className="nv-card-nested p-3 text-xs">
              <div className="text-[var(--nv-ink-muted)]">Avg Time to First Result</div>
              <div className="mt-1 font-mono text-sm font-bold text-[var(--nv-ink)]">
                {serverFunnel?.avgTimeToFirstResultMs != null
                  ? `${(serverFunnel.avgTimeToFirstResultMs / 1000).toFixed(1)}s`
                  : localFunnel && localFunnel.timedScansCount > 0
                    ? `${(
                        localFunnel.totalTimeToFirstResultMs /
                        localFunnel.timedScansCount /
                        1000
                      ).toFixed(1)}s`
                    : "—"}
              </div>
            </div>
            <div className="nv-card-nested p-3 text-xs">
              <div className="text-[var(--nv-ink-muted)]">Pro Activations / Cancels</div>
              <div className="mt-1 font-mono text-sm font-bold text-[var(--nv-ink)]">
                {serverFunnel?.proActivations ?? localFunnel?.proActivations ?? 0} /{" "}
                {serverFunnel?.proCancellations ?? localFunnel?.proCancellations ?? 0}
              </div>
            </div>
            <div className="nv-card-nested p-3 text-xs">
              <div className="text-[var(--nv-ink-muted)]">Instance AI Spend Today</div>
              <div className="mt-1 font-mono text-sm font-bold text-[#059669] dark:text-[#34D399]">
                ₹{(serverFunnel?.aiCostEstimateInrToday ?? 0).toFixed(2)} est.
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
