/**
 * Pure helper computing With Driver advance & remaining estimated balance
 * from admin-configured site settings. Never invents defaults.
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
