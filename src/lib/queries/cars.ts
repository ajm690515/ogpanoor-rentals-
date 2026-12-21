import "server-only";
import type { Database } from "@/types/database.types";
import type { Car, CarImageItem } from "@/types/domain";
import { createPublicClient } from "@/lib/supabase/public";
import { createClient } from "@/lib/supabase/server";
import {
  buildPublicCarImageUrl,
  pickAccentTone,
} from "@/lib/utils/car-image";
import { addDays, getTodayIST } from "@/lib/utils/format";

type CarRow = Database["public"]["Tables"]["cars"]["Row"];
type CarImageRow = Database["public"]["Tables"]["car_images"]["Row"];

function mapImageRow(row: CarImageRow): CarImageItem {
  return {
    id: row.id,
    carId: row.car_id,
    storagePath: row.storage_path,
    publicUrl: buildPublicCarImageUrl(row.storage_path),
    altText: row.alt_text,
    isPrimary: row.is_primary,
    sortOrder: row.sort_order,
  };
}

function mapCarRow(row: CarRow, imageRows: CarImageRow[] = []): Car {
  const sortedImages = [...imageRows]
    .sort((a, b) => {
      if (a.is_primary !== b.is_primary) return a.is_primary ? -1 : 1;
      return a.sort_order - b.sort_order;
    })
    .map(mapImageRow);

  const primary = sortedImages.find((img) => img.isPrimary) ?? sortedImages[0];

  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    brand: row.brand,
    model: row.model,
    year: row.year,
    plateNumber: row.plate_number,
    category: row.category,
    transmission: row.transmission,
    fuelType: row.fuel_type,
    seats: row.seats,
    dailyRate: Number(row.daily_rate),
    securityDeposit: Number(row.security_deposit),
    includedKmPerDay:
      row.included_km_per_day !== null ? Number(row.included_km_per_day) : null,
    extraKmCharge:
      row.extra_km_charge !== null ? Number(row.extra_km_charge) : null,
    withDriverRatePerKm:
      row.with_driver_rate_per_km !== null
        ? Number(row.with_driver_rate_per_km)
        : null,
    status: row.status,
    description: row.description,
    features: row.features ?? [],
    accentTone: pickAccentTone(row.id || row.slug),
    isPublished: row.is_published,
    showOnHomepage: row.show_on_homepage,
    primaryImageUrl: primary?.publicUrl ?? null,
    images: sortedImages,
  };
}

function prioritizeRealPhotos(cars: Car[]): Car[] {
  return [...cars].sort((a, b) => {
    const aHas = a.primaryImageUrl ? 1 : 0;
    const bHas = b.primaryImageUrl ? 1 : 0;
    return bHas - aHas;
  });
}

export interface RealtimeHomepageFleet {
  showcaseCars: Car[];
  allAvailableCars: Car[];
  availableNow: Car[];
  notCurrentlyRented: Car[];
  availableToday: Car[];
  todayIso: string;
}

/**
 * Loads ONLY real, published, status='available' cars from Supabase (no mock data,
 * no maintenance or inactive/retired vehicles) and partitions them using real-time
 * PII-free RPC availability checks for today [today, tomorrow).
 */
export async function getRealtimeHomepageFleet(): Promise<RealtimeHomepageFleet> {
  const todayIso = getTodayIST();
  const tomorrowIso = addDays(todayIso, 1);

  const supabase = createPublicClient();
  if (!supabase) {
    return {
      showcaseCars: [],
      allAvailableCars: [],
      availableNow: [],
      notCurrentlyRented: [],
      availableToday: [],
      todayIso,
    };
  }

  const [{ cars: allAvailableRaw }, availIdsRes, settingsRes] =
    await Promise.all([
      getPublishedCars(),
      supabase.rpc("get_available_car_ids", {
        p_pickup: todayIso,
        p_return: tomorrowIso,
      }),
      supabase
        .from("site_settings")
        .select("pending_blocks_dates")
        .eq("id", 1)
        .maybeSingle(),
    ]);

  const allAvailableCars = prioritizeRealPhotos(allAvailableRaw);
  const notRentedIdSet = new Set<string>(availIdsRes.data ?? []);
  const pendingBlocks = Boolean(settingsRes.data?.pending_blocks_dates);

  // If the RPC failed, fail closed (never falsely display rented cars as available)
  const rpcSucceeded = !availIdsRes.error && Array.isArray(availIdsRes.data);
  const notCurrentlyRented = rpcSucceeded
    ? allAvailableCars.filter((car) => notRentedIdSet.has(car.id))
    : [];

  // When pending bookings block dates, check each not-rented car for pending overlaps today
  let availableToday = notCurrentlyRented;
  if (rpcSucceeded && pendingBlocks && notCurrentlyRented.length > 0) {
    const calendarResults = await Promise.all(
      notCurrentlyRented.map(async (car) => {
        const { data } = await supabase.rpc("get_car_availability_calendar", {
          p_car_id: car.id,
        });
        const hasPendingToday = (data ?? []).some(
          (r) =>
            r.range_status === "pending" &&
            r.pickup_date <= todayIso &&
            r.return_date > todayIso
        );
        return hasPendingToday ? null : car;
      })
    );
    availableToday = calendarResults.filter((c): c is Car => c !== null);
  }

  // "Available Now": strictly ready right now (published, status='available', not rented/blocked today)
  const availableNow = availableToday;

  // Showcase prioritizes homepage-enabled available cars that are not currently rented
  const showcaseBase = availableNow.filter((car) => car.showOnHomepage !== false);
  const showcaseCars =
    showcaseBase.length > 0
      ? showcaseBase
      : allAvailableCars.filter((car) => car.showOnHomepage !== false);

  return {
    showcaseCars,
    allAvailableCars,
    availableNow,
    notCurrentlyRented,
    availableToday,
    todayIso,
  };
}

export async function getHomepageCars(): Promise<{
  cars: Car[];
  source: "live" | "mock";
}> {
  const { cars, source } = await getPublishedCars();
  return {
    cars: prioritizeRealPhotos(cars.filter((car) => car.showOnHomepage !== false)),
    source,
  };
}

/**
 * Returns ONLY real published, status='available' vehicles from Supabase.
 * Maintenance and retired/inactive cars are strictly excluded. Never returns mock cars.
 */
export async function getPublishedCars(): Promise<{
  cars: Car[];
  source: "live" | "mock";
}> {
  const supabase = createPublicClient();
  if (!supabase) {
    return { cars: [], source: "live" };
  }

  const { data: carsData, error } = await supabase
    .from("cars")
    .select("*")
    .eq("is_published", true)
    .eq("status", "available")
    .order("created_at", { ascending: false });

  if (error || !carsData) {
    return { cars: [], source: "live" };
  }

  const carIds = carsData.map((c) => c.id);
  const imagesByCar = new Map<string, CarImageRow[]>();

  if (carIds.length > 0) {
    const { data: imagesData } = await supabase
      .from("car_images")
      .select("*")
      .in("car_id", carIds)
      .order("sort_order", { ascending: true });

    for (const img of imagesData ?? []) {
      const list = imagesByCar.get(img.car_id) ?? [];
      list.push(img);
      imagesByCar.set(img.car_id, list);
    }
  }

  return {
    cars: prioritizeRealPhotos(
      carsData.map((row) => mapCarRow(row, imagesByCar.get(row.id) ?? []))
    ),
    source: "live",
  };
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function getPublishedCarBySlug(
  idOrSlug: string
): Promise<{ car: Car | null; source: "live" | "mock" }> {
  const supabase = createPublicClient();
  if (!supabase) {
    return { car: null, source: "live" };
  }

  let query = supabase
    .from("cars")
    .select("*")
    .eq("is_published", true)
    .neq("status", "retired");

  query = UUID_REGEX.test(idOrSlug)
    ? query.eq("id", idOrSlug)
    : query.eq("slug", idOrSlug);

  const { data: carRow, error } = await query.maybeSingle();

  if (error || !carRow) {
    return { car: null, source: "live" };
  }

  const { data: imagesData } = await supabase
    .from("car_images")
    .select("*")
    .eq("car_id", carRow.id)
    .order("sort_order", { ascending: true });

  return {
    car: mapCarRow(carRow, imagesData ?? []),
    source: "live",
  };
}

export async function getAdminCars(): Promise<Car[]> {
  const supabase = await createClient();

  const { data: carsData, error } = await supabase
    .from("cars")
    .select("*")
    .order("created_at", { ascending: false });

  if (error || !carsData) {
    throw new Error(error?.message ?? "Failed to load fleet.");
  }

  const carIds = carsData.map((c) => c.id);
  const imagesByCar = new Map<string, CarImageRow[]>();

  if (carIds.length > 0) {
    const { data: imagesData } = await supabase
      .from("car_images")
      .select("*")
      .in("car_id", carIds)
      .order("sort_order", { ascending: true });

    for (const img of imagesData ?? []) {
      const list = imagesByCar.get(img.car_id) ?? [];
      list.push(img);
      imagesByCar.set(img.car_id, list);
    }
  }

  return carsData.map((row) => mapCarRow(row, imagesByCar.get(row.id) ?? []));
}

export async function getAdminCarById(id: string): Promise<Car | null> {
  const supabase = await createClient();

  const { data: carRow, error } = await supabase
    .from("cars")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error || !carRow) {
    return null;
  }

  const { data: imagesData } = await supabase
    .from("car_images")
    .select("*")
    .eq("car_id", carRow.id)
    .order("sort_order", { ascending: true });

  return mapCarRow(carRow, imagesData ?? []);
}
