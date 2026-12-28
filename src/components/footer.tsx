import Link from "next/link";
import { BrandLogo } from "@/components/ui/primitives";

export function Footer() {
  return (
    <footer className="no-print border-t border-[var(--nv-border)] bg-[var(--nv-surface)]">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-4">
          <div className="md:col-span-2">
            <BrandLogo />
            <p className="mt-2.5 max-w-md text-xs leading-relaxed text-[var(--nv-ink-muted)]">
              Meal photography analysis, macro and micronutrient breakdowns,
              muscle &amp; organ mapping, and food storage guidance.
            </p>
          </div>
          <div>
            <h4 className="text-xs font-semibold text-[var(--nv-ink)]">
              Tools
            </h4>
            <ul className="mt-2.5 space-y-1.5 text-xs text-[var(--nv-ink-muted)]">
              <li>
                <Link href="/scanner" className="hover:text-[var(--nv-ink)]">
                  Food Scanner
                </Link>
              </li>
              <li>
                <Link href="/compare" className="hover:text-[var(--nv-ink)]">
                  Compare Meals
                </Link>
              </li>
              <li>
                <Link href="/safety" className="hover:text-[var(--nv-ink)]">
                  Freshness &amp; Storage
                </Link>
              </li>
              <li>
                <Link href="/chat" className="hover:text-[var(--nv-ink)]">
                  Nutrition Q&amp;A
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <h4 className="text-xs font-semibold text-[var(--nv-ink)]">
              Workspace
            </h4>
            <ul className="mt-2.5 space-y-1.5 text-xs text-[var(--nv-ink-muted)]">
              <li>
                <Link href="/dashboard" className="hover:text-[var(--nv-ink)]">
                  Dashboard
                </Link>
              </li>
              <li>
                <Link href="/history" className="hover:text-[var(--nv-ink)]">
                  History &amp; Saved
                </Link>
              </li>
              <li>
                <Link href="/profile" className="hover:text-[var(--nv-ink)]">
                  Profile
                </Link>
              </li>
              <li>
                <Link href="/qr" className="hover:text-[var(--nv-ink)]">
                  App QR &amp; Download
                </Link>
              </li>
              <li>
                <Link href="/feedback" className="hover:text-[var(--nv-ink)]">
                  Feedback
                </Link>
              </li>
              <li>
                <Link href="/demo" className="hover:text-[var(--nv-ink)]">
                  Interactive Demo
                </Link>
              </li>
              <li>
                <Link href="/auth" className="hover:text-[var(--nv-ink)]">
                  Cloud Sync
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="hover:text-[var(--nv-ink)]">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-[var(--nv-ink)]">
                  Terms &amp; Billing
                </Link>
              </li>
              <li>
                <Link href="/support" className="hover:text-[var(--nv-ink)]">
                  Support &amp; Deletion
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-6 flex flex-col items-start justify-between gap-2 border-t border-[var(--nv-border)] pt-5 text-[11px] text-[var(--nv-ink-muted)] sm:flex-row sm:items-center">
          <p>© 2026 NutriVision</p>
          <p>Visual nutrition estimates for informational purposes only — not medical advice.</p>
        </div>
      </div>
    </footer>
  );
}
