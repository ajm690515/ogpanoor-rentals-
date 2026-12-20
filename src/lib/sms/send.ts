import "server-only";
import { createServiceRoleClient } from "@/lib/supabase/admin";
import { formatDate, formatINR } from "@/lib/utils/format";

export type SmsEventType =
  | "booking_created"
  | "booking_confirmed"
  | "booking_cancelled"
  | "booking_completed";

export type SmsRecipientRole = "admin" | "customer";

export interface SmsBookingContext {
  bookingId: string;
  bookingRef: string;
  customerName: string;
  customerPhone: string;
  carName: string;
  pickupDate: string;
  returnDate: string;
  totalAmount: number;
}

function buildSmsText(
  eventType: SmsEventType,
  role: SmsRecipientRole,
  ctx: SmsBookingContext
): string {
  const dates = `${formatDate(ctx.pickupDate)} to ${formatDate(ctx.returnDate)}`;
  if (eventType === "booking_created" && role === "admin") {
    return `OGPANOOR RENTALS: New booking ${ctx.bookingRef} from ${ctx.customerName} (${ctx.customerPhone}) for ${ctx.carName}, ${dates}. Total ${formatINR(ctx.totalAmount)}. Review in admin portal.`;
  }
  if (eventType === "booking_created") {
    return `OGPANOOR RENTALS: Request ${ctx.bookingRef} received for ${ctx.carName} (${dates}). Pending admin confirmation. Payment is cash only.`;
  }
  if (eventType === "booking_confirmed") {
    return `OGPANOOR RENTALS: Your booking ${ctx.bookingRef} for ${ctx.carName} (${dates}) is CONFIRMED. Total ${formatINR(ctx.totalAmount)} (cash). Bring original driving license.`;
  }
  if (eventType === "booking_cancelled") {
    return `OGPANOOR RENTALS: Your booking ${ctx.bookingRef} for ${ctx.carName} (${dates}) has been cancelled. Contact us if you need help.`;
  }
  return `OGPANOOR RENTALS: Thank you for renting ${ctx.carName} (${ctx.bookingRef}). We hope to serve you again!`;
}

function getMsg91TemplateId(eventType: SmsEventType): string | undefined {
  switch (eventType) {
    case "booking_created":
      return process.env.MSG91_TEMPLATE_BOOKING_CREATED;
    case "booking_confirmed":
      return process.env.MSG91_TEMPLATE_BOOKING_CONFIRMED;
    case "booking_cancelled":
      return process.env.MSG91_TEMPLATE_BOOKING_CANCELLED;
    case "booking_completed":
      return process.env.MSG91_TEMPLATE_BOOKING_COMPLETED;
  }
}

async function dispatchToProvider(
  provider: string,
  phone: string,
  message: string,
  eventType: SmsEventType,
  ctx: SmsBookingContext
): Promise<{ messageId?: string }> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);

  try {
    const cleanPhone = phone.replace(/[^\d+]/g, "");

    if (provider === "twilio") {
      const sid = process.env.TWILIO_ACCOUNT_SID;
      const token = process.env.TWILIO_AUTH_TOKEN;
      const from = process.env.TWILIO_FROM_NUMBER;
      if (!sid || !token || !from) {
        throw new Error("Missing TWILIO_ACCOUNT_SID / TWILIO_AUTH_TOKEN / TWILIO_FROM_NUMBER.");
      }

      const body = new URLSearchParams({
        To: cleanPhone,
        From: from,
        Body: message,
      });
      const auth = Buffer.from(`${sid}:${token}`).toString("base64");
      const res = await fetch(
        `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(sid)}/Messages.json`,
        {
          method: "POST",
          headers: {
            Authorization: `Basic ${auth}`,
            "Content-Type": "application/x-www-form-urlencoded",
          },
          body: body.toString(),
          signal: controller.signal,
        }
      );

      if (!res.ok) {
        throw new Error(`Twilio HTTP ${res.status}`);
      }
      const json = (await res.json()) as { sid?: string };
      return { messageId: json.sid };
    }

    if (provider === "msg91") {
      const authKey = process.env.MSG91_AUTH_KEY;
      const templateId = getMsg91TemplateId(eventType);
      if (!authKey || !templateId) {
        throw new Error(`Missing MSG91_AUTH_KEY or template ID for ${eventType}.`);
      }

      const digits = cleanPhone.replace(/\D/g, "");
      const res = await fetch("https://control.msg91.com/api/v5/flow/", {
        method: "POST",
        headers: {
          authkey: authKey,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          template_id: templateId,
          sender: process.env.MSG91_SENDER_ID || "OGPNOR",
          recipients: [
            {
              mobiles: digits,
              ref: ctx.bookingRef,
              name: ctx.customerName,
              car: ctx.carName,
              pickup: ctx.pickupDate,
              return_date: ctx.returnDate,
              amount: String(ctx.totalAmount),
            },
          ],
        }),
        signal: controller.signal,
      });

      if (!res.ok) {
        throw new Error(`MSG91 HTTP ${res.status}`);
      }
      const json = (await res.json()) as { request_id?: string };
      return { messageId: json.request_id };
    }

    if (provider === "webhook") {
      const url = process.env.SMS_WEBHOOK_URL;
      if (!url) {
        throw new Error("Missing SMS_WEBHOOK_URL.");
      }

      const res = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(process.env.SMS_WEBHOOK_TOKEN
            ? { Authorization: `Bearer ${process.env.SMS_WEBHOOK_TOKEN}` }
            : {}),
        },
        body: JSON.stringify({
          eventType,
          to: cleanPhone,
          message,
          bookingRef: ctx.bookingRef,
        }),
        signal: controller.signal,
      });

      if (!res.ok) {
        throw new Error(`Webhook HTTP ${res.status}`);
      }
      return {};
    }

    throw new Error(`Unsupported SMS_PROVIDER: "${provider}".`);
  } finally {
    clearTimeout(timeout);
  }
}

async function sendSingleSms(
  eventType: SmsEventType,
  role: SmsRecipientRole,
  recipientPhone: string,
  ctx: SmsBookingContext
): Promise<void> {
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) return;

  const supabase = createServiceRoleClient();
  const idempotencyKey = `${ctx.bookingId}:${eventType}:${role}`;
  const enabled = process.env.SMS_ENABLED === "true";
  const provider = enabled ? (process.env.SMS_PROVIDER ?? "none") : "none";

  // Claim idempotency slot first — UNIQUE constraint guarantees zero duplicate sends
  const { data: logRow, error: claimError } = await supabase
    .from("notification_logs")
    .insert({
      booking_id: ctx.bookingId,
      event_type: eventType,
      recipient_role: role,
      recipient_phone: recipientPhone,
      provider,
      status: enabled ? "pending" : "skipped",
      error_message: enabled
        ? null
        : "SMS_ENABLED is false — configure provider credentials in env vars.",
      idempotency_key: idempotencyKey,
    })
    .select("id")
    .single();

  // Duplicate event (23505) or log failure — never throw / never lose booking
  if (claimError || !logRow) {
    return;
  }

  if (!enabled) {
    return;
  }

  try {
    const message = buildSmsText(eventType, role, ctx);
    const result = await dispatchToProvider(
      provider,
      recipientPhone,
      message,
      eventType,
      ctx
    );

    await supabase
      .from("notification_logs")
      .update({
        status: "sent",
        provider_message_id: result.messageId ?? null,
        sent_at: new Date().toISOString(),
        error_message: null,
      })
      .eq("id", logRow.id);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Unknown SMS error";
    await supabase
      .from("notification_logs")
      .update({
        status: "failed",
        error_message: msg.slice(0, 400),
      })
      .eq("id", logRow.id);
  }
}

/**
 * Triggers SMS notifications for booking lifecycle events.
 * Always catches provider errors so SMS failures NEVER roll back or lose bookings.
 */
export async function sendBookingSmsNotifications(
  eventType: SmsEventType,
  ctx: SmsBookingContext
): Promise<void> {
  try {
    if (eventType === "booking_completed" && process.env.SMS_SEND_COMPLETED !== "true") {
      return;
    }

    const tasks: Promise<void>[] = [];

    if (eventType === "booking_created") {
      tasks.push(sendSingleSms(eventType, "customer", ctx.customerPhone, ctx));
      const adminPhone = process.env.ADMIN_NOTIFICATION_PHONE?.trim();
      if (adminPhone) {
        tasks.push(sendSingleSms(eventType, "admin", adminPhone, ctx));
      }
    } else {
      tasks.push(sendSingleSms(eventType, "customer", ctx.customerPhone, ctx));
    }

    await Promise.allSettled(tasks);
  } catch {
    // Safety net: SMS must never break booking flows
  }
}
