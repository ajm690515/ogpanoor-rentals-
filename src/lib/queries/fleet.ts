import "server-only";
import { createClient } from "@/lib/supabase/server";
import { buildPublicCarImageUrl } from "@/lib/utils/car-image";
import { calculateRentalDays, getTodayIST } from "@/lib/utils/format";

export type FleetComputedStatus =
  | "available"
  | "reserved"
  | "running"
  | "maintenance"
  | "inactive";

export interface FleetVehicleStatusItem {
  id: string;
  name: string;
  model: string;
  plateNumber: string;
  seats: number;
  dailyRate: number;
  primaryImageUrl: string | null;
  computedStatus: FleetComputedStatus;
  latestOdometer: number | null;
  currentBooking: {
    id: string;
    bookingRef: string;
    customerName: string;
    customerPhone: string;
    pickupDate: string;
    returnDate: string;
    durationDays: number;
    isOverdue: boolean;
  } | null;
}

export async function getFleetRunningStatus(): Promise<
  FleetVehicleStatusItem[]
> {
  const supabase = await createClient();
  const today = getTodayIST();

  const [carsRes, imagesRes, bookingsRes] = await Promise.all([
    supabase
      .from("cars")
      .select(
        "id, name, model, plate_number, seats, daily_rate, status, current_odometer"
      )
      .order("name", { ascending: true }),
    supabase
      .from("car_images")
      .select("car_id, storage_path, is_primary, sort_order")
      .order("is_primary", { ascending: false })
      .order("sort_order", { ascending: true }),
    supabase
      .from("bookings")
      .select(
        `
        id,
        booking_ref,
        car_id,
        pickup_date,
        return_date,
        booking_status,
        customers ( full_name, phone )
      `
      )
      .in("booking_status", ["active", "confirmed"])
      .order("pickup_date", { ascending: true }),
  ]);

  const primaryImageMap = new Map<string, string>();
  for (const img of imagesRes.data ?? []) {
    if (!primaryImageMap.has(img.car_id)) {
      primaryImageMap.set(img.car_id, buildPublicCarImageUrl(img.storage_path));
    }
  }

  const bookingsByCar = new Map<
    string,
    NonNullable<typeof bookingsRes.data>[number][]
  >();
  for (const b of bookingsRes.data ?? []) {
    const list = bookingsByCar.get(b.car_id) ?? [];
    list.push(b);
    bookingsByCar.set(b.car_id, list);
  }

  return (carsRes.data ?? []).map((car) => {
    const carBookings = bookingsByCar.get(car.id) ?? [];
    const activeNow = carBookings.find(
      (b) =>
        b.booking_status === "active" ||
        (b.booking_status === "confirmed" &&
          b.pickup_date <= today &&
          b.return_date > today)
    );
    const nextReserved = carBookings.find(
      (b) => b.booking_status === "confirmed" && b.pickup_date > today
    );

    let computedStatus: FleetComputedStatus = "available";
    if (car.status === "retired") computedStatus = "inactive";
    else if (car.status === "maintenance") computedStatus = "maintenance";
    else if (activeNow) computedStatus = "running";
    else if (nextReserved) computedStatus = "reserved";

    const chosenBooking = activeNow ?? nextReserved ?? null;
    const customer = chosenBooking?.customers as {
      full_name: string;
      phone: string;
    } | null;

    return {
      id: car.id,
      name: car.name,
      model: car.model,
      plateNumber: car.plate_number,
      seats: car.seats,
      dailyRate: Number(car.daily_rate),
      primaryImageUrl: primaryImageMap.get(car.id) ?? null,
      computedStatus,
      latestOdometer: car.current_odometer,
      currentBooking: chosenBooking
        ? {
            id: chosenBooking.id,
            bookingRef: chosenBooking.booking_ref,
            customerName: customer?.full_name ?? "Customer",
            customerPhone: customer?.phone ?? "",
            pickupDate: chosenBooking.pickup_date,
            returnDate: chosenBooking.return_date,
            durationDays: calculateRentalDays(
              chosenBooking.pickup_date,
              chosenBooking.return_date
            ),
            isOverdue:
              chosenBooking.booking_status === "active" &&
              chosenBooking.return_date < today,
          }
        : null,
    };
  });
}
