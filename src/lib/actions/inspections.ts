"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth/require-admin";
import { createClient } from "@/lib/supabase/server";
import { logAdminAction } from "@/lib/audit";
import { bookingInspectionSchema } from "@/lib/validation/maintenance";

export interface InspectionActionState {
  error?: string;
  success?: string;
}

const IMAGE_MIME_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const MAX_PHOTOS_PER_SUBMIT = 8;

export async function saveBookingInspection(
  _prevState: InspectionActionState,
  formData: FormData
): Promise<InspectionActionState> {
  const admin = await requireAdmin();

  const parsed = bookingInspectionSchema.safeParse({
    bookingId: formData.get("bookingId"),
    stage: formData.get("stage"),
    odometer: formData.get("odometer") ?? "",
    fuelLevel: formData.get("fuelLevel") ?? "",
    existingDamageNotes: formData.get("existingDamageNotes") ?? "",
    additionalCharges: formData.get("additionalCharges") ?? 0,
    inspectedAt: formData.get("inspectedAt") ?? "",
    finalChargesApproved: formData.get("finalChargesApproved") === "on",
  });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Check inspection fields.",
    };
  }

  const v = parsed.data;
  const supabase = await createClient();

  const { data: booking, error: bookingError } = await supabase
    .from("bookings")
    .select(
      `
      id,
      car_id,
      total_days,
      cars ( included_km_per_day, extra_km_charge, current_odometer )
    `
    )
    .eq("id", v.bookingId)
    .maybeSingle();

  if (bookingError || !booking) {
    return { error: "Booking not found." };
  }

  // Load existing inspection (to preserve already uploaded photos and approval state)
  const { data: existing } = await supabase
    .from("booking_inspections")
    .select("id, photo_paths, final_charges_approved, approved_by, approved_at")
    .eq("booking_id", v.bookingId)
    .eq("stage", v.stage)
    .maybeSingle();

  const rawFiles = formData
    .getAll("photos")
    .filter((f): f is File => f instanceof File && f.size > 0);

  if (rawFiles.length > MAX_PHOTOS_PER_SUBMIT) {
    return {
      error: `Upload at most ${MAX_PHOTOS_PER_SUBMIT} photos at a time.`,
    };
  }

  const uploadedPaths: string[] = [];
  for (const file of rawFiles) {
    const ext = IMAGE_MIME_EXT[file.type];
    if (!ext) {
      return {
        error: "Condition photos must be JPEG, PNG, or WebP images.",
      };
    }
    if (file.size > MAX_PHOTO_BYTES) {
      return {
        error: `Photo "${file.name}" exceeds the 5 MB limit.`,
      };
    }

    const storagePath = `inspections/${v.bookingId}/${v.stage}-${randomUUID()}.${ext}`;
    const bytes = new Uint8Array(await file.arrayBuffer());
    const { error: uploadErr } = await supabase.storage
      .from("business-documents")
      .upload(storagePath, bytes, {
        contentType: file.type,
        upsert: false,
      });

    if (uploadErr) {
      if (uploadedPaths.length > 0) {
        await supabase.storage.from("business-documents").remove(uploadedPaths);
      }
      return { error: `Photo upload failed: ${uploadErr.message}` };
    }
    uploadedPaths.push(storagePath);
  }

  const photoPaths = [...(existing?.photo_paths ?? []), ...uploadedPaths];

  // Auto-calculate extra KM & charge on return stage using car's configured rate (or site_settings default)
  let extraKm = 0;
  let extraKmCharge = 0;

  const car = booking.cars as {
    included_km_per_day: number | null;
    extra_km_charge: number | null;
    current_odometer: number | null;
  } | null;

  if (v.stage === "return" && v.odometer !== null) {
    const [{ data: pickupRow }, { data: settings }] = await Promise.all([
      supabase
        .from("booking_inspections")
        .select("odometer")
        .eq("booking_id", v.bookingId)
        .eq("stage", "pickup")
        .maybeSingle(),
      supabase
        .from("site_settings")
        .select("default_included_km_per_day, default_extra_km_charge")
        .eq("id", 1)
        .maybeSingle(),
    ]);

    const pickupOdo = pickupRow?.odometer ?? null;
    const includedPerDay =
      car?.included_km_per_day ?? settings?.default_included_km_per_day ?? null;
    const ratePerKm =
      car?.extra_km_charge ?? settings?.default_extra_km_charge ?? null;

    if (
      pickupOdo !== null &&
      v.odometer > pickupOdo &&
      includedPerDay !== null
    ) {
      const distanceDriven = v.odometer - pickupOdo;
      const allowance = Number(includedPerDay) * Math.max(1, booking.total_days);
      extraKm = Math.max(0, Math.round(distanceDriven - allowance));
      if (extraKm > 0 && ratePerKm !== null) {
        extraKmCharge = Number((extraKm * Number(ratePerKm)).toFixed(2));
      }
    }
  }

  const approvedNow = v.stage === "return" && v.finalChargesApproved;
  const inspectedAtIso = v.inspectedAt
    ? new Date(`${v.inspectedAt}+05:30`).toISOString()
    : new Date().toISOString();
  const validInspectedAt = Number.isNaN(Date.parse(inspectedAtIso))
    ? new Date().toISOString()
    : inspectedAtIso;

  const payload = {
    booking_id: v.bookingId,
    stage: v.stage,
    odometer: v.odometer,
    fuel_level: v.fuelLevel as
      | "empty"
      | "quarter"
      | "half"
      | "three_quarter"
      | "full"
      | null,
    existing_damage_notes: v.existingDamageNotes,
    photo_paths: photoPaths,
    extra_km: extraKm,
    extra_km_charge: extraKmCharge,
    additional_charges:
      v.stage === "return" ? Number(v.additionalCharges.toFixed(2)) : 0,
    final_charges_approved: approvedNow,
    approved_by: approvedNow
      ? existing?.final_charges_approved
        ? existing.approved_by
        : admin.id
      : null,
    approved_at: approvedNow
      ? existing?.final_charges_approved
        ? existing.approved_at
        : new Date().toISOString()
      : null,
    inspected_at: validInspectedAt,
    recorded_by: admin.id,
  };

  const { data: saved, error: saveError } = await supabase
    .from("booking_inspections")
    .upsert(payload, { onConflict: "booking_id,stage" })
    .select("id")
    .single();

  if (saveError || !saved) {
    return { error: saveError?.message ?? "Failed to save checklist." };
  }

  // Advance vehicle's latest odometer if higher
  if (
    v.odometer !== null &&
    (car?.current_odometer === null ||
      car?.current_odometer === undefined ||
      v.odometer > car.current_odometer)
  ) {
    await supabase
      .from("cars")
      .update({ current_odometer: v.odometer })
      .eq("id", booking.car_id);
  }

  await logAdminAction({
    adminId: admin.id,
    action:
      v.stage === "pickup"
        ? "pickup_inspection_saved"
        : "return_inspection_saved",
    entityType: "booking_inspection",
    entityId: saved.id,
    details: {
      bookingId: v.bookingId,
      odometer: v.odometer,
      fuelLevel: v.fuelLevel,
      extraKm,
      extraKmCharge,
      additionalCharges: payload.additional_charges,
      finalChargesApproved: approvedNow,
      photosAdded: uploadedPaths.length,
    },
  });

  revalidatePath(`/admin/bookings/${v.bookingId}`);
  revalidatePath("/admin/fleet");
  revalidatePath("/admin/maintenance");

  return {
    success:
      v.stage === "pickup"
        ? "Pickup handover checklist saved."
        : approvedNow
          ? "Return checklist saved and final charges approved."
          : "Return checklist saved.",
  };
}
