import "server-only";
import { createServiceRoleClient } from "@/lib/supabase/admin";
import { formatDate, formatINR } from "@/lib/utils/format";

export type WhatsAppEventType =
  | "booking_created"
  | "booking_confirmed"
  | "booking_cancelled";

export type WhatsAppRecipientRole = "admin" | "customer";

export interface WhatsAppBookingContext {
  bookingId: string;
  bookingRef: string;
  customerName: string;
  customerPhone: string;
  carName: string;
  seatingCapacity: number;
  rentalType: "with_driver" | "without_driver";
  pricingModel: "daily_rate" | "per_km";
  pickupDate: string;
  returnDate: string;
  estimatedKm: number | null;
  dailyRate: number | null;
  perKmRate: number | null;
  totalAmount: number;
  bookingStatus: string;
}

const BOOKING_STATUS_LABELS: Record<string, string> = {
  pending: "Pending",
  confirmed: "Confirmed",
  active: "Active",
  completed: "Completed",
  cancelled: "Cancelled",
  rejected: "Rejected",
};

/**
 * Normalizes a phone number into digits-only E.164 format required by Meta Cloud API.
 * Converts 10-digit Indian numbers to `91XXXXXXXXXX`. Returns null if invalid.
 */
export function normalizeWhatsAppPhone(raw: string): string | null {
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 10) return `91${digits}`;
  if (digits.length >= 11 && digits.length <= 15) return digits;
  return null;
}

function getRentalTypeLabel(rentalType: "with_driver" | "without_driver"): string {
  return rentalType === "with_driver" ? "With Driver" : "Without Driver";
}

function getRentalRateLabel(ctx: WhatsAppBookingContext): string {
  if (ctx.pricingModel === "per_km") {
    return ctx.perKmRate && ctx.perKmRate > 0
      ? `${formatINR(ctx.perKmRate)} / KM`
      : "Per KM (pending rate)";
  }
  return ctx.dailyRate && ctx.dailyRate > 0
    ? `${formatINR(ctx.dailyRate)} / day`
    : "Daily rate";
}

function getEstimatedDistanceLabel(ctx: WhatsAppBookingContext): string {
  if (ctx.pricingModel === "per_km" && ctx.estimatedKm && ctx.estimatedKm > 0) {
    return `${ctx.estimatedKm} KM`;
  }
  return "N/A";
}

function getStatusLabel(status: string): string {
  return BOOKING_STATUS_LABELS[status] ?? status;
}

function sanitizeTemplateParam(value: string): string {
  // Meta Cloud API rejects newlines, tabs, and >4 consecutive spaces in template body params
  return value.replace(/[\r\n\t]+/g, " ").replace(/ {2,}/g, " ").trim() || "—";
}

/**
 * Exact admin notification message format for new booking requests.
 * Used directly in `WHATSAPP_MESSAGE_MODE=text` and mirrors the recommended Meta template body.
 */
export function buildWhatsAppMessageText(
  eventType: WhatsAppEventType,
  role: WhatsAppRecipientRole,
  ctx: WhatsAppBookingContext
): string {
  const pickup = formatDate(ctx.pickupDate);
  const ret = formatDate(ctx.returnDate);
  const rentalType = getRentalTypeLabel(ctx.rentalType);
  const rentalRate = getRentalRateLabel(ctx);
  const estDistance = getEstimatedDistanceLabel(ctx);
  const total = formatINR(ctx.totalAmount);
  const status = getStatusLabel(ctx.bookingStatus);

  if (eventType === "booking_created" && role === "admin") {
    return [
      "🚗 NEW BOOKING – OGPANOOR RENTALS",
      "",
      "📋 Booking Details",
      "",
      `- Booking ID: ${ctx.bookingRef}`,
      `- Customer Name: ${ctx.customerName}`,
      `- Customer Mobile: ${ctx.customerPhone}`,
      `- Vehicle Name: ${ctx.carName}`,
      `- Seating Capacity: ${ctx.seatingCapacity} Seater`,
      `- Rental Type: ${rentalType}`,
      `- Pickup Date: ${pickup}`,
      `- Return Date: ${ret}`,
      `- Estimated Distance (KM): ${estDistance}`,
      `- Rental Rate: ${rentalRate}`,
      `- Estimated Total Amount: ${total}`,
      `- Booking Status: ${status}`,
    ].join("\n");
  }

  if (eventType === "booking_confirmed") {
    return [
      "✅ BOOKING CONFIRMED – OGPANOOR RENTALS",
      "",
      `Hello ${ctx.customerName}, your booking has been confirmed.`,
      "",
      `- Booking ID: ${ctx.bookingRef}`,
      `- Vehicle Name: ${ctx.carName} (${ctx.seatingCapacity} Seater)`,
      `- Rental Type: ${rentalType}`,
      `- Pickup Date: ${pickup}`,
      `- Return Date: ${ret}`,
      `- Rental Rate: ${rentalRate}`,
      `- Estimated Total Amount: ${total}`,
      "",
      ctx.rentalType === "without_driver"
        ? "Please bring your original valid driving license at pickup."
        : "Our team will share driver details before pickup.",
    ].join("\n");
  }

  return [
    "❌ BOOKING CANCELLED – OGPANOOR RENTALS",
    "",
    `Hello ${ctx.customerName}, your booking ${ctx.bookingRef} for ${ctx.carName} (${pickup} to ${ret}) has been cancelled.`,
    "",
    "If you have any questions or would like to rebook, please contact OGPANOOR RENTALS.",
  ].join("\n");
}

function buildTemplatePayload(
  eventType: WhatsAppEventType,
  role: WhatsAppRecipientRole,
  ctx: WhatsAppBookingContext
): { templateName: string | undefined; params: string[] } {
  const pickup = formatDate(ctx.pickupDate);
  const ret = formatDate(ctx.returnDate);
  const rentalType = getRentalTypeLabel(ctx.rentalType);
  const rentalRate = getRentalRateLabel(ctx);
  const estDistance = getEstimatedDistanceLabel(ctx);
  const total = formatINR(ctx.totalAmount);
  const status = getStatusLabel(ctx.bookingStatus);

  if (eventType === "booking_created" && role === "admin") {
    return {
      templateName: process.env.WHATSAPP_TEMPLATE_ADMIN_NEW_BOOKING?.trim(),
      params: [
        ctx.bookingRef,
        ctx.customerName,
        ctx.customerPhone,
        ctx.carName,
        `${ctx.seatingCapacity} Seater`,
        rentalType,
        pickup,
        ret,
        estDistance,
        rentalRate,
        total,
        status,
      ].map(sanitizeTemplateParam),
    };
  }

  if (eventType === "booking_confirmed") {
    return {
      templateName: process.env.WHATSAPP_TEMPLATE_BOOKING_CONFIRMED?.trim(),
      params: [
        ctx.customerName,
        ctx.bookingRef,
        ctx.carName,
        rentalType,
        pickup,
        ret,
        total,
      ].map(sanitizeTemplateParam),
    };
  }

  return {
    templateName: process.env.WHATSAPP_TEMPLATE_BOOKING_CANCELLED?.trim(),
    params: [ctx.customerName, ctx.bookingRef, ctx.carName, pickup, ret].map(
      sanitizeTemplateParam
    ),
  };
}

function getApiVersion(): string {
  const raw = process.env.WHATSAPP_API_VERSION?.trim() || "v21.0";
  return /^v\d+\.\d+$/.test(raw) ? raw : "v21.0";
}

function sanitizeProviderError(raw: string): string {
  // Never risk echoing tokens or secrets into database logs
  return raw.replace(/Bearer\s+[A-Za-z0-9._-]+/gi, "Bearer [REDACTED]").slice(0, 400);
}

interface DispatchResult {
  messageId: string;
}

async function dispatchToWhatsAppCloudApi(
  recipientWaNumber: string,
  eventType: WhatsAppEventType,
  role: WhatsAppRecipientRole,
  ctx: WhatsAppBookingContext
): Promise<DispatchResult> {
  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN?.trim();
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim();
  if (!accessToken || !phoneNumberId) {
    throw new Error(
      "Missing WHATSAPP_ACCESS_TOKEN or WHATSAPP_PHONE_NUMBER_ID."
    );
  }

  const mode =
    process.env.WHATSAPP_MESSAGE_MODE?.trim().toLowerCase() === "text"
      ? "text"
      : "template";

  let payload: Record<string, unknown>;

  if (mode === "text") {
    payload = {
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to: recipientWaNumber,
      type: "text",
      text: {
        preview_url: false,
        body: buildWhatsAppMessageText(eventType, role, ctx),
      },
    };
  } else {
    const { templateName, params } = buildTemplatePayload(eventType, role, ctx);
    if (!templateName) {
      throw new Error(
        `Missing approved Meta template env var for ${eventType} (${role}).`
      );
    }
    const languageCode = process.env.WHATSAPP_TEMPLATE_LANGUAGE?.trim() || "en";
    payload = {
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to: recipientWaNumber,
      type: "template",
      template: {
        name: templateName,
        language: { code: languageCode },
        components: [
          {
            type: "body",
            parameters: params.map((text) => ({ type: "text", text })),
          },
        ],
      },
    };
  }

  const apiVersion = getApiVersion();
  const endpoint = `https://graph.facebook.com/${apiVersion}/${encodeURIComponent(phoneNumberId)}/messages`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 6000);

  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    const json = (await res.json().catch(() => null)) as
      | {
          messages?: { id?: string }[];
          error?: { message?: string; code?: number; error_subcode?: number };
        }
      | null;

    if (!res.ok) {
      const apiDetail = json?.error?.message
        ? `${json.error.message}${json.error.code ? ` (code ${json.error.code})` : ""}`
        : `HTTP ${res.status}`;
      throw new Error(`Meta Cloud API error: ${apiDetail}`);
    }

    const messageId = json?.messages?.[0]?.id?.trim();
    if (!messageId) {
      throw new Error(
        "Meta Cloud API returned 200 without a message ID; delivery cannot be confirmed."
      );
    }

    return { messageId };
  } finally {
    clearTimeout(timeout);
  }
}

async function sendSingleWhatsApp(
  eventType: WhatsAppEventType,
  role: WhatsAppRecipientRole,
  rawRecipientPhone: string | undefined,
  ctx: WhatsAppBookingContext
): Promise<void> {
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) return;

  const supabase = createServiceRoleClient();
  const idempotencyKey = `wa:${ctx.bookingId}:${eventType}:${role}`;
  const enabled = process.env.WHATSAPP_ENABLED === "true";

  const trimmedPhone = rawRecipientPhone?.trim() || "";
  const normalizedPhone = trimmedPhone
    ? normalizeWhatsAppPhone(trimmedPhone)
    : null;

  let skipReason: string | null = null;
  if (!enabled) {
    skipReason =
      "WHATSAPP_ENABLED is false — configure WhatsApp Business Cloud API credentials in env vars.";
  } else if (!normalizedPhone) {
    skipReason =
      role === "admin"
        ? "ADMIN_WHATSAPP_NUMBER is missing or invalid in server environment variables."
        : "Customer mobile number is invalid for WhatsApp delivery.";
  } else if (
    !process.env.WHATSAPP_ACCESS_TOKEN?.trim() ||
    !process.env.WHATSAPP_PHONE_NUMBER_ID?.trim()
  ) {
    skipReason =
      "Missing WHATSAPP_ACCESS_TOKEN or WHATSAPP_PHONE_NUMBER_ID in server environment variables.";
  }

  // Claim idempotency slot FIRST — UNIQUE constraint guarantees zero duplicate sends per booking event
  const { data: logRow, error: claimError } = await supabase
    .from("notification_logs")
    .insert({
      booking_id: ctx.bookingId,
      event_type: eventType,
      recipient_role: role,
      recipient_phone: normalizedPhone ?? (trimmedPhone || "unconfigured"),
      channel: "whatsapp",
      provider: enabled ? "whatsapp_cloud" : "none",
      status: skipReason ? "skipped" : "pending",
      error_message: skipReason,
      idempotency_key: idempotencyKey,
    })
    .select("id")
    .single();

  // Duplicate event (23505) or log failure — exit silently without throwing
  if (claimError || !logRow || skipReason || !normalizedPhone) {
    return;
  }

  try {
    const result = await dispatchToWhatsAppCloudApi(
      normalizedPhone,
      eventType,
      role,
      ctx
    );

    // Record as 'accepted' — NOT 'delivered' — until Meta webhook confirms delivery!
    await supabase
      .from("notification_logs")
      .update({
        status: "accepted",
        provider_message_id: result.messageId,
        error_message: null,
      })
      .eq("id", logRow.id);
  } catch (err) {
    const msg =
      err instanceof Error ? err.message : "Unknown WhatsApp API error";
    await supabase
      .from("notification_logs")
      .update({
        status: "failed",
        error_message: sanitizeProviderError(msg),
      })
      .eq("id", logRow.id);
  }
}

/**
 * Triggers official Meta WhatsApp Business Cloud API notifications:
 * - booking_created  -> admin ONLY (new booking alert)
 * - booking_confirmed -> customer ONLY (booking confirmation)
 * - booking_cancelled -> customer ONLY (booking cancellation)
 *
 * Always non-fatal: API failures are logged in notification_logs and NEVER break bookings.
 */
export async function sendBookingWhatsAppNotifications(
  eventType: WhatsAppEventType,
  ctx: WhatsAppBookingContext
): Promise<void> {
  try {
    if (eventType === "booking_created") {
      await sendSingleWhatsApp(
        eventType,
        "admin",
        process.env.ADMIN_WHATSAPP_NUMBER,
        ctx
      );
      return;
    }

    await sendSingleWhatsApp(eventType, "customer", ctx.customerPhone, ctx);
  } catch {
    // Safety net: WhatsApp errors must never roll back or block bookings
  }
}
