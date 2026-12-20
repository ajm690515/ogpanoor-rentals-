import "server-only";
import type { BookingStatus, PaymentStatus } from "@/types/domain";
import { createClient } from "@/lib/supabase/server";

export interface AdminCustomerListItem {
  id: string;
  fullName: string;
  phone: string;
  email: string | null;
  licenseNumber: string | null;
  hasLicenseDoc: boolean;
  bookingCount: number;
  totalCashPaid: number;
  outstandingBalance: number;
  createdAt: string;
}

export interface AdminCustomerPaymentRow {
  id: string;
  bookingId: string;
  bookingRef: string;
  amount: number;
  paymentType:
    | "advance"
    | "rental_balance"
    | "full_payment"
    | "deposit"
    | "refund";
  paidAt: string;
  receiptNumber: string | null;
  isVoided: boolean;
}

export interface AdminCustomerDetail {
  id: string;
  fullName: string;
  phone: string;
  email: string | null;
  licenseNumber: string | null;
  licenseSignedUrl: string | null;
  address: string | null;
  notes: string | null;
  createdAt: string;
  totalCashPaid: number;
  outstandingBalance: number;
  bookings: {
    id: string;
    bookingRef: string;
    carName: string;
    pickupDate: string;
    returnDate: string;
    totalAmount: number;
    bookingStatus: BookingStatus;
    paymentStatus: PaymentStatus;
  }[];
  payments: AdminCustomerPaymentRow[];
}

function netPaymentDelta(
  paymentType: AdminCustomerPaymentRow["paymentType"],
  amount: number
): number {
  if (
    paymentType === "advance" ||
    paymentType === "rental_balance" ||
    paymentType === "full_payment"
  ) {
    return amount;
  }
  if (paymentType === "refund") {
    return -amount;
  }
  return 0;
}

export async function getAdminCustomers(
  search?: string
): Promise<AdminCustomerListItem[]> {
  const supabase = await createClient();

  let query = supabase
    .from("customers")
    .select(
      `
      id,
      full_name,
      phone,
      email,
      license_number,
      license_doc_path,
      created_at,
      bookings ( id, total_amount, booking_status )
    `
    )
    .order("created_at", { ascending: false });

  const trimmed = search?.trim();
  if (trimmed) {
    const safe = trimmed.replace(/[%,()]/g, "");
    if (safe.length > 0) {
      query = query.or(
        `full_name.ilike.%${safe}%,phone.ilike.%${safe}%,email.ilike.%${safe}%`
      );
    }
  }

  const [customersRes, paymentsRes] = await Promise.all([
    query,
    supabase
      .from("cash_payments")
      .select("booking_id, amount, payment_type")
      .eq("is_voided", false),
  ]);

  if (customersRes.error || !customersRes.data) {
    throw new Error(customersRes.error?.message ?? "Failed to load customers.");
  }

  const paidByBooking = new Map<string, number>();
  for (const p of paymentsRes.data ?? []) {
    const delta = netPaymentDelta(p.payment_type, Number(p.amount));
    if (delta !== 0) {
      paidByBooking.set(
        p.booking_id,
        (paidByBooking.get(p.booking_id) ?? 0) + delta
      );
    }
  }

  return customersRes.data.map((row) => {
    const bookings = Array.isArray(row.bookings) ? row.bookings : [];
    let totalCashPaid = 0;
    let outstandingBalance = 0;

    for (const b of bookings) {
      const paid = paidByBooking.get(b.id) ?? 0;
      totalCashPaid += paid;
      if (
        b.booking_status === "confirmed" ||
        b.booking_status === "active" ||
        b.booking_status === "completed"
      ) {
        outstandingBalance += Math.max(0, Number(b.total_amount) - paid);
      }
    }

    return {
      id: row.id,
      fullName: row.full_name,
      phone: row.phone,
      email: row.email,
      licenseNumber: row.license_number,
      hasLicenseDoc: Boolean(row.license_doc_path),
      bookingCount: bookings.length,
      totalCashPaid,
      outstandingBalance,
      createdAt: row.created_at,
    };
  });
}

export async function getAdminCustomerById(
  id: string
): Promise<AdminCustomerDetail | null> {
  const supabase = await createClient();

  const { data: row, error } = await supabase
    .from("customers")
    .select(
      `
      id,
      full_name,
      phone,
      email,
      license_number,
      license_doc_path,
      address,
      notes,
      created_at,
      bookings (
        id,
        booking_ref,
        pickup_date,
        return_date,
        total_amount,
        booking_status,
        payment_status,
        cars ( name )
      )
    `
    )
    .eq("id", id)
    .maybeSingle();

  if (error || !row) return null;

  let signedUrl: string | null = null;
  if (row.license_doc_path) {
    const { data: signed } = await supabase.storage
      .from("customer-documents")
      .createSignedUrl(row.license_doc_path, 300);
    signedUrl = signed?.signedUrl ?? null;
  }

  const bookings = Array.isArray(row.bookings)
    ? row.bookings.map((b) => {
        const car = b.cars as { name: string } | null;
        return {
          id: b.id,
          bookingRef: b.booking_ref,
          carName: car?.name ?? "Unknown Vehicle",
          pickupDate: b.pickup_date,
          returnDate: b.return_date,
          totalAmount: Number(b.total_amount),
          bookingStatus: b.booking_status,
          paymentStatus: b.payment_status,
        };
      })
    : [];

  const bookingRefById = new Map(bookings.map((b) => [b.id, b.bookingRef]));
  const bookingIds = bookings.map((b) => b.id);

  let payments: AdminCustomerPaymentRow[] = [];
  if (bookingIds.length > 0) {
    const { data: payRows } = await supabase
      .from("cash_payments")
      .select("id, booking_id, amount, payment_type, paid_at, receipt_number, is_voided")
      .in("booking_id", bookingIds)
      .order("paid_at", { ascending: false })
      .order("created_at", { ascending: false });

    payments = (payRows ?? []).map((p) => ({
      id: p.id,
      bookingId: p.booking_id,
      bookingRef: bookingRefById.get(p.booking_id) ?? "",
      amount: Number(p.amount),
      paymentType: p.payment_type,
      paidAt: p.paid_at,
      receiptNumber: p.receipt_number,
      isVoided: p.is_voided,
    }));
  }

  const paidByBooking = new Map<string, number>();
  let totalCashPaid = 0;
  for (const p of payments) {
    if (p.isVoided) continue;
    const delta = netPaymentDelta(p.paymentType, p.amount);
    totalCashPaid += delta;
    paidByBooking.set(
      p.bookingId,
      (paidByBooking.get(p.bookingId) ?? 0) + delta
    );
  }

  let outstandingBalance = 0;
  for (const b of bookings) {
    if (
      b.bookingStatus === "confirmed" ||
      b.bookingStatus === "active" ||
      b.bookingStatus === "completed"
    ) {
      outstandingBalance += Math.max(
        0,
        b.totalAmount - (paidByBooking.get(b.id) ?? 0)
      );
    }
  }

  return {
    id: row.id,
    fullName: row.full_name,
    phone: row.phone,
    email: row.email,
    licenseNumber: row.license_number,
    licenseSignedUrl: signedUrl,
    address: row.address,
    notes: row.notes,
    createdAt: row.created_at,
    totalCashPaid,
    outstandingBalance,
    bookings,
    payments,
  };
}
