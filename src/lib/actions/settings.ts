"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/require-admin";
import { createClient } from "@/lib/supabase/server";
import { logAdminAction } from "@/lib/audit";

const QR_MIME_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};
const MAX_QR_BYTES = 2 * 1024 * 1024; // 2 MB

const optionalPositiveNumber = z
  .string()
  .trim()
  .optional()
  .transform((v) => {
    if (!v || v.length === 0) return null;
    const n = Number(v);
    return Number.isFinite(n) && n >= 0 ? n : Number.NaN;
  })
  .refine(
    (v) => v === null || !Number.isNaN(v),
    "Enter a valid non-negative number or leave blank."
  );

const settingsSchema = z
  .object({
    pendingBlocksDates: z.boolean(),
    defaultIncludedKmPerDay: optionalPositiveNumber,
    defaultExtraKmCharge: optionalPositiveNumber,
    withDriverAdvanceType: z.enum(["fixed", "percentage"]).default("percentage"),
    withDriverAdvanceValue: optionalPositiveNumber,
    withDriverUpiInstructions: z.string().trim().max(1000).default(""),
    withDriverProofUploadEnabled: z.boolean(),
    removeUpiQr: z.boolean().default(false),
    rentalConditions: z.string().trim().min(5).max(3000),
    businessPhone: z.string().trim().min(5).max(40),
    businessLocation: z.string().trim().min(3).max(200),
    businessHours: z.string().trim().min(3).max(120),
  })
  .superRefine((d, ctx) => {
    if (
      d.withDriverAdvanceType === "percentage" &&
      d.withDriverAdvanceValue !== null &&
      d.withDriverAdvanceValue > 100
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["withDriverAdvanceValue"],
        message: "Advance percentage cannot exceed 100%.",
      });
    }
  });

export interface SettingsActionState {
  error?: string;
  success?: string;
}

export async function updateSiteSettings(
  _prevState: SettingsActionState,
  formData: FormData
): Promise<SettingsActionState> {
  const admin = await requireAdmin();

  const parsed = settingsSchema.safeParse({
    pendingBlocksDates: formData.get("pendingBlocksDates") === "on",
    defaultIncludedKmPerDay: formData.get("defaultIncludedKmPerDay") ?? "",
    defaultExtraKmCharge: formData.get("defaultExtraKmCharge") ?? "",
    withDriverAdvanceType:
      formData.get("withDriverAdvanceType") === "fixed"
        ? "fixed"
        : "percentage",
    withDriverAdvanceValue: formData.get("withDriverAdvanceValue") ?? "",
    withDriverUpiInstructions: formData.get("withDriverUpiInstructions") ?? "",
    withDriverProofUploadEnabled:
      formData.get("withDriverProofUploadEnabled") === "on",
    removeUpiQr: formData.get("removeUpiQr") === "on",
    rentalConditions: formData.get("rentalConditions"),
    businessPhone: formData.get("businessPhone"),
    businessLocation: formData.get("businessLocation"),
    businessHours: formData.get("businessHours"),
  });

  if (!parsed.success) {
    return {
      error:
        parsed.error.issues[0]?.message ?? "Please check the settings fields.",
    };
  }

  const v = parsed.data;
  const supabase = await createClient();

  const { data: existing } = await supabase
    .from("site_settings")
    .select("with_driver_upi_qr_path")
    .eq("id", 1)
    .maybeSingle();

  let nextQrPath: string | null = existing?.with_driver_upi_qr_path ?? null;
  let oldQrToRemove: string | null = null;
  let newlyUploadedPath: string | null = null;

  const qrFile = formData.get("upiQrFile");
  if (qrFile instanceof File && qrFile.size > 0) {
    const ext = QR_MIME_EXT[qrFile.type];
    if (!ext) {
      return {
        error: "Official UPI QR code must be a JPEG, PNG, or WebP image.",
      };
    }
    if (qrFile.size > MAX_QR_BYTES) {
      return { error: "UPI QR image must be 2 MB or smaller." };
    }

    const storagePath = `upi-qr/official-${randomUUID()}.${ext}`;
    const bytes = new Uint8Array(await qrFile.arrayBuffer());
    const { error: uploadError } = await supabase.storage
      .from("payment-assets")
      .upload(storagePath, bytes, {
        contentType: qrFile.type,
        upsert: false,
      });

    if (uploadError) {
      return { error: `QR upload failed: ${uploadError.message}` };
    }

    oldQrToRemove = nextQrPath;
    newlyUploadedPath = storagePath;
    nextQrPath = storagePath;
  } else if (v.removeUpiQr && nextQrPath) {
    oldQrToRemove = nextQrPath;
    nextQrPath = null;
  }

  const { error } = await supabase.from("site_settings").upsert({
    id: 1,
    pending_blocks_dates: v.pendingBlocksDates,
    default_included_km_per_day: v.defaultIncludedKmPerDay,
    default_extra_km_charge: v.defaultExtraKmCharge,
    with_driver_advance_type: v.withDriverAdvanceType,
    with_driver_advance_value: v.withDriverAdvanceValue,
    with_driver_upi_qr_path: nextQrPath,
    with_driver_upi_instructions: v.withDriverUpiInstructions,
    with_driver_proof_upload_enabled: v.withDriverProofUploadEnabled,
    rental_conditions: v.rentalConditions,
    business_phone: v.businessPhone,
    business_location: v.businessLocation,
    business_hours: v.businessHours,
  });

  if (error) {
    if (newlyUploadedPath) {
      await supabase.storage.from("payment-assets").remove([newlyUploadedPath]);
    }
    return { error: error.message };
  }

  if (oldQrToRemove) {
    await supabase.storage.from("payment-assets").remove([oldQrToRemove]);
  }

  await logAdminAction({
    adminId: admin.id,
    action: "site_settings_updated",
    entityType: "site_settings",
    entityId: "1",
    details: {
      withDriverAdvanceType: v.withDriverAdvanceType,
      withDriverAdvanceValue: v.withDriverAdvanceValue,
      hasUpiQr: Boolean(nextQrPath),
      proofUploadEnabled: v.withDriverProofUploadEnabled,
    },
  });

  revalidatePath("/");
  revalidatePath("/cars");
  revalidatePath("/cars/[slug]", "page");
  revalidatePath("/booking/[id]", "page");
  revalidatePath("/contact");
  revalidatePath("/admin/settings");
  return { success: "Settings saved and synced to the customer website." };
}
