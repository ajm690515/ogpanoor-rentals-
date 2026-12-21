import { cookies } from "next/headers";
import type { Metadata } from "next";
import { createServiceRoleClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import {
  BookingKeyPassExperience,
  type DigitalKeyPassData,
} from "@/components/storefront/BookingKeyPassExperience";

export const metadata: Metadata = {
  title: "Booking Pass",
};

type RouteParams = Promise<{ ref: string }>;

export default async function BookingSuccessPage({
  params,
}: {
  params: RouteParams;
}) {
  const { ref } = await params;
  const safeRef = ref.replace(/[^A-Z0-9-]/gi, "").slice(0, 24).toUpperCase();

  let passData: DigitalKeyPassData = {
    bookingRef: safeRef || "PENDING",
    hasPrivateDetails: false,
  };

  // Only reveal personal booking details to the browser that just submitted this booking
  const cookieStore = await cookies();
  const submittedRef = cookieStore.get("ogp_last_booking_ref")?.value;

  if (
    safeRef &&
    submittedRef &&
    submittedRef.toUpperCase() === safeRef &&
    isSupabaseConfigured() &&
    process.env.SUPABASE_SERVICE_ROLE_KEY
  ) {
    const supabase = createServiceRoleClient();
    const { data: booking } = await supabase
      .from("bookings")
      .select(
        `
        id,
        booking_ref,
        pickup_date,
        return_date,
        total_days,
        rental_type,
        pricing_model,
        estimated_km,
        total_amount,
        advance_required_amount,
        booking_status,
        cars ( name, seats ),
        customers ( full_name )
      `
      )
      .eq("booking_ref", safeRef)
      .maybeSingle();

    if (booking) {
      const { data: waLog } = await supabase
        .from("notification_logs")
        .select("status")
        .eq("booking_id", booking.id)
        .eq("channel", "whatsapp")
        .eq("event_type", "booking_created")
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      const car = booking.cars as { name: string; seats: number } | null;
      const customer = booking.customers as { full_name: string } | null;

      passData = {
        bookingRef: booking.booking_ref,
        hasPrivateDetails: true,
        customerName: customer?.full_name ?? "Guest",
        vehicleName: car?.name ?? "Rental Car",
        seatingCapacity: car?.seats ?? 5,
        rentalType:
          booking.rental_type === "with_driver"
            ? "with_driver"
            : "without_driver",
        pricingModel:
          booking.pricing_model === "per_km" ? "per_km" : "daily_rate",
        pickupDate: booking.pickup_date,
        returnDate: booking.return_date,
        totalDays: booking.total_days,
        estimatedKm:
          booking.estimated_km !== null ? Number(booking.estimated_km) : null,
        totalAmount: Number(booking.total_amount),
        advanceRequired: Number(booking.advance_required_amount ?? 0),
        bookingStatus: booking.booking_status,
        whatsappStatus: waLog?.status ?? null,
      };
    }
  }

  return <BookingKeyPassExperience data={passData} />;
}
