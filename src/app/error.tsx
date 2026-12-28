"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, BookOpen, Home, RefreshCw } from "lucide-react";

export default function RouteErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    void fetch("/api/telemetry/error", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message: error?.message || "Route render error",
        digest: error?.digest,
        route:
          typeof window !== "undefined" ? window.location.pathname : undefined,
        stackSummary: error?.stack?.slice(0, 500),
      }),
    }).catch(() => {});
  }, [error]);

  return (
    <div className="mx-auto flex min-h-[65vh] max-w-xl flex-col items-center justify-center px-4 py-12 text-center">
      <div className="nv-card w-full space-y-4 p-6 sm:p-8">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-[#F59E0B]/40 bg-[#F59E0B]/10 text-[#E5B869]">
          <AlertTriangle className="h-6 w-6" />
        </div>
        <h1 className="nv-serif text-2xl font-normal text-[var(--nv-ink)] sm:text-3xl">
          Something Interrupted This View
        </h1>
        <p className="text-xs leading-relaxed text-[var(--nv-ink-muted)] sm:text-sm">
          We logged an anonymous diagnostic event so this can be inspected safely. Your locally saved scans and profile remain intact.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
          <button
            type="button"
            onClick={() => reset()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#059669] px-4 py-2 text-xs font-bold text-white hover:bg-[#047857] dark:bg-[#10B981] dark:text-[#04140E]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Retry View
          </button>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] px-4 py-2 text-xs font-semibold text-[var(--nv-ink)]"
          >
            <Home className="h-3.5 w-3.5" />
            Home
          </Link>
          <Link
            href="/demo"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#B6842D]/40 bg-[#F5EBD8] px-4 py-2 text-xs font-semibold text-[#8F651C] dark:border-[#E5B869]/35 dark:bg-[#241E14] dark:text-[#E5B869]"
          >
            <BookOpen className="h-3.5 w-3.5" />
            Offline Demo
          </Link>
        </div>
      </div>
    </div>
  );
}
