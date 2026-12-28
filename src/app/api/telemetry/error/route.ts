import { NextResponse } from "next/server";
import { z } from "zod";
import { enforceRateLimit } from "@/lib/server/rate-limit";

const CrashTelemetrySchema = z.object({
  message: z.string().max(400),
  digest: z.string().max(120).optional(),
  route: z.string().max(200).optional(),
  stackSummary: z.string().max(600).optional(),
});

export async function POST(request: Request) {
  const limited = enforceRateLimit(request, "crash-telemetry", {
    limit: 30,
    windowMs: 60_000,
  });
  if (limited) return limited;

  try {
    const raw = await request.json();
    const parsed = CrashTelemetrySchema.parse(raw);

    console.error("[NutriVision Client Error Boundary]", {
      message: parsed.message,
      digest: parsed.digest ?? null,
      route: parsed.route ?? null,
      stackSummary: parsed.stackSummary ?? null,
      ts: new Date().toISOString(),
    });

    return NextResponse.json({ recorded: true });
  } catch {
    return NextResponse.json({ recorded: false }, { status: 400 });
  }
}
