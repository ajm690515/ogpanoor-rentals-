import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { createServiceRoleClient } from "@/lib/supabase/admin";

/**
 * Polling endpoint for /booking/pay/[ref].
 * Strictly cookie-gated so only the submitting browser can check its own payment status.
 */
export async function GET(request: NextRequest) {
  const ref = (request.nextUrl.searchParams.get("ref") ?? "")
    .replace(/[^A-Z0-9-]/gi, "")
    .slice(0, 24)
    .toUpperCase();

  if (!ref) {
    return NextResponse.json({ error: "Missing booking ref." }, { status: 400 });
  }

  const cookieStore = await cookies();
  const submittedRef = cookieStore.get("ogp_last_booking_ref")?.value;
  if (!submittedRef || submittedRef.toUpperCase() !== ref) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 403 });
  }

  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return NextResponse.json({ error: "Unavailable." }, { status: 503 });
  }

  const supabase = createServiceRoleClient();
  // Expire stale holds atomically on poll so UI reflects expiry accurately
  await supabase.rpc("expire_stale_booking_holds");

  const { data: booking } = await supabase
    .from("bookings")
    .select(
      "booking_status, advance_payment_status, hold_expires_at"
    )
    .eq("booking_ref", ref)
    .maybeSingle();

  if (!booking) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }

  return NextResponse.json({
    bookingStatus: booking.booking_status,
    advancePaymentStatus: booking.advance_payment_status,
    holdExpiresAt: booking.hold_expires_at,
  });
}
