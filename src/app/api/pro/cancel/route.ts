import { NextResponse } from "next/server";
import { PRO_COOKIE_NAME } from "@/lib/server/razorpay";
import { enforceRateLimit } from "@/lib/server/rate-limit";

export async function POST(request: Request) {
  const limited = enforceRateLimit(request, "pro-cancel", {
    limit: 20,
    windowMs: 60_000,
  });
  if (limited) return limited;

  const res = NextResponse.json({
    cancelled: true,
    plan: "free",
    message:
      "Pro entitlement cleared cleanly on this session. If you also have an active recurring mandate in UPI/Razorpay, cancel auto-pay inside your UPI app or Razorpay receipt link.",
  });

  res.cookies.set(PRO_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });

  return res;
}
