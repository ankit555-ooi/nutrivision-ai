import type { Metadata } from "next";
import Link from "next/link";
import { FileText } from "lucide-react";

export const metadata: Metadata = {
  title: "Terms of Service & Pro Billing | NutriVision",
  description:
    "Terms of use, educational disclaimer, AI fair-use quotas, and ₹149/month Razorpay Pro subscription cancellation policy.",
};

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
      <div className="space-y-2">
        <div className="inline-flex items-center gap-2 rounded-full border border-[var(--nv-border)] bg-[var(--nv-surface)] px-3 py-1 text-xs font-semibold text-[var(--nv-gold)]">
          <FileText className="h-3.5 w-3.5" />
          Terms &amp; Subscription Policy
        </div>
        <h1 className="nv-serif text-3xl font-normal tracking-tight text-[var(--nv-ink)] sm:text-4xl">
          NutriVision Terms of Service
        </h1>
        <p className="text-xs text-[var(--nv-ink-muted)]">
          Last Updated: December 28, 2026 • Release Candidate: v7.0.0
        </p>
      </div>

      <div className="nv-card space-y-5 p-6 text-sm leading-relaxed text-[var(--nv-ink-muted)]">
        <section className="space-y-1.5">
          <h2 className="text-base font-bold text-[var(--nv-ink)]">
            1. Educational Information — Not Medical Advice
          </h2>
          <p>
            NutriVision provides estimated macronutrients, micronutrient awareness, Indian meal
            planning templates, and educational anatomy visuals based on ICMR-NIN / IFCT-2017 and
            AI interpretation. Photographs cannot verify hidden oil/ghee, bacterial spoilage inside
            sealed food, or an individual medical diagnosis. Always inspect physical food labels (
            <em>Use By</em> vs. <em>Best Before</em>) and consult a qualified physician or dietitian
            for medical nutrition therapy.
          </p>
        </section>

        <section className="space-y-1.5">
          <h2 className="text-base font-bold text-[var(--nv-ink)]">
            2. Free Plan &amp; Fair-Use AI Limits
          </h2>
          <p>
            Core portion corrections, safety guidance, daily meal logging, grocery label checks, and
            3D body explorer access remain free with daily AI scan fairness limits to protect server
            stability. Automated scraping or abusive API traffic may be rate-limited (HTTP 429).
          </p>
        </section>

        <section className="space-y-1.5">
          <h2 className="text-base font-bold text-[var(--nv-ink)]">
            3. NutriVision Pro (₹149/month) Billing &amp; Cancellation
          </h2>
          <p>
            NutriVision Pro costs ₹149 per 30-day period in INR and unlocks the adaptive 7-day
            Indian meal planner, budget grocery list, advanced weekly trends, family profiles, cloud
            backup, exportable CSV/Print reports, and higher fair-use scan limits. You may cancel your
            active Pro entitlement anytime directly inside the{" "}
            <Link href="/pro" className="font-semibold text-[var(--nv-gold)] hover:underline">
              Pro Billing Hub
            </Link>{" "}
            or via your UPI / Razorpay receipt mandate; no hidden lock-in applies.
          </p>
        </section>

        <section className="space-y-1.5">
          <h2 className="text-base font-bold text-[var(--nv-ink)]">
            4. Local Bazaar Prices &amp; Barcode Caution
          </h2>
          <p>
            Any ingredient costs shown inside the Budget Meal Planner start as illustrative Indian
            market estimates and may be edited by you. Barcodes do not guarantee batch nutrition;
            confirm printed nutrition panels before relying on packaged label data.
          </p>
        </section>

        <section className="space-y-1.5 border-t border-[var(--nv-border)] pt-4">
          <h2 className="text-base font-bold text-[var(--nv-ink)]">5. Support &amp; Governing Law</h2>
          <p>
            Need help with billing, refunds, or account erasure? Visit our{" "}
            <Link href="/support" className="font-semibold text-[var(--nv-gold)] hover:underline">
              Support Center
            </Link>
            . These terms are governed by the applicable laws of India.
          </p>
        </section>
      </div>
    </div>
  );
}
