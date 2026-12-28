import { NextResponse } from "next/server";
import { getSupabaseConfig } from "@/lib/supabase/config";
import { getDailyBudgetSnapshot } from "@/lib/server/rate-limit";
import { getRazorpayConfigStatus } from "@/lib/server/razorpay";

export async function GET() {
  const { url, key, isConfigured } = getSupabaseConfig();
  const geminiConfigured = Boolean(
    (process.env.GOOGLE_API_KEY || process.env.GEMINI_API_KEY)?.trim()
  );

  let supabaseHost: string | null = null;
  let supabaseReachable = false;
  let supabaseSchemaReady = false;

  if (isConfigured) {
    try {
      supabaseHost = new URL(url).host;
      const res = await fetch(`${url}/rest/v1/profiles?select=id&limit=1`, {
        headers: {
          apikey: key,
          Authorization: `Bearer ${key}`,
        },
        cache: "no-store",
        signal: AbortSignal.timeout(5000),
      });
      supabaseReachable = res.status < 500;
      // 200 (empty/rows) or 401/403 (RLS active) means table exists; 404 PGRST205 means schema not run yet
      if (res.ok || res.status === 401 || res.status === 403) {
        supabaseSchemaReady = true;
      } else if (res.status === 404) {
        const body = await res.text().catch(() => "");
        supabaseSchemaReady = !body.includes("PGRST205");
      }
    } catch {
      supabaseReachable = false;
    }
  }

  const rzp = getRazorpayConfigStatus();

  return NextResponse.json({
    geminiConfigured,
    supabaseConfigured: isConfigured,
    supabaseHost,
    supabaseReachable,
    supabaseSchemaReady,
    razorpayConfigured: rzp.configured,
    razorpayMode: rzp.mode,
    minSupportedAppVersion: 6,
    recommendedAppVersion: 6,
    releaseChannel: process.env.VERCEL_ENV || "development",
    dailyBudget: getDailyBudgetSnapshot(),
  });
}
