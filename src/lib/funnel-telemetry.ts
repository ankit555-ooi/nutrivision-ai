"use client";

export type FunnelEventName =
  | "scan_started"
  | "scan_completed"
  | "scan_failed"
  | "meal_logged"
  | "grocery_compared"
  | "pro_checkout_started"
  | "pro_activated"
  | "pro_cancelled";

export interface LocalFunnelMetrics {
  scansStarted: number;
  scansCompleted: number;
  scansFailed: number;
  totalTimeToFirstResultMs: number;
  timedScansCount: number;
  mealsLogged: number;
  groceryComparisons: number;
  proCheckoutStarts: number;
  proActivations: number;
  proCancellations: number;
  activeDays: string[];
  firstSeenIso: string | null;
}

export const EXAMPLE_LAUNCH_FUNNEL = [
  { stage: "Store visitors", target: 1000 },
  { stage: "Installs", target: 300 },
  { stage: "First successful scan", target: 200 },
  { stage: "Returned within 7 days", target: 60 },
  { stage: "Paying users", target: 10 },
] as const;

const STORAGE_KEY = "nutrivision_funnel_metrics_v1";

function emptyMetrics(): LocalFunnelMetrics {
  return {
    scansStarted: 0,
    scansCompleted: 0,
    scansFailed: 0,
    totalTimeToFirstResultMs: 0,
    timedScansCount: 0,
    mealsLogged: 0,
    groceryComparisons: 0,
    proCheckoutStarts: 0,
    proActivations: 0,
    proCancellations: 0,
    activeDays: [],
    firstSeenIso: null,
  };
}

export function getLocalFunnelMetrics(): LocalFunnelMetrics {
  if (typeof window === "undefined") return emptyMetrics();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyMetrics();
    const parsed = JSON.parse(raw) as Partial<LocalFunnelMetrics>;
    return { ...emptyMetrics(), ...parsed };
  } catch {
    return emptyMetrics();
  }
}

export function recordFunnelEvent(
  event: FunnelEventName,
  meta?: { durationMs?: number }
): LocalFunnelMetrics {
  const cur = getLocalFunnelMetrics();
  const today = new Date().toISOString().slice(0, 10);
  if (!cur.firstSeenIso) cur.firstSeenIso = new Date().toISOString();
  if (!cur.activeDays.includes(today)) {
    cur.activeDays = [...cur.activeDays, today].slice(-90);
  }

  if (event === "scan_started") cur.scansStarted += 1;
  if (event === "scan_completed") {
    cur.scansCompleted += 1;
    if (
      typeof meta?.durationMs === "number" &&
      Number.isFinite(meta.durationMs) &&
      meta.durationMs > 0
    ) {
      cur.totalTimeToFirstResultMs += Math.round(meta.durationMs);
      cur.timedScansCount += 1;
    }
  }
  if (event === "scan_failed") cur.scansFailed += 1;
  if (event === "meal_logged") cur.mealsLogged += 1;
  if (event === "grocery_compared") cur.groceryComparisons += 1;
  if (event === "pro_checkout_started") cur.proCheckoutStarts += 1;
  if (event === "pro_activated") cur.proActivations += 1;
  if (event === "pro_cancelled") cur.proCancellations += 1;

  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(cur));
    } catch {
      // Ignore storage limits
    }
    void fetch("/api/telemetry/funnel", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ event, durationMs: meta?.durationMs }),
    }).catch(() => {});
  }

  return cur;
}
