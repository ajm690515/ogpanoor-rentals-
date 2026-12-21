import { NextResponse, type NextRequest } from "next/server";
import { createServiceRoleClient } from "@/lib/supabase/admin";
import { verifyRazorpayWebhookSignature } from "@/lib/payments/razorpay";
import { getTodayIST } from "@/lib/utils/format";
import { sendBookingWhatsAppNotifications } from "@/lib/whatsapp/send";
import { sendBookingSmsNotifications } from "@/lib/sms/send";

interface RazorpayWebhookPayload {
  event?: string;
  payload?: {
    payment?: {
      entity?: {
        id?: string;
        amount?: number;
        currency?: string;
        status?: string;
        error_description?: string;
        notes?: {
          booking_ref?: string;
          payment_reference?: string;
        };
      };
    };
    qr_code?: {
      entity?: {
        id?: string;
        payment_amount?: number;
        notes?: {
          booking_ref?: string;
          payment_reference?: string;
        };
      };
    };
    refund?: {
      entity?: {
        id?: string;
        payment_id?: string;
      };
    };
  };
}

/**
 * Authoritative server-side Razorpay webhook handler.
 * - Verifies HMAC-SHA256 `x-razorpay-signature` against raw body (fails closed).
 * - Deduplicates via `payment_webhook_events` primary key.
 * - Validates exact amount & currency against `booking_payment_attempts`.
 * - Records verified advance payment idempotently in `cash_payments`.
 * - Confirms booking ONLY after verified payment succeeds (re-checking overlap).
 */
export async function POST(request: NextRequest) {
  if (!process.env.RAZORPAY_WEBHOOK_SECRET?.trim()) {
    return NextResponse.json(
      { error: "Razorpay webhook secret not configured." },
      { status: 503 }
    );
  }
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return NextResponse.json(
      { error: "Database service key not configured." },
      { status: 503 }
    );
  }

  const rawBody = await request.text();
  const signature = request.headers.get("x-razorpay-signature");

  if (!verifyRazorpayWebhookSignature(rawBody, signature)) {
    return NextResponse.json({ error: "Invalid webhook signature." }, { status: 401 });
  }

  let body: RazorpayWebhookPayload;
  try {
    body = JSON.parse(rawBody) as RazorpayWebhookPayload;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const eventType = body.event?.trim() || "unknown";
  const eventId =
    request.headers.get("x-razorpay-event-id")?.trim() ||
    `${eventType}:${body.payload?.payment?.entity?.id ?? body.payload?.qr_code?.entity?.id ?? body.payload?.refund?.entity?.id ?? Date.now()}`;

  const supabase = createServiceRoleClient();

  // Deduplicate webhook delivery — exit 200 cleanly on replays
  const { error: eventInsertError } = await supabase
    .from("payment_webhook_events")
    .insert({
      event_id: eventId,
      gateway: "razorpay",
      event_type: eventType,
      status: "received",
    });

  if (eventInsertError?.code === "23505") {
    return NextResponse.json({ received: true, duplicate: true });
  }

  try {
    const paymentEntity = body.payload?.payment?.entity;
    const qrEntity = body.payload?.qr_code?.entity;
    const refundEntity = body.payload?.refund?.entity;

    const paymentRef =
      qrEntity?.notes?.payment_reference ??
      paymentEntity?.notes?.payment_reference ??
      null;
    const qrId = qrEntity?.id ?? null;
    const paymentId = paymentEntity?.id ?? refundEntity?.payment_id ?? null;

    // 1. Handle Refund Confirmation
    if (eventType === "refund.processed" && paymentId) {
      const { data: attempt } = await supabase
        .from("booking_payment_attempts")
        .select("id, booking_id")
        .eq("gateway_payment_id", paymentId)
        .maybeSingle();

      if (attempt) {
        await supabase
          .from("booking_payment_attempts")
          .update({ status: "refunded" })
          .eq("id", attempt.id);
        await supabase
          .from("bookings")
          .update({ advance_payment_status: "refunded" })
          .eq("id", attempt.booking_id);
      }

      await supabase
        .from("payment_webhook_events")
        .update({ status: "processed", processed_at: new Date().toISOString() })
        .eq("event_id", eventId);

      return NextResponse.json({ received: true });
    }

    // 2. Locate matching payment attempt
    let attemptQuery = supabase
      .from("booking_payment_attempts")
      .select(
        "id, booking_id, payment_reference, amount, currency, status, gateway_payment_id"
      );

    if (qrId) {
      attemptQuery = attemptQuery.eq("gateway_qr_id", qrId);
    } else if (paymentRef) {
      attemptQuery = attemptQuery.eq("payment_reference", paymentRef);
    } else if (paymentId) {
      attemptQuery = attemptQuery.eq("gateway_payment_id", paymentId);
    } else {
      await supabase
        .from("payment_webhook_events")
        .update({ status: "ignored", processed_at: new Date().toISOString() })
        .eq("event_id", eventId);
      return NextResponse.json({ received: true, ignored: true });
    }

    const { data: attempt } = await attemptQuery.maybeSingle();
    if (!attempt) {
      await supabase
        .from("payment_webhook_events")
        .update({
          status: "ignored",
          error_message: "No matching booking_payment_attempts row found.",
          processed_at: new Date().toISOString(),
        })
        .eq("event_id", eventId);
      return NextResponse.json({ received: true, ignored: true });
    }

    // 3. Handle Failure Event
    if (eventType === "payment.failed") {
      if (attempt.status !== "advance_paid") {
        await supabase
          .from("booking_payment_attempts")
          .update({
            status: "payment_failed",
            gateway_payment_id: paymentId ?? attempt.gateway_payment_id,
            failure_reason:
              paymentEntity?.error_description?.slice(0, 300) ??
              "Payment failed at gateway.",
          })
          .eq("id", attempt.id);

        await supabase
          .from("bookings")
          .update({ advance_payment_status: "payment_failed" })
          .eq("id", attempt.booking_id)
          .neq("advance_payment_status", "advance_paid");
      }

      await supabase
        .from("payment_webhook_events")
        .update({ status: "processed", processed_at: new Date().toISOString() })
        .eq("event_id", eventId);
      return NextResponse.json({ received: true });
    }

    // 4. Handle Verified Payment Success (`qr_code.credited` or `payment.captured`)
    if (eventType === "qr_code.credited" || eventType === "payment.captured") {
      // Idempotency guard: already paid
      if (attempt.status === "advance_paid") {
        await supabase
          .from("payment_webhook_events")
          .update({ status: "processed", processed_at: new Date().toISOString() })
          .eq("event_id", eventId);
        return NextResponse.json({ received: true, alreadyPaid: true });
      }

      // Strictly verify currency and EXACT amount in paise!
      const expectedPaise = Math.round(Number(attempt.amount) * 100);
      const actualPaise = paymentEntity?.amount ?? qrEntity?.payment_amount ?? 0;
      const actualCurrency = paymentEntity?.currency ?? "INR";

      if (actualCurrency !== "INR" || actualPaise !== expectedPaise) {
        const msg = `Amount/currency mismatch: expected ${expectedPaise} INR paise, got ${actualPaise} ${actualCurrency}.`;
        await supabase
          .from("booking_payment_attempts")
          .update({
            status: "pending_verification",
            gateway_payment_id: paymentId,
            failure_reason: msg,
          })
          .eq("id", attempt.id);

        await supabase
          .from("bookings")
          .update({ advance_payment_status: "pending_verification" })
          .eq("id", attempt.booking_id);

        await supabase
          .from("payment_webhook_events")
          .update({
            status: "failed",
            error_message: msg,
            processed_at: new Date().toISOString(),
          })
          .eq("event_id", eventId);
        return NextResponse.json({ received: true, mismatch: true });
      }

      // Mark attempt verified & paid
      const nowIso = new Date().toISOString();
      await supabase
        .from("booking_payment_attempts")
        .update({
          status: "advance_paid",
          gateway_payment_id: paymentId,
          verified_at: nowIso,
          failure_reason: null,
        })
        .eq("id", attempt.id);

      // Load booking for confirmation + ledger + notifications
      const { data: booking } = await supabase
        .from("bookings")
        .select(
          `
          id,
          booking_ref,
          booking_status,
          pickup_date,
          return_date,
          rental_type,
          pricing_model,
          estimated_km,
          daily_rate_snapshot,
          per_km_rate_snapshot,
          total_amount,
          cars ( name, seats ),
          customers ( full_name, phone )
        `
        )
        .eq("id", attempt.booking_id)
        .maybeSingle();

      // Insert idempotent verified payment entry in cash_payments (uses active owner profile for FK)
      const { data: ownerProfile } = await supabase
        .from("admin_profiles")
        .select("id")
        .eq("is_active", true)
        .order("role", { ascending: true })
        .limit(1)
        .maybeSingle();

      if (ownerProfile && paymentId) {
        await supabase.from("cash_payments").insert({
          booking_id: attempt.booking_id,
          amount: Number(attempt.amount),
          payment_type: "advance",
          receipt_number: attempt.payment_reference,
          paid_at: getTodayIST(),
          notes: `Verified Razorpay Dynamic UPI QR (${paymentId})`,
          recorded_by: ownerProfile.id,
          idempotency_key: `rzp-pay-${paymentId}`,
        });
      }

      // Promote awaiting_payment/pending booking -> confirmed (DB GiST lock guarantees zero overlaps!)
      if (booking) {
        const canAutoConfirm =
          booking.booking_status === "awaiting_payment" ||
          booking.booking_status === "pending";

        if (canAutoConfirm) {
          const { error: confirmErr } = await supabase
            .from("bookings")
            .update({
              booking_status: "confirmed",
              advance_payment_status: "advance_paid",
              advance_verification_status: "verified",
              advance_verified_at: nowIso,
              confirmed_at: nowIso,
              hold_expires_at: null,
            })
            .eq("id", booking.id);

          if (confirmErr?.code === "23P01") {
            // Extreme edge case: conflict after expiry -> flag for manual admin refund/resolution
            await supabase
              .from("bookings")
              .update({
                advance_payment_status: "pending_verification",
                admin_notes:
                  `URGENT: Verified Razorpay payment ${paymentId ?? attempt.payment_reference} received after hold conflict. Issue refund or reassign vehicle.`,
              })
              .eq("id", booking.id);
          } else if (!confirmErr) {
            const car = booking.cars as { name: string; seats: number } | null;
            const customer = booking.customers as {
              full_name: string;
              phone: string;
            } | null;

            if (customer?.phone) {
              await Promise.allSettled([
                sendBookingWhatsAppNotifications("booking_confirmed", {
                  bookingId: booking.id,
                  bookingRef: booking.booking_ref,
                  customerName: customer.full_name,
                  customerPhone: customer.phone,
                  carName: car?.name ?? "Rental Car",
                  seatingCapacity: car?.seats ?? 5,
                  rentalType:
                    booking.rental_type === "with_driver"
                      ? "with_driver"
                      : "without_driver",
                  pricingModel:
                    booking.pricing_model === "per_km" ? "per_km" : "daily_rate",
                  pickupDate: booking.pickup_date,
                  returnDate: booking.return_date,
                  estimatedKm:
                    booking.estimated_km !== null
                      ? Number(booking.estimated_km)
                      : null,
                  dailyRate:
                    booking.daily_rate_snapshot !== null
                      ? Number(booking.daily_rate_snapshot)
                      : null,
                  perKmRate:
                    booking.per_km_rate_snapshot !== null
                      ? Number(booking.per_km_rate_snapshot)
                      : null,
                  totalAmount: Number(booking.total_amount),
                  bookingStatus: "confirmed",
                }),
                sendBookingSmsNotifications("booking_confirmed", {
                  bookingId: booking.id,
                  bookingRef: booking.booking_ref,
                  customerName: customer.full_name,
                  customerPhone: customer.phone,
                  carName: car?.name ?? "Rental Car",
                  pickupDate: booking.pickup_date,
                  returnDate: booking.return_date,
                  totalAmount: Number(booking.total_amount),
                }),
              ]);
            }
          }
        } else {
          await supabase
            .from("bookings")
            .update({
              advance_payment_status: "advance_paid",
              advance_verification_status: "verified",
              advance_verified_at: nowIso,
            })
            .eq("id", booking.id);
        }
      }

      await supabase
        .from("payment_webhook_events")
        .update({ status: "processed", processed_at: new Date().toISOString() })
        .eq("event_id", eventId);

      return NextResponse.json({ received: true, confirmed: true });
    }

    await supabase
      .from("payment_webhook_events")
      .update({ status: "ignored", processed_at: new Date().toISOString() })
      .eq("event_id", eventId);
    return NextResponse.json({ received: true, ignored: true });
  } catch (err) {
    const message =
      err instanceof Error ? err.message.slice(0, 350) : "Webhook processing error";
    await supabase
      .from("payment_webhook_events")
      .update({
        status: "failed",
        error_message: message,
        processed_at: new Date().toISOString(),
      })
      .eq("event_id", eventId);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
