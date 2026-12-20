"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/require-admin";
import { createClient } from "@/lib/supabase/server";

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

const settingsSchema = z.object({
  pendingBlocksDates: z.boolean(),
  defaultIncludedKmPerDay: optionalPositiveNumber,
  defaultExtraKmCharge: optionalPositiveNumber,
  rentalConditions: z.string().trim().min(5).max(3000),
  businessPhone: z.string().trim().min(5).max(40),
  businessLocation: z.string().trim().min(3).max(200),
  businessHours: z.string().trim().min(3).max(120),
});

export interface SettingsActionState {
  error?: string;
  success?: string;
}

export async function updateSiteSettings(
  _prevState: SettingsActionState,
  formData: FormData
): Promise<SettingsActionState> {
  await requireAdmin();

  const parsed = settingsSchema.safeParse({
    pendingBlocksDates: formData.get("pendingBlocksDates") === "on",
    defaultIncludedKmPerDay: formData.get("defaultIncludedKmPerDay") ?? "",
    defaultExtraKmCharge: formData.get("defaultExtraKmCharge") ?? "",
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

  const { error } = await supabase.from("site_settings").upsert({
    id: 1,
    pending_blocks_dates: v.pendingBlocksDates,
    default_included_km_per_day: v.defaultIncludedKmPerDay,
    default_extra_km_charge: v.defaultExtraKmCharge,
    rental_conditions: v.rentalConditions,
    business_phone: v.businessPhone,
    business_location: v.businessLocation,
    business_hours: v.businessHours,
  });

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/");
  revalidatePath("/cars");
  revalidatePath("/contact");
  revalidatePath("/admin/settings");
  return { success: "Settings saved and synced to the customer website." };
}
