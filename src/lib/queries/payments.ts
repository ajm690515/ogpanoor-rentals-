import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { CashPaymentType } from "@/lib/validation/payment";

export interface CashPaymentRow {
  id: string;
  bookingId: string;
  amount: number;
  paymentType: CashPaymentType;
  receiptNumber: string | null;
  paidAt: string;
  notes: string | null;
  isVoided: boolean;
  recordedBy: string;
  createdAt: string;
}

export interface CashPaymentWithBooking extends CashPaymentRow {
  bookingRef: string;
  carName: string;
  customerName: string;
}

export interface BookingPaymentSummary {
  rentalReceived: number;
  refunded: number;
  depositsCollected: number;
  netRentalPaid: number;
  balanceDue: number;
}

export function computeBookingPaymentSummary(
  payments: CashPaymentRow[],
  bookingTotalAmount: number
): BookingPaymentSummary {
  let rentalReceived = 0;
  let refunded = 0;
  let depositsCollected = 0;

  for (const p of payments) {
    if (p.isVoided) continue;
    if (
      p.paymentType === "advance" ||
      p.paymentType === "rental_balance" ||
      p.paymentType === "full_payment"
    ) {
      rentalReceived += p.amount;
    } else if (p.paymentType === "refund") {
      refunded += p.amount;
    } else if (p.paymentType === "deposit") {
      depositsCollected += p.amount;
    }
  }

  const netRentalPaid = rentalReceived - refunded;
  const balanceDue = Math.max(0, bookingTotalAmount - netRentalPaid);

  return {
    rentalReceived,
    refunded,
    depositsCollected,
    netRentalPaid,
    balanceDue,
  };
}

export async function getPaymentsForBooking(
  bookingId: string
): Promise<CashPaymentRow[]> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("cash_payments")
    .select("*")
    .eq("booking_id", bookingId)
    .order("paid_at", { ascending: false })
    .order("created_at", { ascending: false });

  if (error || !data) {
    return [];
  }

  return data.map((row) => ({
    id: row.id,
    bookingId: row.booking_id,
    amount: Number(row.amount),
    paymentType: row.payment_type,
    receiptNumber: row.receipt_number,
    paidAt: row.paid_at,
    notes: row.notes,
    isVoided: row.is_voided,
    recordedBy: row.recorded_by,
    createdAt: row.created_at,
  }));
}

export async function getAllCashPayments(options?: {
  type?: string;
  includeVoided?: boolean;
}): Promise<CashPaymentWithBooking[]> {
  const supabase = await createClient();

  let query = supabase
    .from("cash_payments")
    .select(
      `
      *,
      bookings (
        booking_ref,
        cars ( name ),
        customers ( full_name )
      )
    `
    )
    .order("paid_at", { ascending: false })
    .order("created_at", { ascending: false });

  if (!options?.includeVoided) {
    query = query.eq("is_voided", false);
  }

  const allowed: CashPaymentType[] = [
    "advance",
    "rental_balance",
    "full_payment",
    "deposit",
    "refund",
  ];
  if (options?.type && allowed.includes(options.type as CashPaymentType)) {
    query = query.eq("payment_type", options.type as CashPaymentType);
  }

  const { data, error } = await query;
  if (error || !data) {
    throw new Error(error?.message ?? "Failed to load cash payments.");
  }

  return data.map((row) => {
    const booking = row.bookings as {
      booking_ref: string;
      cars: { name: string } | null;
      customers: { full_name: string } | null;
    } | null;

    return {
      id: row.id,
      bookingId: row.booking_id,
      amount: Number(row.amount),
      paymentType: row.payment_type,
      receiptNumber: row.receipt_number,
      paidAt: row.paid_at,
      notes: row.notes,
      isVoided: row.is_voided,
      recordedBy: row.recorded_by,
      createdAt: row.created_at,
      bookingRef: booking?.booking_ref ?? "—",
      carName: booking?.cars?.name ?? "Unknown Vehicle",
      customerName: booking?.customers?.full_name ?? "Unknown Customer",
    };
  });
}

export interface CashPaymentReceiptData extends CashPaymentRow {
  bookingRef: string;
  pickupDate: string;
  returnDate: string;
  totalDays: number;
  bookingTotalAmount: number;
  paymentStatus: "unpaid" | "partially_paid" | "paid" | "refunded";
  carName: string;
  plateNumber: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string | null;
  summary: BookingPaymentSummary;
}

export async function getCashPaymentReceipt(
  paymentId: string
): Promise<CashPaymentReceiptData | null> {
  const supabase = await createClient();

  const { data: row, error } = await supabase
    .from("cash_payments")
    .select(
      `
      *,
      bookings (
        id,
        booking_ref,
        pickup_date,
        return_date,
        total_days,
        total_amount,
        payment_status,
        cars ( name, plate_number ),
        customers ( full_name, phone, email )
      )
    `
    )
    .eq("id", paymentId)
    .maybeSingle();

  if (error || !row) return null;

  const booking = row.bookings as {
    id: string;
    booking_ref: string;
    pickup_date: string;
    return_date: string;
    total_days: number;
    total_amount: number;
    payment_status: "unpaid" | "partially_paid" | "paid" | "refunded";
    cars: { name: string; plate_number: string } | null;
    customers: {
      full_name: string;
      phone: string;
      email: string | null;
    } | null;
  } | null;

  if (!booking) return null;

  const bookingPayments = await getPaymentsForBooking(booking.id);
  const summary = computeBookingPaymentSummary(
    bookingPayments,
    Number(booking.total_amount)
  );

  return {
    id: row.id,
    bookingId: row.booking_id,
    amount: Number(row.amount),
    paymentType: row.payment_type,
    receiptNumber: row.receipt_number,
    paidAt: row.paid_at,
    notes: row.notes,
    isVoided: row.is_voided,
    recordedBy: row.recorded_by,
    createdAt: row.created_at,
    bookingRef: booking.booking_ref,
    pickupDate: booking.pickup_date,
    returnDate: booking.return_date,
    totalDays: booking.total_days,
    bookingTotalAmount: Number(booking.total_amount),
    paymentStatus: booking.payment_status,
    carName: booking.cars?.name ?? "Unknown Vehicle",
    plateNumber: booking.cars?.plate_number ?? "",
    customerName: booking.customers?.full_name ?? "Unknown Customer",
    customerPhone: booking.customers?.phone ?? "",
    customerEmail: booking.customers?.email ?? null,
    summary,
  };
}
