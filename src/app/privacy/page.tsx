import type { Metadata } from "next";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";

export const metadata: Metadata = {
  title: "Privacy Policy & Data Safety | NutriVision",
  description:
    "How NutriVision handles food photos, grocery labels, optional cloud sync, Razorpay billing, account deletion, and device permissions.",
};

export default function PrivacyPolicyPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
      <div className="space-y-2">
        <div className="inline-flex items-center gap-2 rounded-full border border-[var(--nv-border)] bg-[var(--nv-surface)] px-3 py-1 text-xs font-semibold text-[var(--nv-gold)]">
          <ShieldCheck className="h-3.5 w-3.5" />
          Privacy &amp; Data Safety
        </div>
        <h1 className="nv-serif text-3xl font-normal tracking-tight text-[var(--nv-ink)] sm:text-4xl">
          NutriVision Privacy Policy
        </h1>
        <p className="text-xs text-[var(--nv-ink-muted)]">
          Last Updated: December 28, 2026 • Version: 7.0.0 • Android Package:{" "}
          <code>com.nutrivision.app</code>
        </p>
      </div>

      <div className="nv-card space-y-5 p-6 text-sm leading-relaxed text-[var(--nv-ink-muted)]">
        <section className="space-y-1.5">
          <h2 className="text-base font-bold text-[var(--nv-ink)]">
            1. What Information NutriVision Processes
          </h2>
          <p>
            When you scan a meal photo, capture a nutrition facts label, or enter a dish description,
            NutriVision sends only that meal photo/text (plus optional non-identifying dietary
            preferences such as vegetarian/high-protein goals) over encrypted HTTPS to our backend (
            <code>https://nutrilens-ai-sepia.vercel.app</code>) for analysis via the Google Gemini
            API. Your email address, password, or personal identity are never sent to the AI model.
          </p>
        </section>

        <section className="space-y-1.5">
          <h2 className="text-base font-bold text-[var(--nv-ink)]">
            2. Camera, Microphone &amp; Device Permissions
          </h2>
          <p>
            Camera access (<code>android.permission.CAMERA</code>) is used strictly when you open
            the meal scanner, barcode lookup, or packet OCR scanner. Microphone access is used only if
            you tap voice input for meal descriptions. NutriVision never records audio/video or
            accesses sensors in the background.
          </p>
        </section>

        <section className="space-y-1.5">
          <h2 className="text-base font-bold text-[var(--nv-ink)]">
            3. Payments &amp; Razorpay Pro Billing
          </h2>
          <p>
            Optional NutriVision Pro subscriptions (₹149/month) are processed by{" "}
            <strong>Razorpay</strong>. NutriVision does not collect or store your card numbers, CVV,
            or UPI PIN on its servers; only the signed Razorpay Order ID, Payment ID, and active
            entitlement window are verified server-side. See our{" "}
            <Link href="/terms" className="font-semibold text-[var(--nv-gold)] hover:underline">
              Terms &amp; Cancellation Policy
            </Link>
            .
          </p>
        </section>

        <section className="space-y-1.5">
          <h2 className="text-base font-bold text-[var(--nv-ink)]">
            4. Cloud Isolation, Account Deletion &amp; Minor Eligibility
          </h2>
          <p>
            Guest mode keeps scans, grocery items, and family profiles strictly in your local browser
            storage until you clear them. When optionally signed in via Supabase Auth, scans,
            profiles, and storage images are isolated by PostgreSQL Row-Level Security (
            <code>auth.uid() = user_id</code>) so no other account can read or modify your data. You
            can permanently erase all cloud scans anytime in{" "}
            <Link href="/profile" className="font-semibold text-[var(--nv-gold)] hover:underline">
              Profile &rarr; Erase All Cloud History
            </Link>{" "}
            or visit{" "}
            <Link href="/support" className="font-semibold text-[var(--nv-gold)] hover:underline">
              Support &amp; Account Deletion
            </Link>
            . Signups are intended for ages 18+, or ages 13–17 with parent/guardian permission.
          </p>
        </section>

        <section className="space-y-1.5">
          <h2 className="text-base font-bold text-[var(--nv-ink)]">
            5. Educational Nutrition Disclaimer
          </h2>
          <p>
            All calorie estimates, food health percentages, Best Before / Use By reading helpers,
            and 3D anatomy physiology guides are for general educational purposes only and do not
            constitute medical advice or disease diagnosis.
          </p>
        </section>

        <section className="space-y-1.5 border-t border-[var(--nv-border)] pt-4">
          <h2 className="text-base font-bold text-[var(--nv-ink)]">6. Privacy &amp; Support Contact</h2>
          <p>
            For privacy questions, billing help, or full account erasure requests, visit our{" "}
            <Link href="/support" className="font-semibold text-[var(--nv-gold)] hover:underline">
              Support &amp; Contact Page
            </Link>{" "}
            or submit a request via the{" "}
            <Link href="/feedback" className="font-semibold text-[var(--nv-gold)] hover:underline">
              Feedback Form
            </Link>
            .
          </p>
        </section>
      </div>
    </div>
  );
}
