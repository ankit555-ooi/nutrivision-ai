import { NextResponse } from "next/server";
import { z } from "zod";
import { enforceRateLimit, getDailyBudgetSnapshot } from "@/lib/server/rate-limit";

const FunnelEventSchema = z.object({
  event: z.enum([
    "scan_started",
    "scan_completed",
    "scan_failed",
    "meal_logged",
    "grocery_compared",
    "pro_checkout_started",
    "pro_activated",
    "pro_cancelled",
  ]),
  durationMs: z.number().min(10).max(120_000).optional(),
});

interface ServerFunnelCounters {
  dateKey: string;
  scansStarted: number;
  scansCompleted: number;
  scansFailed: number;
  totalDurationMs: number;
  timedCount: number;
  mealsLogged: number;
  groceryComparisons: number;
  proCheckoutStarts: number;
  proActivations: number;
  proCancellations: number;
}

const g = globalThis as typeof globalThis & {
  __nutrivisionFunnelCounters?: ServerFunnelCounters;
};

function getCounters(): ServerFunnelCounters {
  const today = new Date().toISOString().slice(0, 10);
  if (!g.__nutrivisionFunnelCounters || g.__nutrivisionFunnelCounters.dateKey !== today) {
    g.__nutrivisionFunnelCounters = {
      dateKey: today,
      scansStarted: 0,
      scansCompleted: 0,
      scansFailed: 0,
      totalDurationMs: 0,
      timedCount: 0,
      mealsLogged: 0,
      groceryComparisons: 0,
      proCheckoutStarts: 0,
      proActivations: 0,
      proCancellations: 0,
    };
  }
  return g.__nutrivisionFunnelCounters;
}

export async function GET() {
  const c = getCounters();
  const budget = getDailyBudgetSnapshot();
  const totalAttempts = Math.max(c.scansStarted, c.scansCompleted + c.scansFailed);
  const completionRatePct =
    totalAttempts > 0 ? Math.round((c.scansCompleted / totalAttempts) * 100) : null;
  const failureRatePct =
    totalAttempts > 0 ? Math.round((c.scansFailed / totalAttempts) * 100) : null;
  const avgTimeToFirstResultMs =
    c.timedCount > 0 ? Math.round(c.totalDurationMs / c.timedCount) : null;

  return NextResponse.json(
    {
      dateKey: c.dateKey,
      scansStarted: c.scansStarted,
      scansCompleted: c.scansCompleted,
      scansFailed: c.scansFailed,
      completionRatePct,
      failureRatePct,
      avgTimeToFirstResultMs,
      mealsLogged: c.mealsLogged,
      groceryComparisons: c.groceryComparisons,
      proCheckoutStarts: c.proCheckoutStarts,
      proActivations: c.proActivations,
      proCancellations: c.proCancellations,
      aiCostEstimateInrToday: budget.estDailySpendInr,
      estCostPerScanInr: budget.estCostPerScanInr,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function POST(request: Request) {
  const limited = enforceRateLimit(request, "funnel-telemetry", {
    limit: 60,
    windowMs: 60_000,
  });
  if (limited) return limited;

  try {
    const raw = await request.json();
    const parsed = FunnelEventSchema.parse(raw);
    const c = getCounters();

    if (parsed.event === "scan_started") c.scansStarted += 1;
    if (parsed.event === "scan_completed") {
      c.scansCompleted += 1;
      if (parsed.durationMs) {
        c.totalDurationMs += Math.round(parsed.durationMs);
        c.timedCount += 1;
      }
    }
    if (parsed.event === "scan_failed") c.scansFailed += 1;
    if (parsed.event === "meal_logged") c.mealsLogged += 1;
    if (parsed.event === "grocery_compared") c.groceryComparisons += 1;
    if (parsed.event === "pro_checkout_started") c.proCheckoutStarts += 1;
    if (parsed.event === "pro_activated") c.proActivations += 1;
    if (parsed.event === "pro_cancelled") c.proCancellations += 1;

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
}
