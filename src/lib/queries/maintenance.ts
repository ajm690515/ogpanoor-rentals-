import "server-only";
import { createClient } from "@/lib/supabase/server";
import { addDays, getTodayIST } from "@/lib/utils/format";
import type { FuelLevel } from "@/lib/validation/maintenance";

export interface CarComplianceRow {
  id: string;
  name: string;
  model: string;
  plateNumber: string;
  status: "available" | "maintenance" | "retired";
  currentOdometer: number | null;
  nextServiceDate: string | null;
  nextServiceOdometer: number | null;
  insuranceExpiry: string | null;
  roadTaxExpiry: string | null;
  fitnessExpiry: string | null;
  pollutionExpiry: string | null;
}

export interface MaintenanceRecordRow {
  id: string;
  carId: string;
  carName: string;
  plateNumber: string;
  serviceDate: string;
  odometer: number | null;
  serviceType: string;
  cost: number;
  workshop: string | null;
  notes: string | null;
  createdAt: string;
}

export interface MaintenanceReminder {
  carId: string;
  carName: string;
  plateNumber: string;
  label: string;
  dueDate: string;
  isOverdue: boolean;
}

export interface MaintenanceOverview {
  cars: CarComplianceRow[];
  records: MaintenanceRecordRow[];
  reminders: MaintenanceReminder[];
  totalServiceCost: number;
}

export async function getMaintenanceOverview(): Promise<MaintenanceOverview> {
  const supabase = await createClient();
  const today = getTodayIST();
  const cutoff = addDays(today, 30);

  const [carsRes, recordsRes] = await Promise.all([
    supabase
      .from("cars")
      .select(
        "id, name, model, plate_number, status, current_odometer, next_service_date, next_service_odometer, insurance_expiry, road_tax_expiry, fitness_expiry, pollution_expiry"
      )
      .order("name", { ascending: true }),
    supabase
      .from("maintenance_records")
      .select(
        `
        id,
        car_id,
        service_date,
        odometer,
        service_type,
        cost,
        workshop,
        notes,
        created_at,
        cars ( name, plate_number )
      `
      )
      .order("service_date", { ascending: false })
      .order("created_at", { ascending: false }),
  ]);

  const cars: CarComplianceRow[] = (carsRes.data ?? []).map((c) => ({
    id: c.id,
    name: c.name,
    model: c.model,
    plateNumber: c.plate_number,
    status: c.status,
    currentOdometer: c.current_odometer,
    nextServiceDate: c.next_service_date,
    nextServiceOdometer: c.next_service_odometer,
    insuranceExpiry: c.insurance_expiry,
    roadTaxExpiry: c.road_tax_expiry,
    fitnessExpiry: c.fitness_expiry,
    pollutionExpiry: c.pollution_expiry,
  }));

  const reminders: MaintenanceReminder[] = [];
  for (const car of cars) {
    if (car.status === "retired") continue;
    const checks: { label: string; due: string | null }[] = [
      { label: "Next Service", due: car.nextServiceDate },
      { label: "Insurance Expiry", due: car.insuranceExpiry },
      { label: "Road Tax Expiry", due: car.roadTaxExpiry },
      { label: "Fitness Expiry", due: car.fitnessExpiry },
      { label: "Pollution (PUC) Expiry", due: car.pollutionExpiry },
    ];
    for (const item of checks) {
      if (item.due && item.due <= cutoff) {
        reminders.push({
          carId: car.id,
          carName: car.name,
          plateNumber: car.plateNumber,
          label: item.label,
          dueDate: item.due,
          isOverdue: item.due < today,
        });
      }
    }
  }
  reminders.sort((a, b) => a.dueDate.localeCompare(b.dueDate));

  const records: MaintenanceRecordRow[] = (recordsRes.data ?? []).map((r) => {
    const car = r.cars as { name: string; plate_number: string } | null;
    return {
      id: r.id,
      carId: r.car_id,
      carName: car?.name ?? "Unknown Vehicle",
      plateNumber: car?.plate_number ?? "",
      serviceDate: r.service_date,
      odometer: r.odometer,
      serviceType: r.service_type,
      cost: Number(r.cost),
      workshop: r.workshop,
      notes: r.notes,
      createdAt: r.created_at,
    };
  });

  const totalServiceCost = records.reduce((sum, r) => sum + r.cost, 0);

  return { cars, records, reminders, totalServiceCost };
}

export interface InspectionPhotoView {
  path: string;
  signedUrl: string;
}

export interface BookingInspectionView {
  id: string;
  bookingId: string;
  stage: "pickup" | "return";
  odometer: number | null;
  fuelLevel: FuelLevel | null;
  existingDamageNotes: string | null;
  photos: InspectionPhotoView[];
  extraKm: number;
  extraKmCharge: number;
  additionalCharges: number;
  finalChargesApproved: boolean;
  approvedAt: string | null;
  inspectedAt: string;
}

export interface BookingInspectionContext {
  pickup: BookingInspectionView | null;
  returnInspection: BookingInspectionView | null;
  includedKmPerDay: number | null;
  extraKmRate: number | null;
}

export async function getInspectionsForBooking(
  bookingId: string,
  carId: string
): Promise<BookingInspectionContext> {
  const supabase = await createClient();

  const [inspectionsRes, carRes, settingsRes] = await Promise.all([
    supabase
      .from("booking_inspections")
      .select("*")
      .eq("booking_id", bookingId),
    supabase
      .from("cars")
      .select("included_km_per_day, extra_km_charge")
      .eq("id", carId)
      .maybeSingle(),
    supabase
      .from("site_settings")
      .select("default_included_km_per_day, default_extra_km_charge")
      .eq("id", 1)
      .maybeSingle(),
  ]);

  async function mapRow(
    row: NonNullable<typeof inspectionsRes.data>[number] | undefined
  ): Promise<BookingInspectionView | null> {
    if (!row) return null;
    const paths = Array.isArray(row.photo_paths) ? row.photo_paths : [];
    const photos: InspectionPhotoView[] = [];
    if (paths.length > 0) {
      const { data: signedList } = await supabase.storage
        .from("business-documents")
        .createSignedUrls(paths, 300);
      for (const item of signedList ?? []) {
        if (item.path && item.signedUrl) {
          photos.push({ path: item.path, signedUrl: item.signedUrl });
        }
      }
    }
    return {
      id: row.id,
      bookingId: row.booking_id,
      stage: row.stage,
      odometer: row.odometer,
      fuelLevel: row.fuel_level,
      existingDamageNotes: row.existing_damage_notes,
      photos,
      extraKm: Number(row.extra_km),
      extraKmCharge: Number(row.extra_km_charge),
      additionalCharges: Number(row.additional_charges),
      finalChargesApproved: row.final_charges_approved,
      approvedAt: row.approved_at,
      inspectedAt: row.inspected_at,
    };
  }

  const rows = inspectionsRes.data ?? [];
  const [pickup, returnInspection] = await Promise.all([
    mapRow(rows.find((r) => r.stage === "pickup")),
    mapRow(rows.find((r) => r.stage === "return")),
  ]);

  const includedKmPerDay =
    carRes.data?.included_km_per_day ??
    settingsRes.data?.default_included_km_per_day ??
    null;
  const extraKmRate =
    carRes.data?.extra_km_charge ??
    settingsRes.data?.default_extra_km_charge ??
    null;

  return {
    pickup,
    returnInspection,
    includedKmPerDay: includedKmPerDay !== null ? Number(includedKmPerDay) : null,
    extraKmRate: extraKmRate !== null ? Number(extraKmRate) : null,
  };
}
