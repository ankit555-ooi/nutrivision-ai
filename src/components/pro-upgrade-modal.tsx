"use client";

import Link from "next/link";
import { ArrowRight, Crown, X } from "lucide-react";
import { ProBillingHub } from "@/components/pro-billing-hub";

export function ProUpgradeModal({
  open,
  onClose,
  onProActivated,
}: {
  open: boolean;
  onClose: () => void;
  onProActivated?: () => void;
}) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pro-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/75 p-4 backdrop-blur-md"
    >
      <div className="nv-card relative my-auto max-h-[92vh] w-full max-w-4xl overflow-y-auto p-4 sm:p-6">
        <div className="mb-3 flex items-center justify-between gap-2 border-b border-[var(--nv-border)] pb-3">
          <div className="flex items-center gap-2">
            <Crown className="h-4 w-4 text-[#E5B869]" />
            <h2
              id="pro-modal-title"
              className="text-sm font-bold text-[var(--nv-ink)] sm:text-base"
            >
              NutriVision Pro • ₹149/month
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/pro"
              onClick={onClose}
              className="inline-flex items-center gap-1 rounded-lg border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] px-2.5 py-1 text-[11px] font-semibold text-[var(--nv-ink)] hover:border-[var(--nv-gold)]"
            >
              Open Full Page
              <ArrowRight className="h-3 w-3" />
            </Link>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close upgrade modal"
              className="rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] p-1.5 text-[var(--nv-ink-muted)] hover:text-[var(--nv-ink)]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <ProBillingHub compactModalMode onProActivated={onProActivated} />
      </div>
    </div>
  );
}
