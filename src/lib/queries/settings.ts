import "server-only";
import { createPublicClient } from "@/lib/supabase/public";

export interface SiteSettings {
  pendingBlocksDates: boolean;
  defaultIncludedKmPerDay: number | null;
  defaultExtraKmCharge: number | null;
  rentalConditions: string;
  businessPhone: string;
  businessLocation: string;
  businessHours: string;
}

const FALLBACK_SETTINGS: SiteSettings = {
  pendingBlocksDates: false,
  defaultIncludedKmPerDay: null,
  defaultExtraKmCharge: null,
  rentalConditions:
    "Original valid Indian driving license required at pickup.\nAll rental charges and refundable security deposits are settled in cash only.\nFuel level to be returned at the same level as pickup.",
  businessPhone: "+91 98XXX XXXXX",
  businessLocation: "Panoor Town, Kannur District, Kerala, India",
  businessHours: "Mon – Sun · 7:00 AM – 9:00 PM IST",
};

export async function getSiteSettings(): Promise<SiteSettings> {
  const supabase = createPublicClient();
  if (!supabase) return FALLBACK_SETTINGS;

  const { data, error } = await supabase
    .from("site_settings")
    .select("*")
    .eq("id", 1)
    .maybeSingle();

  if (error || !data) return FALLBACK_SETTINGS;

  return {
    pendingBlocksDates: data.pending_blocks_dates,
    defaultIncludedKmPerDay:
      data.default_included_km_per_day !== null
        ? Number(data.default_included_km_per_day)
        : null,
    defaultExtraKmCharge:
      data.default_extra_km_charge !== null
        ? Number(data.default_extra_km_charge)
        : null,
    rentalConditions: data.rental_conditions,
    businessPhone: data.business_phone,
    businessLocation: data.business_location,
    businessHours: data.business_hours,
  };
}
