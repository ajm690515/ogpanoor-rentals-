"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/require-admin";
import { createClient } from "@/lib/supabase/server";
import { logAdminAction } from "@/lib/audit";
import {
  carComplianceSchema,
  maintenanceRecordSchema,
} from "@/lib/validation/maintenance";

export interface MaintenanceActionState {
  error?: string;
  success?: string;
}

export async function updateCarComplianceDates(
  _prevState: MaintenanceActionState,
  formData: FormData
): Promise<MaintenanceActionState> {
  const admin = await requireAdmin();

  const parsed = carComplianceSchema.safeParse({
    carId: formData.get("carId"),
    currentOdometer: formData.get("currentOdometer") ?? "",
    nextServiceDate: formData.get("nextServiceDate") ?? "",
    nextServiceOdometer: formData.get("nextServiceOdometer") ?? "",
    insuranceExpiry: formData.get("insuranceExpiry") ?? "",
    roadTaxExpiry: formData.get("roadTaxExpiry") ?? "",
    fitnessExpiry: formData.get("fitnessExpiry") ?? "",
    pollutionExpiry: formData.get("pollutionExpiry") ?? "",
  });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Check compliance fields.",
    };
  }

  const v = parsed.data;
  const supabase = await createClient();

  const { error } = await supabase
    .from("cars")
    .update({
      current_odometer: v.currentOdometer,
      next_service_date: v.nextServiceDate,
      next_service_odometer: v.nextServiceOdometer,
      insurance_expiry: v.insuranceExpiry,
      road_tax_expiry: v.roadTaxExpiry,
      fitness_expiry: v.fitnessExpiry,
      pollution_expiry: v.pollutionExpiry,
    })
    .eq("id", v.carId);

  if (error) {
    return { error: error.message };
  }

  await logAdminAction({
    adminId: admin.id,
    action: "car_compliance_updated",
    entityType: "car",
    entityId: v.carId,
    details: {
      currentOdometer: v.currentOdometer,
      nextServiceDate: v.nextServiceDate,
      insuranceExpiry: v.insuranceExpiry,
      roadTaxExpiry: v.roadTaxExpiry,
      fitnessExpiry: v.fitnessExpiry,
      pollutionExpiry: v.pollutionExpiry,
    },
  });

  revalidatePath("/admin");
  revalidatePath("/admin/maintenance");
  revalidatePath("/admin/fleet");
  return { success: "Vehicle reminders and odometer saved." };
}

export async function createMaintenanceRecord(
  _prevState: MaintenanceActionState,
  formData: FormData
): Promise<MaintenanceActionState> {
  const admin = await requireAdmin();

  const parsed = maintenanceRecordSchema.safeParse({
    carId: formData.get("carId"),
    serviceDate: formData.get("serviceDate"),
    odometer: formData.get("odometer") ?? "",
    serviceType: formData.get("serviceType"),
    cost: formData.get("cost"),
    workshop: formData.get("workshop") ?? "",
    notes: formData.get("notes") ?? "",
  });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Check service record fields.",
    };
  }

  const v = parsed.data;
  const supabase = await createClient();

  const { data: inserted, error } = await supabase
    .from("maintenance_records")
    .insert({
      car_id: v.carId,
      service_date: v.serviceDate,
      odometer: v.odometer,
      service_type: v.serviceType,
      cost: Number(v.cost.toFixed(2)),
      workshop: v.workshop,
      notes: v.notes,
      recorded_by: admin.id,
    })
    .select("id")
    .single();

  if (error || !inserted) {
    return { error: error?.message ?? "Failed to log service record." };
  }

  // Keep vehicle's latest odometer up to date if the service reading is higher
  if (v.odometer !== null) {
    const { data: car } = await supabase
      .from("cars")
      .select("current_odometer")
      .eq("id", v.carId)
      .maybeSingle();
    if (car && (car.current_odometer === null || v.odometer > car.current_odometer)) {
      await supabase
        .from("cars")
        .update({ current_odometer: v.odometer })
        .eq("id", v.carId);
    }
  }

  await logAdminAction({
    adminId: admin.id,
    action: "maintenance_record_created",
    entityType: "maintenance_record",
    entityId: inserted.id,
    details: {
      carId: v.carId,
      serviceType: v.serviceType,
      cost: v.cost,
      odometer: v.odometer,
    },
  });

  revalidatePath("/admin");
  revalidatePath("/admin/maintenance");
  revalidatePath("/admin/fleet");
  return { success: "Service record logged." };
}

export async function deleteMaintenanceRecord(
  recordId: string
): Promise<{ error?: string }> {
  const admin = await requireAdmin();

  if (!z.string().uuid().safeParse(recordId).success) {
    return { error: "Invalid record ID." };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("maintenance_records")
    .delete()
    .eq("id", recordId);

  if (error) {
    return { error: error.message };
  }

  await logAdminAction({
    adminId: admin.id,
    action: "maintenance_record_deleted",
    entityType: "maintenance_record",
    entityId: recordId,
  });

  revalidatePath("/admin/maintenance");
  return {};
}
