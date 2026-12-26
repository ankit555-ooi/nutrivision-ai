import type { Metadata } from "next";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";

export const metadata: Metadata = {
  title: "Privacy Policy | NutriVision",
  description:
    "How NutriVision handles food photos, meal descriptions, optional profile targets, and device permissions.",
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
          Last Updated: December 24, 2026 • App Package: <code>com.nutrivision.app</code>
        </p>
      </div>

      <div className="nv-card space-y-5 p-6 text-sm leading-relaxed text-[var(--nv-ink-muted)]">
        <section className="space-y-1.5">
          <h2 className="text-base font-bold text-[var(--nv-ink)]">
            1. What Information NutriVision Processes
          </h2>
          <p>
            When you scan a meal photo, capture an image with your device camera, or type a dish
            description, NutriVision sends only that meal photo/text (plus optional non-identifying
            nutrition preferences like vegetarian/high-protein targets) over encrypted HTTPS to our
            backend (<code>https://nutrilens-ai-sepia.vercel.app</code>) for analysis via the
            Google Gemini API. Your email, password, or personal identity are never sent to the AI model.
          </p>
        </section>

        <section className="space-y-1.5">
          <h2 className="text-base font-bold text-[var(--nv-ink)]">
            2. Camera &amp; Device Permissions
          </h2>
          <p>
            Camera access (<code>android.permission.CAMERA</code>) is used strictly when you tap{" "}
            <strong>Live Camera / Open Camera</strong> to photograph a meal or food label. NutriVision
            never records video or accesses your camera in the background.
          </p>
        </section>

        <section className="space-y-1.5">
          <h2 className="text-base font-bold text-[var(--nv-ink)]">
            3. Retention, Deletion &amp; Minor Eligibility
          </h2>
          <p>
            By default, Guest scans stay strictly in your browser storage until you clear them. If
            you optionally sign in via Supabase Auth, your scans are isolated via Row-Level Security
            (<code>auth.uid() = user_id</code>) and can be permanently erased anytime from{" "}
            <Link href="/history" className="font-semibold text-[var(--nv-gold)] hover:underline">
              History
            </Link>{" "}
            or{" "}
            <Link href="/profile" className="font-semibold text-[var(--nv-gold)] hover:underline">
              Profile &rarr; Erase All Cloud History
            </Link>
            . Account creation is intended for users aged 18+, or ages 13–17 with parental or guardian
            permission.
          </p>
        </section>

        <section className="space-y-1.5">
          <h2 className="text-base font-bold text-[var(--nv-ink)]">
            4. Educational Disclaimer
          </h2>
          <p>
            All calorie ranges, health percentages, expiry estimates, and disease risk notes are for
            educational and informational purposes only and do not constitute medical advice or
            clinical diagnosis.
          </p>
        </section>

        <section className="space-y-1.5 border-t border-[var(--nv-border)] pt-4">
          <h2 className="text-base font-bold text-[var(--nv-ink)]">5. Contact</h2>
          <p>
            Questions or data deletion requests can be submitted anytime via the in-app{" "}
            <Link href="/feedback" className="font-semibold text-[var(--nv-gold)] hover:underline">
              Feedback page
            </Link>
            .
          </p>
        </section>
      </div>
    </div>
  );
}
