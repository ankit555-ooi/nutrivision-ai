import { NextResponse } from "next/server";
import { z } from "zod";
import {
  createSignedProToken,
  getRazorpayConfigStatus,
  PRO_COOKIE_NAME,
  verifyRazorpayPaymentSignature,
} from "@/lib/server/razorpay";
import { enforceRateLimit } from "@/lib/server/rate-limit";

const VerifySchema = z.object({
  razorpay_order_id: z.string().min(4),
  razorpay_payment_id: z.string().min(4),
  razorpay_signature: z.string().min(10),
});

export async function POST(request: Request) {
  const limited = enforceRateLimit(request, "razorpay-verify", {
    limit: 30,
    windowMs: 60_000,
  });
  if (limited) return limited;

  const cfg = getRazorpayConfigStatus();
  if (!cfg.configured) {
    return NextResponse.json(
      { error: "Razorpay keys are not configured on the server." },
      { status: 503 }
    );
  }

  let parsedBody: z.infer<typeof VerifySchema>;
  try {
    const raw = await request.json();
    parsedBody = VerifySchema.parse(raw);
  } catch {
    return NextResponse.json(
      { error: "Invalid Razorpay verification payload." },
      { status: 400 }
    );
  }

  const isValid = verifyRazorpayPaymentSignature({
    orderId: parsedBody.razorpay_order_id,
    paymentId: parsedBody.razorpay_payment_id,
    signature: parsedBody.razorpay_signature,
  });

  if (!isValid) {
    return NextResponse.json(
      {
        error:
          "Razorpay payment signature verification failed. Payment was not credited.",
        verified: false,
      },
      { status: 400 }
    );
  }

  const paidAt = new Date().toISOString();
  const validUntil = new Date(
    Date.now() + 30 * 24 * 60 * 60 * 1000
  ).toISOString();

  const token = createSignedProToken({
    plan: "pro",
    paymentId: parsedBody.razorpay_payment_id,
    orderId: parsedBody.razorpay_order_id,
    paidAt,
    validUntil,
  });

  const response = NextResponse.json({
    verified: true,
    plan: "pro",
    mode: cfg.mode,
    paymentId: parsedBody.razorpay_payment_id,
    orderId: parsedBody.razorpay_order_id,
    paidAt,
    validUntil,
  });

  response.cookies.set(PRO_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 30 * 24 * 60 * 60,
  });

  return response;
}
