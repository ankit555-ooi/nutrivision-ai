import { NextResponse } from "next/server";
import {
  FREE_DAILY_SCAN_LIMIT,
  getRazorpayConfigStatus,
  PRO_DAILY_SCAN_LIMIT,
  PRO_PRICE_INR,
  readProCookieFromRequest,
} from "@/lib/server/razorpay";

export async function GET(request: Request) {
  const rzp = getRazorpayConfigStatus();
  const proPayload = readProCookieFromRequest(request);
  const isProVerified = Boolean(proPayload);

  return NextResponse.json({
    plan: isProVerified ? "pro" : "free",
    isProVerified,
    paymentSource: isProVerified ? "razorpay" : null,
    paymentId: proPayload?.paymentId ?? null,
    orderId: proPayload?.orderId ?? null,
    validUntil: proPayload?.validUntil ?? null,
    priceInr: PRO_PRICE_INR,
    dailyScanAllowance: isProVerified
      ? PRO_DAILY_SCAN_LIMIT
      : FREE_DAILY_SCAN_LIMIT,
    freeDailyScanLimit: FREE_DAILY_SCAN_LIMIT,
    proDailyScanLimit: PRO_DAILY_SCAN_LIMIT,
    razorpay: rzp,
  });
}
