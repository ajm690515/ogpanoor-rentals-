import { cookies } from "next/headers";
import Link from "next/link";
import type { Metadata } from "next";
import { createServiceRoleClient } from "@/lib/supabase/admin";
import { getPublicSupabaseEnv, isSupabaseConfigured } from "@/lib/supabase/env";
import { AdvancePaymentCheckout } from "@/components/storefront/AdvancePaymentCheckout";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Advance Payment",
};

type RouteParams = Promise<{ ref: string }>;

export default async function BookingPayPage({
  params,
}: {
  params: RouteParams;
}) {
  const { ref } = await params;
  const safeRef = ref.replace(/[^A-Z0-9-]/gi, "").slice(0, 24).toUpperCase();

  const cookieStore = await cookies();
  const submittedRef = cookieStore.get("ogp_last_booking_ref")?.value;

  if (
    !safeRef ||
    !submittedRef ||
    submittedRef.toUpperCase() !== safeRef ||
    !isSupabaseConfigured() ||
    !process.env.SUPABASE_SERVICE_ROLE_KEY
  ) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <div className="rounded-2xl border border-[#262932] bg-[#15171D] p-8">
          <h1 className="text-xl font-extrabold text-white">
            Payment Session Unavailable
          </h1>
          <p className="mt-2 text-sm text-[#A6A8B0]">
            For customer privacy, payment pages are accessible only from the
            browser session that created the booking.
          </p>
          <Link
            href="/cars"
            className="mt-6 inline-flex h-11 items-center rounded-xl bg-[#FF5A1F] px-5 text-sm font-bold text-white hover:bg-[#FF6E3A]"
          >
            Browse Cars
          </Link>
        </div>
      </div>
    );
  }

  const supabase = createServiceRoleClient();
  await supabase.rpc("expire_stale_booking_holds");

  const [{ data: booking }, { data: settings }] = await Promise.all([
    supabase
      .from("bookings")
      .select(
        `
        id,
        booking_ref,
        pickup_date,
        return_date,
        total_days,
        rental_type,
        estimated_km,
        total_amount,
        advance_required_amount,
        estimated_remaining_balance,
        booking_status,
        advance_payment_status,
        hold_expires_at,
        cars ( name )
      `
      )
      .eq("booking_ref", safeRef)
      .maybeSingle(),
    supabase
      .from("site_settings")
      .select(
        "with_driver_upi_qr_path, with_driver_upi_instructions, with_driver_proof_upload_enabled"
      )
      .eq("id", 1)
      .maybeSingle(),
  ]);

  if (!booking) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <div className="rounded-2xl border border-[#262932] bg-[#15171D] p-8">
          <h1 className="text-xl font-extrabold text-white">Booking Not Found</h1>
          <Link
            href="/cars"
            className="mt-6 inline-flex h-11 items-center rounded-xl bg-[#FF5A1F] px-5 text-sm font-bold text-white hover:bg-[#FF6E3A]"
          >
            Browse Cars
          </Link>
        </div>
      </div>
    );
  }

  const { data: attempt } = await supabase
    .from("booking_payment_attempts")
    .select("payment_reference, gateway, qr_image_url, expires_at")
    .eq("booking_id", booking.id)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  const car = booking.cars as { name: string } | null;
  const env = getPublicSupabaseEnv();
  const staticQrFallbackUrl =
    settings?.with_driver_upi_qr_path && env
      ? `${env.url}/storage/v1/object/public/payment-assets/${settings.with_driver_upi_qr_path}`
      : null;

  return (
    <AdvancePaymentCheckout
      data={{
        bookingRef: booking.booking_ref,
        paymentReference: attempt?.payment_reference ?? booking.booking_ref,
        carName: car?.name ?? "Rental Car",
        rentalType:
          booking.rental_type === "with_driver"
            ? "with_driver"
            : "without_driver",
        pickupDate: booking.pickup_date,
        returnDate: booking.return_date,
        totalDays: booking.total_days,
        estimatedKm:
          booking.estimated_km !== null ? Number(booking.estimated_km) : null,
        totalAmount: Number(booking.total_amount),
        advanceAmount: Number(booking.advance_required_amount),
        remainingBalance: Number(booking.estimated_remaining_balance),
        bookingStatus: booking.booking_status,
        advancePaymentStatus: booking.advance_payment_status,
        gateway: attempt?.gateway === "razorpay" ? "razorpay" : "manual_upi",
        qrImageUrl: attempt?.qr_image_url ?? null,
        staticQrFallbackUrl,
        instructions: settings?.with_driver_upi_instructions ?? "",
        proofUploadEnabled: settings?.with_driver_proof_upload_enabled ?? true,
        holdExpiresAt: attempt?.expires_at ?? booking.hold_expires_at,
      }}
    />
  );
}
