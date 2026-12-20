import "server-only";
import { createPublicClient } from "@/lib/supabase/public";

export interface BookedDateRange {
  pickupDate: string;
  returnDate: string;
}

export interface CalendarBlockedRange {
  pickupDate: string;
  returnDate: string;
  status: "confirmed" | "pending";
}

/**
 * Returns ONLY confirmed/active booked ranges (plus pending ranges when
 * site_settings.pending_blocks_dates = true). Leaks zero customer PII.
 */
export async function getCarAvailabilityCalendar(
  carId: string
): Promise<CalendarBlockedRange[]> {
  const supabase = createPublicClient();
  if (!supabase) return [];

  const { data, error } = await supabase.rpc("get_car_availability_calendar", {
    p_car_id: carId,
  });

  if (error || !data) {
    return [];
  }

  return data.map((row) => ({
    pickupDate: row.pickup_date,
    returnDate: row.return_date,
    status: row.range_status === "pending" ? "pending" : "confirmed",
  }));
}

/**
 * Returns ONLY confirmed/active booked date ranges for a published car.
 * Uses the SECURITY DEFINER RPC `get_car_booked_ranges` — leaks zero PII.
 */
export async function getCarBookedRanges(
  carId: string
): Promise<BookedDateRange[]> {
  const supabase = createPublicClient();
  if (!supabase) return [];

  const { data, error } = await supabase.rpc("get_car_booked_ranges", {
    p_car_id: carId,
  });

  if (error || !data) {
    return [];
  }

  return data.map((row) => ({
    pickupDate: row.pickup_date,
    returnDate: row.return_date,
  }));
}

/**
 * Returns IDs of published, available cars with no confirmed/active overlap
 * in [pickupDate, returnDate). Returns `null` when Supabase is unconfigured.
 */
export async function getAvailableCarIds(
  pickupDate: string,
  returnDate: string
): Promise<string[] | null> {
  const supabase = createPublicClient();
  if (!supabase) return null;

  const { data, error } = await supabase.rpc("get_available_car_ids", {
    p_pickup: pickupDate,
    p_return: returnDate,
  });

  if (error || !data) {
    return [];
  }

  return data;
}
