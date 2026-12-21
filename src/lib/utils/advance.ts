import type { AdvanceAppliesTo, RentalType } from "@/types/domain";

/**
 * Computes advance amount & remaining estimated balance for ANY rental type
 * using admin-configured PAYMENT SETTINGS (default 10% across both Self Drive & With Driver).
 */
export function computeAdvanceBreakdown(params: {
  estimatedTotal: number;
  rentalType: RentalType;
  advanceEnabled: boolean;
  advancePercentage: number;
  advanceAppliesTo: AdvanceAppliesTo;
}): {
  advanceRequired: number;
  remainingBalance: number;
  advancePercentageApplied: number;
  applies: boolean;
} {
  const total = Math.max(0, Number(params.estimatedTotal.toFixed(2)));
  const applies =
    params.advanceEnabled &&
    params.advancePercentage > 0 &&
    (params.advanceAppliesTo === "both" ||
      (params.advanceAppliesTo === "with_driver_only" &&
        params.rentalType === "with_driver") ||
      (params.advanceAppliesTo === "self_drive_only" &&
        params.rentalType === "without_driver"));

  if (!applies || total <= 0) {
    return {
      advanceRequired: 0,
      remainingBalance: total,
      advancePercentageApplied: 0,
      applies: false,
    };
  }

  const pct = Math.min(100, Math.max(0, params.advancePercentage));
  const advanceRequired = Math.min(total, Number(((total * pct) / 100).toFixed(2)));
  const remainingBalance = Math.max(
    0,
    Number((total - advanceRequired).toFixed(2))
  );

  return {
    advanceRequired,
    remainingBalance,
    advancePercentageApplied: pct,
    applies: true,
  };
}

/**
 * Pure helper computing With Driver advance & remaining estimated balance
 * from admin-configured site settings. Preserved for backwards compatibility.
 */
export function computeWithDriverAdvance(params: {
  estimatedTotal: number;
  advanceType: "fixed" | "percentage";
  advanceValue: number | null;
}): { advanceRequired: number; remainingBalance: number } {
  const total = Math.max(0, Number(params.estimatedTotal.toFixed(2)));
  if (params.advanceValue === null || params.advanceValue <= 0 || total <= 0) {
    return { advanceRequired: 0, remainingBalance: total };
  }

  const raw =
    params.advanceType === "fixed"
      ? params.advanceValue
      : (total * params.advanceValue) / 100;

  const advanceRequired = Math.min(total, Number(raw.toFixed(2)));
  const remainingBalance = Math.max(
    0,
    Number((total - advanceRequired).toFixed(2))
  );

  return { advanceRequired, remainingBalance };
}
