import type { Metadata } from "next";
import Link from "next/link";
import {
  CreditCard,
  LifeBuoy,
  Mail,
  MessageSquareHeart,
  ShieldAlert,
  Trash2,
} from "lucide-react";

export const metadata: Metadata = {
  title: "Support, Contact & Account Deletion | NutriVision",
  description:
    "Contact NutriVision support, permanently delete cloud scans/profile data, cancel ₹149/mo Pro access, or launch the offline exhibition demo.",
};

export default function SupportPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
      <div className="space-y-2">
        <div className="inline-flex items-center gap-2 rounded-full border border-[var(--nv-border)] bg-[var(--nv-surface)] px-3 py-1 text-xs font-semibold text-[#10B981]">
          <LifeBuoy className="h-3.5 w-3.5" />
          Help Center &amp; Data Controls
        </div>
        <h1 className="nv-serif text-3xl font-normal tracking-tight text-[var(--nv-ink)] sm:text-4xl">
          NutriVision Support &amp; Account Deletion
        </h1>
        <p className="text-xs text-[var(--nv-ink-muted)] sm:text-sm">
          Direct support channels, billing cancellation, self-serve cloud data erasure, and store compliance contacts for <code>com.nutrivision.app</code>.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {/* Support Contact Card */}
        <section className="nv-card space-y-3 p-5">
          <div className="flex items-center gap-2 text-sm font-bold text-[var(--nv-ink)]">
            <Mail className="h-4 w-4 text-[var(--nv-gold)]" />
            Direct Support Contact
          </div>
          <p className="text-xs leading-relaxed text-[var(--nv-ink-muted)]">
            Reach our release &amp; privacy team via email or the in-app feedback portal for bug reports, Razorpay payment queries, or Android APK help:
          </p>
          <div className="rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] px-3.5 py-2.5 font-mono text-xs text-[var(--nv-ink)]">
            Support Email:{" "}
            <a
              href="mailto:support@nutrivision.app?subject=NutriVision%20Support%20Request"
              className="font-bold text-[var(--nv-gold)] hover:underline"
            >
              support@nutrivision.app
            </a>
          </div>
          <Link
            href="/feedback"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#059669] px-4 py-2 text-xs font-bold text-white hover:bg-[#047857] dark:bg-[#10B981] dark:text-[#04140E]"
          >
            <MessageSquareHeart className="h-3.5 w-3.5" />
            Open In-App Support &amp; Feedback Form
          </Link>
        </section>

        {/* Self-Serve Account & Data Deletion */}
        <section className="nv-card space-y-3 p-5">
          <div className="flex items-center gap-2 text-sm font-bold text-[var(--nv-ink)]">
            <Trash2 className="h-4 w-4 text-[#E07A5F]" />
            Delete Your Data or Cloud Account
          </div>
          <ul className="space-y-1.5 text-xs text-[var(--nv-ink-muted)]">
            <li>
              <strong>1. Local Guest Scans &amp; Family Profiles:</strong> Clear anytime in browser site data or inside{" "}
              <Link href="/history" className="text-[var(--nv-gold)] hover:underline">
                History
              </Link>
              .
            </li>
            <li>
              <strong>2. Signed-In Supabase Cloud History &amp; Images:</strong> Open{" "}
              <Link href="/profile" className="text-[var(--nv-gold)] hover:underline">
                Profile &rarr; Erase All Cloud History
              </Link>{" "}
              to delete your rows and private storage photos immediately.
            </li>
            <li>
              <strong>3. Full Auth Account Removal:</strong> Email{" "}
              <a
                href="mailto:support@nutrivision.app?subject=Account%20Deletion%20Request"
                className="text-[var(--nv-gold)] hover:underline"
              >
                support@nutrivision.app
              </a>{" "}
              with your registered email to revoke and purge your auth ID within 7 days.
            </li>
          </ul>
        </section>

        {/* Pro Billing & Cancellation */}
        <section className="nv-card space-y-3 p-5">
          <div className="flex items-center gap-2 text-sm font-bold text-[var(--nv-ink)]">
            <CreditCard className="h-4 w-4 text-[var(--nv-gold)]" />
            Pro ₹149/mo Billing &amp; Cancellation
          </div>
          <p className="text-xs leading-relaxed text-[var(--nv-ink-muted)]">
            Active Razorpay Pro entitlements can be cancelled anytime in one click inside the{" "}
            <Link href="/pro" className="font-semibold text-[var(--nv-gold)] hover:underline">
              NutriVision Pro Billing Hub
            </Link>
            . Keep your Razorpay Payment ID (`pay_...`) handy when contacting support for refund review.
          </p>
          <div className="flex flex-wrap gap-2 text-xs">
            <Link
              href="/pro"
              className="rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] px-3 py-1.5 font-semibold text-[var(--nv-ink)] hover:border-[var(--nv-gold)]"
            >
              Manage Pro Plan
            </Link>
            <Link
              href="/terms"
              className="rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] px-3 py-1.5 font-semibold text-[var(--nv-ink)] hover:border-[var(--nv-gold)]"
            >
              Read Terms
            </Link>
          </div>
        </section>

        {/* Offline Exhibition Fallback */}
        <section className="nv-card space-y-3 p-5">
          <div className="flex items-center gap-2 text-sm font-bold text-[var(--nv-ink)]">
            <ShieldAlert className="h-4 w-4 text-[#10B981]" />
            Slow Network or AI Quota Fallback
          </div>
          <p className="text-xs leading-relaxed text-[var(--nv-ink-muted)]">
            If daily live AI quotas are reached or mobile signal drops during an exhibition, open the offline-safe sample Indian thali showcase or check live system health anytime.
          </p>
          <div className="flex flex-wrap gap-2 text-xs">
            <Link
              href="/demo"
              className="rounded-xl bg-[#B6842D] px-3 py-1.5 font-bold text-white dark:bg-[#E5B869] dark:text-[#0B0B0D]"
            >
              Open Offline Demo
            </Link>
            <Link
              href="/api/status"
              className="rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] px-3 py-1.5 font-mono font-semibold text-[var(--nv-ink)]"
            >
              /api/status
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
