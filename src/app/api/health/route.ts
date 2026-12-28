import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json(
    {
      ok: true,
      service: "nutrivision-web",
      version: "7.0.0",
      versionCode: 7,
      env: process.env.VERCEL_ENV || "development",
      timestamp: new Date().toISOString(),
    },
    {
      headers: {
        "Cache-Control": "no-store",
      },
    }
  );
}
