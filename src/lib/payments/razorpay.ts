import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

export function isRazorpayConfigured(): boolean {
  return Boolean(
    process.env.RAZORPAY_KEY_ID?.trim() &&
      process.env.RAZORPAY_KEY_SECRET?.trim()
  );
}

export interface RazorpayQrResult {
  qrId: string;
  imageUrl: string;
  closeByUnix: number;
  amountPaise: number;
}

/**
 * Creates a real, single-use, fixed-amount Dynamic UPI QR code via Razorpay QR Codes API.
 * Customers CANNOT edit the amount — scanning automatically pre-fills the exact 10% advance.
 * Never fabricates or fakes a QR code; throws if credentials are missing or API rejects.
 */
export async function createRazorpayDynamicUpiQr(params: {
  paymentReference: string;
  bookingRef: string;
  carName: string;
  amountInr: number;
  closeByUnix: number;
}): Promise<RazorpayQrResult> {
  const keyId = process.env.RAZORPAY_KEY_ID?.trim();
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();
  if (!keyId || !keySecret) {
    throw new Error(
      "Missing RAZORPAY_KEY_ID or RAZORPAY_KEY_SECRET in server environment variables."
    );
  }

  const amountPaise = Math.round(params.amountInr * 100);
  if (!Number.isFinite(amountPaise) || amountPaise < 100) {
    throw new Error("Advance payment amount must be at least ₹1.00.");
  }

  const authHeader = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);

  try {
    const res = await fetch("https://api.razorpay.com/v1/payments/qr_codes", {
      method: "POST",
      headers: {
        Authorization: `Basic ${authHeader}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        type: "upi_qr",
        name: "OGPANOOR RENTALS",
        usage: "single_use",
        fixed_amount: true,
        payment_amount: amountPaise,
        description: `Advance ${params.bookingRef} - ${params.carName}`.slice(0, 200),
        close_by: params.closeByUnix,
        notes: {
          booking_ref: params.bookingRef,
          payment_reference: params.paymentReference,
        },
      }),
      signal: controller.signal,
    });

    const json = (await res.json().catch(() => null)) as
      | {
          id?: string;
          image_url?: string;
          close_by?: number;
          payment_amount?: number;
          error?: { description?: string; code?: string };
        }
      | null;

    if (!res.ok || !json?.id || !json?.image_url) {
      const detail =
        json?.error?.description || `Razorpay HTTP ${res.status}`;
      throw new Error(`Dynamic UPI QR creation failed: ${detail}`);
    }

    return {
      qrId: json.id,
      imageUrl: json.image_url,
      closeByUnix: json.close_by ?? params.closeByUnix,
      amountPaise: json.payment_amount ?? amountPaise,
    };
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Verifies Razorpay's `X-Razorpay-Signature` header using HMAC-SHA256 & timing-safe compare.
 */
export function verifyRazorpayWebhookSignature(
  rawBody: string,
  signatureHeader: string | null
): boolean {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET?.trim();
  if (!secret || !signatureHeader) return false;

  const expectedHex = createHmac("sha256", secret)
    .update(rawBody, "utf8")
    .digest("hex");

  const a = Buffer.from(signatureHeader.trim());
  const b = Buffer.from(expectedHex);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}
