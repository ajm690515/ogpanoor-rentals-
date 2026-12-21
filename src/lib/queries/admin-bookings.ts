import "server-only";
import type {
  AdvancePaymentStatus,
  AdvanceVerificationStatus,
  BookingStatus,
  PaymentStatus,
  PricingModel,
  RentalType,
} from "@/types/domain";
import { createClient } from "@/lib/supabase/server";
import { getTodayIST } from "@/lib/utils/format";

export interface AdminBookingListItem {
  id: string;
  bookingRef: string;
  carId: string;
  carName: string;
  carModel: string;
  plateNumber: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  pickupDate: string;
  returnDate: string;
  totalDays: number;
  totalAmount: number;
  bookingStatus: BookingStatus;
  paymentStatus: PaymentStatus;
  createdAt: string;
}

export interface AdminBookingFilters {
  status?: string;
  carId?: string;
  date?: string;
  q?: string;
}

export interface AdminBookingDetail extends AdminBookingListItem {
  carCategory: string;
  dailyRateSnapshot: number;
  baseAmount: number;
  discountAmount: number;
  rentalType: RentalType;
  pricingModel: PricingModel;
  estimatedKm: number | null;
  perKmRateSnapshot: number | null;
  advanceRequiredAmount: number;
  estimatedRemainingBalance: number;
  advanceUtrNumber: string | null;
  advanceProofSignedUrl: string | null;
  advanceVerificationStatus: AdvanceVerificationStatus;
  advancePaymentStatus: AdvancePaymentStatus;
  holdExpiresAt: string | null;
  advanceVerifiedAt: string | null;
  pickupLocation: string | null;
  customerEmail: string | null;
  customerLicenseNumber: string | null;
  customerLicenseSignedUrl: string | null;
  customerNotes: string | null;
  adminNotes: string | null;
  confirmedAt: string | null;
}

export interface AdminDashboardMetrics {
  pendingCount: number;
  activeOrConfirmedCount: number;
  todayPickups: number;
  todayReturns: number;
}

export async function getAdminBookings(
  filters?: string | AdminBookingFilters
): Promise<AdminBookingListItem[]> {
  const supabase = await createClient();
  const normalized: AdminBookingFilters =
    typeof filters === "string" ? { status: filters } : (filters ?? {});

  let query = supabase
    .from("bookings")
    .select(
      `
      id,
      booking_ref,
      car_id,
      customer_id,
      pickup_date,
      return_date,
      total_days,
      total_amount,
      booking_status,
      payment_status,
      created_at,
      cars ( name, model, plate_number ),
      customers ( full_name, phone )
    `
    )
    .order("created_at", { ascending: false });

  const allowedStatuses: BookingStatus[] = [
    "pending",
    "confirmed",
    "active",
    "completed",
    "rejected",
    "cancelled",
  ];
  if (
    normalized.status &&
    normalized.status !== "all" &&
    allowedStatuses.includes(normalized.status as BookingStatus)
  ) {
    query = query.eq("booking_status", normalized.status as BookingStatus);
  }

  if (normalized.carId && normalized.carId !== "all") {
    query = query.eq("car_id", normalized.carId);
  }

  // Filter bookings whose half-open range [pickup_date, return_date) covers the selected date
  if (normalized.date && /^\d{4}-\d{2}-\d{2}$/.test(normalized.date)) {
    query = query
      .lte("pickup_date", normalized.date)
      .gt("return_date", normalized.date);
  }

  const { data, error } = await query;
  if (error || !data) {
    throw new Error(error?.message ?? "Failed to load bookings.");
  }

  const mapped = data.map((row) => {
    const car = row.cars as {
      name: string;
      model: string;
      plate_number: string;
    } | null;
    const customer = row.customers as {
      full_name: string;
      phone: string;
    } | null;

    return {
      id: row.id,
      bookingRef: row.booking_ref,
      carId: row.car_id,
      carName: car?.name ?? "Unknown Vehicle",
      carModel: car?.model ?? "",
      plateNumber: car?.plate_number ?? "",
      customerId: row.customer_id,
      customerName: customer?.full_name ?? "Unknown Customer",
      customerPhone: customer?.phone ?? "",
      pickupDate: row.pickup_date,
      returnDate: row.return_date,
      totalDays: row.total_days,
      totalAmount: Number(row.total_amount),
      bookingStatus: row.booking_status,
      paymentStatus: row.payment_status,
      createdAt: row.created_at,
    };
  });

  const q = normalized.q?.trim().toLowerCase();
  if (!q) return mapped;

  const qDigits = q.replace(/\D/g, "");
  return mapped.filter((b) => {
    const nameMatch = b.customerName.toLowerCase().includes(q);
    const refMatch = b.bookingRef.toLowerCase().includes(q);
    const phoneMatch =
      b.customerPhone.toLowerCase().includes(q) ||
      (qDigits.length >= 3 && b.customerPhone.replace(/\D/g, "").includes(qDigits));
    return nameMatch || refMatch || phoneMatch;
  });
}

export async function getAdminBookingById(
  id: string
): Promise<AdminBookingDetail | null> {
  const supabase = await createClient();

  const { data: row, error } = await supabase
    .from("bookings")
    .select(
      `
      id,
      booking_ref,
      car_id,
      customer_id,
      pickup_date,
      return_date,
      total_days,
      daily_rate_snapshot,
      base_amount,
      discount_amount,
      total_amount,
      booking_status,
      payment_status,
      rental_type,
      pricing_model,
      estimated_km,
      per_km_rate_snapshot,
      advance_required_amount,
      estimated_remaining_balance,
      advance_utr_number,
      advance_proof_path,
      advance_verification_status,
      advance_payment_status,
      hold_expires_at,
      advance_verified_at,
      pickup_location,
      customer_notes,
      admin_notes,
      confirmed_at,
      created_at,
      cars ( name, model, plate_number, category ),
      customers ( full_name, phone, email, license_number, license_doc_path )
    `
    )
    .eq("id", id)
    .maybeSingle();

  if (error || !row) return null;

  const car = row.cars as {
    name: string;
    model: string;
    plate_number: string;
    category: string;
  } | null;
  const customer = row.customers as {
    full_name: string;
    phone: string;
    email: string | null;
    license_number: string | null;
    license_doc_path: string | null;
  } | null;

  // Generate short-lived (5 min) signed URL for private driving license & payment proof
  let signedUrl: string | null = null;
  if (customer?.license_doc_path) {
    const { data: signed } = await supabase.storage
      .from("customer-documents")
      .createSignedUrl(customer.license_doc_path, 300);
    signedUrl = signed?.signedUrl ?? null;
  }

  let proofSignedUrl: string | null = null;
  if (row.advance_proof_path) {
    const { data: proofSigned } = await supabase.storage
      .from("customer-documents")
      .createSignedUrl(row.advance_proof_path, 300);
    proofSignedUrl = proofSigned?.signedUrl ?? null;
  }

  return {
    id: row.id,
    bookingRef: row.booking_ref,
    carId: row.car_id,
    carName: car?.name ?? "Unknown Vehicle",
    carModel: car?.model ?? "",
    plateNumber: car?.plate_number ?? "",
    carCategory: car?.category ?? "",
    customerId: row.customer_id,
    customerName: customer?.full_name ?? "Unknown Customer",
    customerPhone: customer?.phone ?? "",
    customerEmail: customer?.email ?? null,
    customerLicenseNumber: customer?.license_number ?? null,
    customerLicenseSignedUrl: signedUrl,
    pickupDate: row.pickup_date,
    returnDate: row.return_date,
    totalDays: row.total_days,
    dailyRateSnapshot: Number(row.daily_rate_snapshot ?? 0),
    baseAmount: Number(row.base_amount),
    discountAmount: Number(row.discount_amount),
    totalAmount: Number(row.total_amount),
    bookingStatus: row.booking_status,
    paymentStatus: row.payment_status,
    rentalType:
      row.rental_type === "with_driver" ? "with_driver" : "without_driver",
    pricingModel: row.pricing_model === "per_km" ? "per_km" : "daily_rate",
    estimatedKm:
      row.estimated_km !== null ? Number(row.estimated_km) : null,
    perKmRateSnapshot:
      row.per_km_rate_snapshot !== null
        ? Number(row.per_km_rate_snapshot)
        : null,
    advanceRequiredAmount: Number(row.advance_required_amount ?? 0),
    estimatedRemainingBalance: Number(row.estimated_remaining_balance ?? 0),
    advanceUtrNumber: row.advance_utr_number ?? null,
    advanceProofSignedUrl: proofSignedUrl,
    advanceVerificationStatus: row.advance_verification_status,
    advancePaymentStatus: row.advance_payment_status,
    holdExpiresAt: row.hold_expires_at ?? null,
    advanceVerifiedAt: row.advance_verified_at ?? null,
    pickupLocation: row.pickup_location,
    customerNotes: row.customer_notes,
    adminNotes: row.admin_notes,
    confirmedAt: row.confirmed_at,
    createdAt: row.created_at,
  };
}

export async function getAdminDashboardMetrics(): Promise<AdminDashboardMetrics> {
  const supabase = await createClient();
  const today = getTodayIST();

  const [pendingRes, activeRes, pickupRes, returnRes] = await Promise.all([
    supabase
      .from("bookings")
      .select("id", { count: "exact", head: true })
      .eq("booking_status", "pending"),
    supabase
      .from("bookings")
      .select("id", { count: "exact", head: true })
      .in("booking_status", ["confirmed", "active"]),
    supabase
      .from("bookings")
      .select("id", { count: "exact", head: true })
      .eq("booking_status", "confirmed")
      .eq("pickup_date", today),
    supabase
      .from("bookings")
      .select("id", { count: "exact", head: true })
      .in("booking_status", ["confirmed", "active"])
      .eq("return_date", today),
  ]);

  return {
    pendingCount: pendingRes.count ?? 0,
    activeOrConfirmedCount: activeRes.count ?? 0,
    todayPickups: pickupRes.count ?? 0,
    todayReturns: returnRes.count ?? 0,
  };
}

export interface NotificationLogItem {
  id: string;
  eventType:
    | "booking_created"
    | "booking_confirmed"
    | "booking_cancelled"
    | "booking_completed";
  recipientRole: "admin" | "customer";
  recipientPhone: string;
  channel: "sms" | "whatsapp";
  provider: string;
  providerMessageId: string | null;
  status:
    | "pending"
    | "accepted"
    | "sent"
    | "delivered"
    | "read"
    | "failed"
    | "skipped";
  errorMessage: string | null;
  createdAt: string;
  sentAt: string | null;
  deliveredAt: string | null;
  readAt: string | null;
}

export async function getNotificationLogsForBooking(
  bookingId: string
): Promise<NotificationLogItem[]> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("notification_logs")
    .select(
      "id, event_type, recipient_role, recipient_phone, channel, provider, provider_message_id, status, error_message, created_at, sent_at, delivered_at, read_at"
    )
    .eq("booking_id", bookingId)
    .order("created_at", { ascending: false });

  if (error || !data) return [];

  return data.map((row) => ({
    id: row.id,
    eventType: row.event_type,
    recipientRole: row.recipient_role,
    recipientPhone: row.recipient_phone,
    channel: row.channel === "whatsapp" ? "whatsapp" : "sms",
    provider: row.provider,
    providerMessageId: row.provider_message_id,
    status: row.status,
    errorMessage: row.error_message,
    createdAt: row.created_at,
    sentAt: row.sent_at,
    deliveredAt: row.delivered_at,
    readAt: row.read_at,
  }));
}
