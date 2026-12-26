import { NextResponse } from "next/server";

interface RateBucket {
  count: number;
  resetAt: number;
}

const globalStore = globalThis as typeof globalThis & {
  __nutrivisionRateBuckets?: Map<string, RateBucket>;
  __nutrivisionDailyAiUsage?: { dateKey: string; count: number };
  __nutrivisionSuccessfulScans?: { dateKey: string; count: number; estCostInr: number };
};

const EST_SCAN_COST_INR = 0.08; // Conservative blended Flash vision/text API cost estimate in INR

const buckets = (globalStore.__nutrivisionRateBuckets ??= new Map());

export const DAILY_AI_REQUEST_BUDGET = (() => {
  const n = Number(process.env.DAILY_AI_REQUEST_BUDGET);
  return Number.isFinite(n) && n >= 50 ? Math.round(n) : 2500;
})();

export function getClientIp(request: Request): string {
  const fwd = request.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0]?.trim() || "unknown";
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}

function getTodayUtcKey(): string {
  return new Date().toISOString().slice(0, 10);
}

export function isSharedLimiterConfigured(): boolean {
  return Boolean(
    process.env.UPSTASH_REDIS_REST_URL?.trim() &&
      process.env.UPSTASH_REDIS_REST_TOKEN?.trim()
  );
}

export function recordSuccessfulScanTelemetry(hasImage: boolean): void {
  const dateKey = getTodayUtcKey();
  const unitInr = hasImage ? 0.11 : EST_SCAN_COST_INR;
  const cur = globalStore.__nutrivisionSuccessfulScans;
  if (!cur || cur.dateKey !== dateKey) {
    globalStore.__nutrivisionSuccessfulScans = {
      dateKey,
      count: 1,
      estCostInr: unitInr,
    };
  } else {
    cur.count += 1;
    cur.estCostInr = Math.round((cur.estCostInr + unitInr) * 100) / 100;
  }
}

export function getDailyBudgetSnapshot() {
  const dateKey = getTodayUtcKey();
  const cur = globalStore.__nutrivisionDailyAiUsage;
  const used = cur && cur.dateKey === dateKey ? cur.count : 0;
  const succ = globalStore.__nutrivisionSuccessfulScans;
  const successfulScansInstance = succ && succ.dateKey === dateKey ? succ.count : 0;
  const estDailySpendInr =
    succ && succ.dateKey === dateKey ? Math.round(succ.estCostInr * 100) / 100 : 0;
  return {
    dateKey,
    limit: DAILY_AI_REQUEST_BUDGET,
    usedInstance: used,
    remainingInstance: Math.max(0, DAILY_AI_REQUEST_BUDGET - used),
    successfulScansInstance,
    estCostPerScanInr: EST_SCAN_COST_INR,
    estDailySpendInr,
    sharedLimiterActive: isSharedLimiterConfigured(),
  };
}

/**
 * Shared Redis atomic increment when UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN are set.
 */
async function incrementSharedRedisCounter(
  key: string,
  ttlSec: number
): Promise<number | null> {
  const baseUrl = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  if (!baseUrl || !token) return null;

  try {
    const res = await fetch(`${baseUrl}/pipeline`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify([
        ["INCR", key],
        ["EXPIRE", key, String(ttlSec), "NX"],
      ]),
      signal: AbortSignal.timeout(2000),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as Array<{ result?: number }>;
    const count = Number(data?.[0]?.result);
    return Number.isFinite(count) ? count : null;
  } catch {
    return null;
  }
}

/**
 * Per-IP fixed-window rate limiter (sync fallback for light write endpoints).
 */
export function enforceRateLimit(
  request: Request,
  routeKey: string,
  opts: { limit: number; windowMs: number }
): NextResponse | null {
  const now = Date.now();
  const ip = getClientIp(request);
  const key = `${routeKey}:${ip}`;

  if (buckets.size > 2000) {
    for (const [k, b] of buckets) {
      if (b.resetAt <= now) buckets.delete(k);
    }
  }

  const existing = buckets.get(key);
  if (!existing || existing.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + opts.windowMs });
    return null;
  }

  if (existing.count >= opts.limit) {
    const retryAfterSec = Math.max(
      1,
      Math.ceil((existing.resetAt - now) / 1000)
    );
    return NextResponse.json(
      {
        error: `Rate limit reached. Please wait ${retryAfterSec}s before trying again.`,
        code: "RATE_LIMIT",
      },
      {
        status: 429,
        headers: {
          "Retry-After": String(retryAfterSec),
          "X-RateLimit-Limit": String(opts.limit),
          "X-RateLimit-Remaining": "0",
        },
      }
    );
  }

  existing.count += 1;
  return null;
}

/**
 * Async shared-aware rate limit + hard daily global AI spend budget guard.
 * Uses Upstash Redis across serverless instances when configured, falling back to instance memory.
 */
export async function enforceAiRateAndBudget(
  request: Request,
  routeKey: string,
  opts: { limit: number; windowMs: number }
): Promise<NextResponse | null> {
  const ip = getClientIp(request);
  const dateKey = getTodayUtcKey();

  // 1. Check hard daily global AI request budget (prevents runaway spend/abuse)
  const sharedDailyCount = await incrementSharedRedisCounter(
    `nv:budget:${dateKey}`,
    25 * 3600
  );
  if (sharedDailyCount !== null) {
    if (sharedDailyCount > DAILY_AI_REQUEST_BUDGET) {
      console.warn("[NutriVision BudgetGuard] Daily AI budget cap reached:", {
        dateKey,
        sharedDailyCount,
        cap: DAILY_AI_REQUEST_BUDGET,
      });
      return NextResponse.json(
        {
          error:
            "Daily AI scan budget reached to protect service capacity. Offline Demo & Saved Logs remain available.",
          code: "DAILY_BUDGET_REACHED",
        },
        { status: 429 }
      );
    }
  } else {
    const cur = globalStore.__nutrivisionDailyAiUsage;
    if (!cur || cur.dateKey !== dateKey) {
      globalStore.__nutrivisionDailyAiUsage = { dateKey, count: 1 };
    } else {
      cur.count += 1;
      if (cur.count > DAILY_AI_REQUEST_BUDGET) {
        return NextResponse.json(
          {
            error:
              "Daily AI scan budget reached for this server instance. Try again shortly or explore Offline Demo.",
            code: "DAILY_BUDGET_REACHED",
          },
          { status: 429 }
        );
      }
    }
  }

  // 2. Shared Redis per-IP rate limit if configured
  const windowSec = Math.max(60, Math.ceil(opts.windowMs / 1000));
  const sharedIpCount = await incrementSharedRedisCounter(
    `nv:rl:${routeKey}:${ip}:${Math.floor(Date.now() / opts.windowMs)}`,
    windowSec
  );
  if (sharedIpCount !== null) {
    if (sharedIpCount > opts.limit) {
      return NextResponse.json(
        {
          error: "Too many AI requests from this connection. Please wait briefly and try again.",
          code: "RATE_LIMIT",
        },
        { status: 429 }
      );
    }
    return null;
  }

  // 3. Fallback per-instance rate limiter
  return enforceRateLimit(request, routeKey, opts);
}
