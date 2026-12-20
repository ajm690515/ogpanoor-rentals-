"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/require-admin";
import { createClient } from "@/lib/supabase/server";
import { logAdminAction } from "@/lib/audit";
import { cashPaymentSchema } from "@/lib/validation/payment";

export interface PaymentActionState {
  error?: string;
  success?: string;
}

export async function recordCashPayment(
  _prevState: PaymentActionState,
  formData: FormData
): Promise<PaymentActionState> {
  const admin = await requireAdmin();

  const parsed = cashPaymentSchema.safeParse({
    bookingId: formData.get("bookingId"),
    amount: formData.get("amount"),
    paymentType: formData.get("paymentType"),
    paidAt: formData.get("paidAt"),
    receiptNumber: formData.get("receiptNumber") ?? "",
    notes: formData.get("notes") ?? "",
  });

  if (!parsed.success) {
    return {
      error:
        parsed.error.issues[0]?.message ?? "Please check the payment fields.",
    };
  }

  const input = parsed.data;
  const supabase = await createClient();

  // Verify booking exists
  const { data: booking, error: bookingError } = await supabase
    .from("bookings")
    .select("id, total_amount")
    .eq("id", input.bookingId)
    .maybeSingle();

  if (bookingError || !booking) {
    return { error: "Booking not found." };
  }

  // Guard refunds against exceeding non-voided net rental received
  if (input.paymentType === "refund") {
    const { data: existing } = await supabase
      .from("cash_payments")
      .select("amount, payment_type, is_voided")
      .eq("booking_id", booking.id)
      .eq("is_voided", false);

    let received = 0;
    let refunded = 0;
    for (const row of existing ?? []) {
      const amt = Number(row.amount);
      if (
        row.payment_type === "advance" ||
        row.payment_type === "rental_balance" ||
        row.payment_type === "full_payment"
      ) {
        received += amt;
      } else if (row.payment_type === "refund") {
        refunded += amt;
      }
    }

    const refundableBalance = received - refunded;
    if (input.amount > refundableBalance) {
      return {
        error: `Refund cannot exceed net rental cash received (₹${Math.max(0, refundableBalance).toLocaleString("en-IN")}).`,
      };
    }
  }

  const idempotencyKeyRaw = String(formData.get("idempotencyKey") ?? "").trim();
  const idempotencyKey =
    idempotencyKeyRaw.length >= 8 ? idempotencyKeyRaw.slice(0, 80) : null;

  // DB trigger automatically recalculates bookings.payment_status
  const { data: inserted, error: insertError } = await supabase
    .from("cash_payments")
    .insert({
      booking_id: booking.id,
      amount: Number(input.amount.toFixed(2)),
      payment_type: input.paymentType,
      receipt_number: input.receiptNumber,
      paid_at: input.paidAt,
      notes: input.notes,
      is_voided: false,
      idempotency_key: idempotencyKey,
      recorded_by: admin.id,
    })
    .select("id")
    .single();

  if (insertError) {
    if (insertError.code === "23505") {
      if (
        insertError.message.includes("idempotency_key")
      ) {
        return {
          error: "This cash payment was already recorded (duplicate prevented).",
        };
      }
      return {
        error:
          "That receipt number is already used. Leave blank or enter a unique receipt number.",
      };
    }
    return { error: insertError.message };
  }

  await logAdminAction({
    adminId: admin.id,
    action: "cash_payment_recorded",
    entityType: "cash_payments",
    entityId: inserted?.id ?? booking.id,
    details: {
      booking_id: booking.id,
      amount: input.amount,
      payment_type: input.paymentType,
      paid_at: input.paidAt,
    },
  });

  revalidatePath("/admin");
  revalidatePath("/admin/collections");
  revalidatePath("/admin/payments");
  revalidatePath("/admin/bookings");
  revalidatePath("/admin/reports");
  revalidatePath(`/admin/bookings/${booking.id}`);
  return { success: "Cash payment recorded and booking payment status synced." };
}

export async function voidCashPayment(
  paymentId: string,
  bookingId: string
): Promise<{ error?: string }> {
  const admin = await requireAdmin();

  if (
    !z.string().uuid().safeParse(paymentId).success ||
    !z.string().uuid().safeParse(bookingId).success
  ) {
    return { error: "Invalid identifier." };
  }

  const supabase = await createClient();

  // Soft-void instead of hard delete to preserve the cash audit trail
  const { error } = await supabase
    .from("cash_payments")
    .update({ is_voided: true })
    .eq("id", paymentId)
    .eq("booking_id", bookingId);

  if (error) {
    return { error: error.message };
  }

  await logAdminAction({
    adminId: admin.id,
    action: "cash_payment_voided",
    entityType: "cash_payments",
    entityId: paymentId,
    details: { booking_id: bookingId },
  });

  revalidatePath("/admin");
  revalidatePath("/admin/collections");
  revalidatePath("/admin/payments");
  revalidatePath("/admin/bookings");
  revalidatePath("/admin/reports");
  revalidatePath(`/admin/bookings/${bookingId}`);
  return {};
}
