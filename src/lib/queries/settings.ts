import "server-only";
import type { AdvanceAppliesTo, PaymentGatewayMode } from "@/types/domain";
import { createPublicClient } from "@/lib/supabase/public";
import { getPublicSupabaseEnv } from "@/lib/supabase/env";

export interface SiteSettings {
  pendingBlocksDates: boolean;
  defaultIncludedKmPerDay: number | null;
  defaultExtraKmCharge: number | null;
  advanceEnabled: boolean;
  advancePercentage: number;
  advanceAppliesTo: AdvanceAppliesTo;
  bookingHoldMinutes: number;
  paymentGatewayMode: PaymentGatewayMode;
  withDriverAdvanceType: "fixed" | "percentage";
  withDriverAdvanceValue: number | null;
  withDriverUpiQrPath: string | null;
  withDriverUpiQrUrl: string | null;
  withDriverUpiInstructions: string;
  withDriverProofUploadEnabled: boolean;
  rentalConditions: string;
  businessPhone: string;
  businessLocation: string;
  businessHours: string;
}

const FALLBACK_SETTINGS: SiteSettings = {
  pendingBlocksDates: false,
  defaultIncludedKmPerDay: null,
  defaultExtraKmCharge: null,
  advanceEnabled: true,
  advancePercentage: 10,
  advanceAppliesTo: "both",
  bookingHoldMinutes: 15,
  paymentGatewayMode: "manual_qr",
  withDriverAdvanceType: "percentage",
  withDriverAdvanceValue: null,
  withDriverUpiQrPath: null,
  withDriverUpiQrUrl: null,
  withDriverUpiInstructions: "",
  withDriverProofUploadEnabled: true,
  rentalConditions:
    "Original valid Indian driving license required at pickup.\nAll rental charges and refundable security deposits are settled in cash only.\nFuel level to be returned at the same level as pickup.",
  businessPhone: "+91 98XXX XXXXX",
  businessLocation: "Panoor Town, Kannur District, Kerala, India",
  businessHours: "Mon – Sun · 7:00 AM – 9:00 PM IST",
};

function buildPaymentAssetUrl(path: string | null): string | null {
  if (!path) return null;
  const env = getPublicSupabaseEnv();
  if (!env) return null;
  return `${env.url}/storage/v1/object/public/payment-assets/${path}`;
}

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
    advanceEnabled: data.advance_enabled ?? true,
    advancePercentage:
      data.advance_percentage !== undefined
        ? Number(data.advance_percentage)
        : 10,
    advanceAppliesTo: data.advance_applies_to ?? "both",
    bookingHoldMinutes: Number(data.booking_hold_minutes ?? 15),
    paymentGatewayMode: data.payment_gateway_mode ?? "manual_qr",
    withDriverAdvanceType:
      data.with_driver_advance_type === "fixed" ? "fixed" : "percentage",
    withDriverAdvanceValue:
      data.with_driver_advance_value !== null
        ? Number(data.with_driver_advance_value)
        : null,
    withDriverUpiQrPath: data.with_driver_upi_qr_path ?? null,
    withDriverUpiQrUrl: buildPaymentAssetUrl(data.with_driver_upi_qr_path),
    withDriverUpiInstructions: data.with_driver_upi_instructions ?? "",
    withDriverProofUploadEnabled: data.with_driver_proof_upload_enabled ?? true,
    rentalConditions: data.rental_conditions,
    businessPhone: data.business_phone,
    businessLocation: data.business_location,
    businessHours: data.business_hours,
  };
}
