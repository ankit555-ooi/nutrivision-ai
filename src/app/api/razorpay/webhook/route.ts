import { NextResponse } from "next/server";
import { verifyRazorpayWebhookSignature } from "@/lib/server/razorpay";

export async function POST(request: Request) {
  const rawBody = await request.text();
  const signature = request.headers.get("x-razorpay-signature");

  if (!verifyRazorpayWebhookSignature(rawBody, signature)) {
    return NextResponse.json(
      { error: "Invalid webhook signature" },
      { status: 400 }
    );
  }

  try {
    const evt = JSON.parse(rawBody) as {
      event?: string;
      payload?: {
        payment?: { entity?: { id?: string; order_id?: string; status?: string } };
      };
    };

    console.info("[NutriVision Razorpay Webhook]", {
      event: evt.event ?? "unknown",
      paymentId: evt.payload?.payment?.entity?.id ?? null,
      orderId: evt.payload?.payment?.entity?.order_id ?? null,
    });

    return NextResponse.json({ received: true, event: evt.event ?? "ok" });
  } catch {
    return NextResponse.json(
      { error: "Malformed webhook JSON" },
      { status: 400 }
    );
  }
}
