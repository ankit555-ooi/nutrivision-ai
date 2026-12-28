import crypto from "node:crypto";

export const PRO_PRICE_INR = 149;
export const PRO_AMOUNT_PAISE = PRO_PRICE_INR * 100;
export const PRO_COOKIE_NAME = "nv_pro_token";
export const FREE_DAILY_SCAN_LIMIT = 5;
export const PRO_DAILY_SCAN_LIMIT = 40;

export interface RazorpayConfigStatus {
  configured: boolean;
  keyId: string | null;
  mode: "live" | "test" | "setup_required";
  webhookConfigured: boolean;
  planIdConfigured: boolean;
}

export interface VerifiedProTokenPayload {
  plan: "pro";
  paymentId: string;
  orderId: string;
  paidAt: string;
  validUntil: string;
}

function getRazorpayKeyId(): string {
  return (
    process.env.RAZORPAY_KEY_ID?.trim() ||
    process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID?.trim() ||
    ""
  );
}

function getRazorpayKeySecret(): string {
  return process.env.RAZORPAY_KEY_SECRET?.trim() || "";
}

function getRazorpayWebhookSecret(): string {
  return process.env.RAZORPAY_WEBHOOK_SECRET?.trim() || "";
}

function getSigningSecret(): string {
  return (
    getRazorpayKeySecret() ||
    process.env.GOOGLE_API_KEY?.trim() ||
    "nutrivision-dev-signing-fallback"
  );
}

export function getRazorpayConfigStatus(): RazorpayConfigStatus {
  const keyId = getRazorpayKeyId();
  const keySecret = getRazorpayKeySecret();
  const configured = Boolean(keyId && keySecret);
  const mode = !configured
    ? "setup_required"
    : keyId.startsWith("rzp_live_")
      ? "live"
      : "test";

  return {
    configured,
    keyId: configured ? keyId : null,
    mode,
    webhookConfigured: Boolean(getRazorpayWebhookSecret()),
    planIdConfigured: Boolean(process.env.RAZORPAY_PLAN_ID?.trim()),
  };
}

export async function createRazorpayOrder(opts: {
  amountPaise?: number;
  currency?: "INR";
  receipt: string;
  notes?: Record<string, string>;
}): Promise<{
  id: string;
  amount: number;
  currency: string;
  receipt: string;
  status: string;
}> {
  const keyId = getRazorpayKeyId();
  const keySecret = getRazorpayKeySecret();
  if (!keyId || !keySecret) {
    throw new Error("RAZORPAY_NOT_CONFIGURED");
  }

  const authHeader = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
  const res = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: {
      Authorization: `Basic ${authHeader}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      amount: opts.amountPaise ?? PRO_AMOUNT_PAISE,
      currency: opts.currency ?? "INR",
      receipt: opts.receipt.slice(0, 40),
      notes: opts.notes ?? { product: "NutriVision Pro Monthly" },
    }),
    signal: AbortSignal.timeout(10000),
  });

  const data = (await res.json().catch(() => ({}))) as {
    id?: string;
    amount?: number;
    currency?: string;
    receipt?: string;
    status?: string;
    error?: { description?: string };
  };

  if (!res.ok || !data.id) {
    throw new Error(
      data.error?.description || `Razorpay order creation failed (${res.status})`
    );
  }

  return {
    id: data.id,
    amount: data.amount ?? PRO_AMOUNT_PAISE,
    currency: data.currency ?? "INR",
    receipt: data.receipt ?? opts.receipt,
    status: data.status ?? "created",
  };
}

function safeTimingEqualHex(a: string, b: string): boolean {
  if (!a || !b || a.length !== b.length) return false;
  try {
    return crypto.timingSafeEqual(Buffer.from(a, "hex"), Buffer.from(b, "hex"));
  } catch {
    return false;
  }
}

export function verifyRazorpayPaymentSignature(opts: {
  orderId: string;
  paymentId: string;
  signature: string;
}): boolean {
  const keySecret = getRazorpayKeySecret();
  if (!keySecret) return false;

  const expected = crypto
    .createHmac("sha256", keySecret)
    .update(`${opts.orderId}|${opts.paymentId}`)
    .digest("hex");

  return safeTimingEqualHex(expected, opts.signature.trim());
}

export function verifyRazorpayWebhookSignature(
  rawBody: string,
  signatureHeader: string | null
): boolean {
  const secret = getRazorpayWebhookSecret();
  if (!secret || !signatureHeader) return false;

  const expected = crypto
    .createHmac("sha256", secret)
    .update(rawBody)
    .digest("hex");

  return safeTimingEqualHex(expected, signatureHeader.trim());
}

export function createSignedProToken(payload: VerifiedProTokenPayload): string {
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifySignedProToken(
  token: string | undefined | null
): VerifiedProTokenPayload | null {
  if (!token || !token.includes(".")) return null;
  const [encoded, sig] = token.split(".", 2);
  if (!encoded || !sig) return null;

  const expected = crypto
    .createHmac("sha256", getSigningSecret())
    .update(encoded)
    .digest("base64url");

  if (expected.length !== sig.length) return null;
  try {
    if (!crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(sig))) {
      return null;
    }
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as VerifiedProTokenPayload;
    if (parsed.plan !== "pro" || !parsed.validUntil) return null;
    if (new Date(parsed.validUntil).getTime() <= Date.now()) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function readProCookieFromRequest(
  request: Request
): VerifiedProTokenPayload | null {
  const cookieHeader = request.headers.get("cookie") || "";
  const match = cookieHeader
    .split(";")
    .map((p) => p.trim())
    .find((p) => p.startsWith(`${PRO_COOKIE_NAME}=`));
  if (!match) return null;
  const rawValue = match.slice(PRO_COOKIE_NAME.length + 1);
  return verifySignedProToken(decodeURIComponent(rawValue));
}
