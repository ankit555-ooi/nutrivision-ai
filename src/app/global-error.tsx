"use client";

import { useEffect } from "react";

export default function GlobalErrorBoundary({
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
        message: error?.message || "Global root crash",
        digest: error?.digest,
        route:
          typeof window !== "undefined" ? window.location.pathname : undefined,
        stackSummary: error?.stack?.slice(0, 500),
      }),
    }).catch(() => {});
  }, [error]);

  return (
    <html lang="en" className="dark">
      <body className="flex min-h-screen items-center justify-center bg-[#0B0B0D] p-6 text-[#F6F4EE]">
        <div className="w-full max-w-md space-y-4 rounded-2xl border border-[#26262B] bg-[#151518] p-6 text-center">
          <h1 className="text-xl font-semibold text-[#E5B869]">
            NutriVision Recovered Safely
          </h1>
          <p className="text-xs leading-relaxed text-[#B6B3AC]">
            An unexpected UI error occurred. Reload to continue — your saved logs remain safe on this device.
          </p>
          <button
            type="button"
            onClick={() => reset()}
            className="rounded-xl bg-[#10B981] px-4 py-2 text-xs font-bold text-[#04140E]"
          >
            Reload App
          </button>
        </div>
      </body>
    </html>
  );
}
