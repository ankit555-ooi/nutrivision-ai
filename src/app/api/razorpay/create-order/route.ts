import { NextResponse } from "next/server";
import {
  createRazorpayOrder,
  getRazorpayConfigStatus,
  PRO_AMOUNT_PAISE,
  PRO_PRICE_INR,
} from "@/lib/server/razorpay";
import { enforceRateLimit } from "@/lib/server/rate-limit";

export async function POST(request: Request) {
  const limited = enforceRateLimit(request, "razorpay-create-order", {
    limit: 20,
    windowMs: 60_000,
  });
  if (limited) return limited;

  const cfg = getRazorpayConfigStatus();
  if (!cfg.configured || !cfg.keyId) {
    return NextResponse.json(
      {
        error:
          "Razorpay keys are not configured yet on the server. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in .env.local and Vercel Environment Variables to enable live ₹149 UPI/Card checkout.",
        setupRequired: true,
        priceInr: PRO_PRICE_INR,
      },
      { status: 503 }
    );
  }

  let body: { customerEmail?: string; customerName?: string } = {};
  try {
    body = (await request.json()) as {
      customerEmail?: string;
      customerName?: string;
    };
  } catch {
    body = {};
  }

  try {
    const receipt = `nv_pro_${Date.now()}`;
    const order = await createRazorpayOrder({
      amountPaise: PRO_AMOUNT_PAISE,
      currency: "INR",
      receipt,
      notes: {
        product: "NutriVision Pro (30 Days)",
        price_inr: String(PRO_PRICE_INR),
        ...(body.customerEmail ? { email: body.customerEmail.slice(0, 80) } : {}),
        ...(body.customerName ? { name: body.customerName.slice(0, 60) } : {}),
      },
    });

    return NextResponse.json({
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId: cfg.keyId,
      mode: cfg.mode,
      planLabel: "NutriVision Pro • ₹149 / month",
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Could not initialize Razorpay checkout order.",
      },
      { status: 500 }
    );
  }
}
