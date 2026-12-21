"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { BookingStatus } from "@/types/domain";
import { requireAdmin } from "@/lib/auth/require-admin";
import { createClient } from "@/lib/supabase/server";
import { logAdminAction } from "@/lib/audit";
import { calculateRentalDays, getTodayIST } from "@/lib/utils/format";
import { rangesOverlapHalfOpen } from "@/lib/validation/booking";
import {
  sendBookingSmsNotifications,
  type SmsEventType,
} from "@/lib/sms/send";
import { sendBookingWhatsAppNotifications } from "@/lib/whatsapp/send";

const uuidSchema = z.string().uuid("Invalid booking ID.");

const ALLOWED_TRANSITIONS: Record<BookingStatus, BookingStatus[]> = {
  pending: ["confirmed", "rejected", "cancelled"],
  awaiting_payment: ["confirmed", "cancelled"],
  confirmed: ["active", "completed", "cancelled"],
  active: ["completed"],
  completed: [],
  rejected: [],
  cancelled: [],
  expired: [],
};

const statusSchema = z.enum([
  "pending",
  "awaiting_payment",
  "confirmed",
  "active",
  "completed",
  "rejected",
  "cancelled",
  "expired",
]);

const editBookingSchema = z
  .object({
    carId: z.string().uuid("Select a valid vehicle."),
    pickupDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid pickup date."),
    returnDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid return date."),
    pickupLocation: z
      .string()
      .trim()
      .max(140)
      .optional()
      .transform((v) => (v && v.length > 0 ? v : null)),
    customerNotes: z
      .string()
      .trim()
      .max(500)
      .optional()
      .transform((v) => (v && v.length > 0 ? v : null)),
    adminNotes: z
      .string()
      .trim()
      .max(1000)
      .optional()
      .transform((v) => (v && v.length > 0 ? v : null)),
    discountAmount: z.coerce
      .number()
      .min(0, "Discount cannot be negative.")
      .max(500000, "Discount exceeds limit."),
  })
  .refine((d) => d.returnDate > d.pickupDate, {
    path: ["returnDate"],
    message: "Return date must be after pickup date.",
  });

export interface BookingActionResult {
  error?: string;
  success?: string;
}

/**
 * Transitions booking_status ONLY. payment_status is NEVER mutated here
 * (cash payment tracking stays strictly separate via cash_payments ledger).
 */
export async function updateBookingStatus(
  bookingId: string,
  nextStatus: BookingStatus
): Promise<BookingActionResult> {
  const admin = await requireAdmin();

  const idCheck = uuidSchema.safeParse(bookingId);
  const statusCheck = statusSchema.safeParse(nextStatus);
  if (!idCheck.success || !statusCheck.success) {
    return { error: "Invalid booking status transition request." };
  }

  const supabase = await createClient();

  const { data: current, error: fetchError } = await supabase
    .from("bookings")
    .select(
      `
      id,
      booking_ref,
      booking_status,
      car_id,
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
    .eq("id", idCheck.data)
    .maybeSingle();

  if (fetchError || !current) {
    return { error: "Booking not found." };
  }

  const allowed = ALLOWED_TRANSITIONS[current.booking_status] ?? [];
  if (!allowed.includes(statusCheck.data)) {
    return {
      error: `Cannot change status from "${current.booking_status}" to "${statusCheck.data}".`,
    };
  }

  // Re-check vehicle maintenance/retired status before confirming or activating
  if (statusCheck.data === "confirmed" || statusCheck.data === "active") {
    const { data: car } = await supabase
      .from("cars")
      .select("status")
      .eq("id", current.car_id)
      .maybeSingle();

    if (!car || car.status !== "available") {
      return {
        error:
          "This vehicle is currently under maintenance or retired and cannot be confirmed or activated.",
      };
    }

    // Explicit server-side overlap check in addition to DB btree_gist constraint
    const { data: overlaps } = await supabase
      .from("bookings")
      .select("pickup_date, return_date, booking_ref")
      .eq("car_id", current.car_id)
      .neq("id", current.id)
      .in("booking_status", ["confirmed", "active"])
      .gt("return_date", current.pickup_date)
      .lt("pickup_date", current.return_date);

    const conflict = (overlaps ?? []).find((b) =>
      rangesOverlapHalfOpen(
        current.pickup_date,
        current.return_date,
        b.pickup_date,
        b.return_date
      )
    );
    if (conflict) {
      return {
        error: `Date conflict with booking ${conflict.booking_ref} (${conflict.pickup_date} → ${conflict.return_date}).`,
      };
    }
  }

  const updatePayload: {
    booking_status: BookingStatus;
    confirmed_by?: string;
    confirmed_at?: string;
  } = {
    booking_status: statusCheck.data,
  };

  if (statusCheck.data === "confirmed") {
    updatePayload.confirmed_by = admin.id;
    updatePayload.confirmed_at = new Date().toISOString();
  }

  const { error: updateError } = await supabase
    .from("bookings")
    .update(updatePayload)
    .eq("id", idCheck.data);

  if (updateError) {
    if (updateError.code === "23P01") {
      return {
        error:
          "Date conflict: this vehicle already has another confirmed or active booking overlapping these dates.",
      };
    }
    return { error: updateError.message };
  }

  // Trigger SMS & WhatsApp notifications for confirm/cancel/complete (never breaks booking update)
  let smsEvent: SmsEventType | null = null;
  if (statusCheck.data === "confirmed") smsEvent = "booking_confirmed";
  else if (statusCheck.data === "cancelled") smsEvent = "booking_cancelled";
  else if (statusCheck.data === "completed") smsEvent = "booking_completed";

  if (smsEvent) {
    const car = current.cars as { name: string; seats: number } | null;
    const customer = current.customers as {
      full_name: string;
      phone: string;
    } | null;
    if (customer?.phone) {
      const notifyTasks: Promise<void>[] = [
        sendBookingSmsNotifications(smsEvent, {
          bookingId: current.id,
          bookingRef: current.booking_ref,
          customerName: customer.full_name,
          customerPhone: customer.phone,
          carName: car?.name ?? "Rental Car",
          pickupDate: current.pickup_date,
          returnDate: current.return_date,
          totalAmount: Number(current.total_amount),
        }),
      ];

      if (smsEvent === "booking_confirmed" || smsEvent === "booking_cancelled") {
        notifyTasks.push(
          sendBookingWhatsAppNotifications(smsEvent, {
            bookingId: current.id,
            bookingRef: current.booking_ref,
            customerName: customer.full_name,
            customerPhone: customer.phone,
            carName: car?.name ?? "Rental Car",
            seatingCapacity: car?.seats ?? 5,
            rentalType:
              current.rental_type === "with_driver"
                ? "with_driver"
                : "without_driver",
            pricingModel:
              current.pricing_model === "per_km" ? "per_km" : "daily_rate",
            pickupDate: current.pickup_date,
            returnDate: current.return_date,
            estimatedKm:
              current.estimated_km !== null
                ? Number(current.estimated_km)
                : null,
            dailyRate:
              current.daily_rate_snapshot !== null
                ? Number(current.daily_rate_snapshot)
                : null,
            perKmRate:
              current.per_km_rate_snapshot !== null
                ? Number(current.per_km_rate_snapshot)
                : null,
            totalAmount: Number(current.total_amount),
            bookingStatus: statusCheck.data,
          })
        );
      }

      await Promise.allSettled(notifyTasks);
    }
  }

  revalidatePath("/");
  revalidatePath("/cars");
  revalidatePath("/cars/[slug]", "page");
  revalidatePath("/admin");
  revalidatePath("/admin/fleet");
  revalidatePath("/admin/calendar");
  revalidatePath("/admin/bookings");
  revalidatePath(`/admin/bookings/${idCheck.data}`);
  return {
    success: `Booking status updated to ${statusCheck.data}.`,
  };
}

/**
 * Full admin booking edit with server-side maintenance & double-booking checks.
 * Recalculates days & total_amount authoritatively; DB trigger 0003 resyncs payment_status.
 */
export async function editBookingDetails(
  bookingId: string,
  _prevState: BookingActionResult,
  formData: FormData
): Promise<BookingActionResult> {
  await requireAdmin();

  const idCheck = uuidSchema.safeParse(bookingId);
  if (!idCheck.success) return { error: "Invalid booking ID." };

  const parsed = editBookingSchema.safeParse({
    carId: formData.get("carId"),
    pickupDate: formData.get("pickupDate"),
    returnDate: formData.get("returnDate"),
    pickupLocation: formData.get("pickupLocation") ?? "",
    customerNotes: formData.get("customerNotes") ?? "",
    adminNotes: formData.get("adminNotes") ?? "",
    discountAmount: formData.get("discountAmount") ?? 0,
  });

  if (!parsed.success) {
    return {
      error:
        parsed.error.issues[0]?.message ?? "Please check the booking fields.",
    };
  }

  const input = parsed.data;
  const supabase = await createClient();

  const { data: current, error: fetchError } = await supabase
    .from("bookings")
    .select(
      "id, car_id, pickup_date, return_date, daily_rate_snapshot, pricing_model, estimated_km, per_km_rate_snapshot, booking_status"
    )
    .eq("id", idCheck.data)
    .maybeSingle();

  if (fetchError || !current) {
    return { error: "Booking not found." };
  }

  const carChanged = input.carId !== current.car_id;
  const datesChanged =
    input.pickupDate !== current.pickup_date ||
    input.returnDate !== current.return_date;
  const isActiveSlot =
    current.booking_status === "confirmed" ||
    current.booking_status === "active";

  // Verify selected vehicle exists; disallow moving active/pending/confirmed onto maintenance cars
  const { data: targetCar, error: carError } = await supabase
    .from("cars")
    .select("id, daily_rate, status")
    .eq("id", input.carId)
    .maybeSingle();

  if (carError || !targetCar) {
    return { error: "Selected vehicle not found." };
  }

  if (
    (carChanged || datesChanged) &&
    (current.booking_status === "pending" || isActiveSlot) &&
    targetCar.status !== "available"
  ) {
    return {
      error:
        "Selected vehicle is under maintenance or retired and cannot be assigned these dates.",
    };
  }

  // Re-check overlap when changing car or dates for confirmed/active bookings
  if (isActiveSlot && (carChanged || datesChanged)) {
    const { data: overlaps } = await supabase
      .from("bookings")
      .select("pickup_date, return_date, booking_ref")
      .eq("car_id", input.carId)
      .neq("id", current.id)
      .in("booking_status", ["confirmed", "active"])
      .gt("return_date", input.pickupDate)
      .lt("pickup_date", input.returnDate);

    const conflict = (overlaps ?? []).find((b) =>
      rangesOverlapHalfOpen(
        input.pickupDate,
        input.returnDate,
        b.pickup_date,
        b.return_date
      )
    );
    if (conflict) {
      return {
        error: `Date conflict with booking ${conflict.booking_ref} (${conflict.pickup_date} → ${conflict.return_date}).`,
      };
    }
  }

  const totalDays = calculateRentalDays(input.pickupDate, input.returnDate);
  if (totalDays <= 0) {
    return { error: "Return date must be after pickup date." };
  }

  // Keep locked rate snapshot when staying on the same car; adopt new car's rate if switched.
  // Preserve per_km pricing math for With Driver bookings!
  const isPerKm = current.pricing_model === "per_km";
  const dailyRateSnapshot = isPerKm
    ? current.daily_rate_snapshot
    : carChanged
      ? Number(targetCar.daily_rate)
      : Number(current.daily_rate_snapshot ?? targetCar.daily_rate);
  const baseAmount = isPerKm
    ? Number(
        (
          Number(current.estimated_km ?? 0) *
          Number(current.per_km_rate_snapshot ?? 0)
        ).toFixed(2)
      )
    : Number((Number(dailyRateSnapshot) * totalDays).toFixed(2));
  const discountAmount = Number(input.discountAmount.toFixed(2));

  if (discountAmount > baseAmount) {
    return {
      error: `Discount cannot exceed base rental amount (₹${baseAmount.toLocaleString("en-IN")}).`,
    };
  }

  const totalAmount = Number((baseAmount - discountAmount).toFixed(2));

  const { error: updateError } = await supabase
    .from("bookings")
    .update({
      car_id: input.carId,
      pickup_date: input.pickupDate,
      return_date: input.returnDate,
      total_days: totalDays,
      daily_rate_snapshot: dailyRateSnapshot,
      base_amount: baseAmount,
      discount_amount: discountAmount,
      total_amount: totalAmount,
      pickup_location: input.pickupLocation,
      customer_notes: input.customerNotes,
      admin_notes: input.adminNotes,
    })
    .eq("id", idCheck.data);

  if (updateError) {
    if (updateError.code === "23P01") {
      return {
        error:
          "Date conflict: this vehicle already has another confirmed or active booking overlapping these dates.",
      };
    }
    return { error: updateError.message };
  }

  revalidatePath("/");
  revalidatePath("/cars");
  revalidatePath("/cars/[slug]", "page");
  revalidatePath("/admin");
  revalidatePath("/admin/fleet");
  revalidatePath("/admin/calendar");
  revalidatePath("/admin/bookings");
  revalidatePath(`/admin/bookings/${idCheck.data}`);
  return { success: "Booking updated and availability verified." };
}

export async function updateBookingDiscountAndNotes(
  bookingId: string,
  _prevState: BookingActionResult,
  formData: FormData
): Promise<BookingActionResult> {
  await requireAdmin();

  const idCheck = uuidSchema.safeParse(bookingId);
  if (!idCheck.success) return { error: "Invalid booking ID." };

  const discountRaw = Number(formData.get("discountAmount") ?? 0);
  const adminNotes = String(formData.get("adminNotes") ?? "").trim().slice(0, 1000);

  if (Number.isNaN(discountRaw) || discountRaw < 0) {
    return { error: "Discount amount must be zero or greater." };
  }

  const supabase = await createClient();

  const { data: booking, error: fetchError } = await supabase
    .from("bookings")
    .select("base_amount")
    .eq("id", idCheck.data)
    .maybeSingle();

  if (fetchError || !booking) {
    return { error: "Booking not found." };
  }

  const baseAmount = Number(booking.base_amount);
  if (discountRaw > baseAmount) {
    return { error: "Discount cannot exceed the base rental amount." };
  }

  const totalAmount = Number((baseAmount - discountRaw).toFixed(2));

  const { error: updateError } = await supabase
    .from("bookings")
    .update({
      discount_amount: Number(discountRaw.toFixed(2)),
      total_amount: totalAmount,
      admin_notes: adminNotes || null,
    })
    .eq("id", idCheck.data);

  if (updateError) {
    return { error: updateError.message };
  }

  revalidatePath(`/admin/bookings/${idCheck.data}`);
  revalidatePath("/admin/bookings");
  return { success: "Booking notes and total updated." };
}

/**
 * Admin-only manual verification or rejection of a With Driver advance payment (UTR / proof).
 * Customer uploads NEVER mark payment_status as paid. Only when admin verifies (and optionally
 * records the advance in cash_payments) does payment_status update via the DB trigger.
 */
export async function verifyBookingAdvancePayment(
  bookingId: string,
  decision: "verified" | "rejected",
  recordInLedger: boolean
): Promise<BookingActionResult> {
  const admin = await requireAdmin();

  const idCheck = uuidSchema.safeParse(bookingId);
  if (!idCheck.success || (decision !== "verified" && decision !== "rejected")) {
    return { error: "Invalid advance verification request." };
  }

  const supabase = await createClient();

  const { data: booking, error: fetchError } = await supabase
    .from("bookings")
    .select(
      "id, booking_ref, advance_required_amount, advance_utr_number, advance_verification_status"
    )
    .eq("id", idCheck.data)
    .maybeSingle();

  if (fetchError || !booking) {
    return { error: "Booking not found." };
  }

  const { error: updateError } = await supabase
    .from("bookings")
    .update({
      advance_verification_status: decision,
      advance_payment_status:
        decision === "verified" ? "advance_paid" : "payment_failed",
      advance_verified_by: admin.id,
      advance_verified_at: new Date().toISOString(),
    })
    .eq("id", idCheck.data);

  if (updateError) {
    return { error: updateError.message };
  }

  // Optionally record the verified advance payment in the ledger (idempotent key avoids duplicates)
  if (
    decision === "verified" &&
    recordInLedger &&
    Number(booking.advance_required_amount) > 0
  ) {
    const idempotencyKey = `advance-verify-${booking.id}`;
    const { error: payError } = await supabase.from("cash_payments").insert({
      booking_id: booking.id,
      amount: Number(booking.advance_required_amount),
      payment_type: "advance",
      receipt_number: booking.advance_utr_number || null,
      paid_at: getTodayIST(),
      notes: "Verified With Driver UPI advance payment",
      recorded_by: admin.id,
      idempotency_key: idempotencyKey,
    });

    if (payError && payError.code !== "23505") {
      return {
        error: `Verification saved, but failed to log payment ledger entry: ${payError.message}`,
      };
    }
  }

  await logAdminAction({
    adminId: admin.id,
    action:
      decision === "verified"
        ? "advance_payment_verified"
        : "advance_payment_rejected",
    entityType: "booking",
    entityId: booking.id,
    details: {
      bookingRef: booking.booking_ref,
      amount: Number(booking.advance_required_amount),
      utr: booking.advance_utr_number,
      recordedInLedger: decision === "verified" && recordInLedger,
    },
  });

  revalidatePath("/admin");
  revalidatePath("/admin/collections");
  revalidatePath("/admin/payments");
  revalidatePath("/admin/bookings");
  revalidatePath(`/admin/bookings/${booking.id}`);
  return {
    success:
      decision === "verified"
        ? recordInLedger
          ? "Advance payment verified and logged to payment ledger."
          : "Advance payment marked as verified."
        : "Advance payment proof rejected.",
  };
}
