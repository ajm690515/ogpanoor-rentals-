import { z } from "zod";

const optionalIsoDate = z
  .string()
  .trim()
  .optional()
  .transform((v) => (v && v.length > 0 ? v : null))
  .refine(
    (v) => !v || /^\d{4}-\d{2}-\d{2}$/.test(v),
    "Enter a valid date (YYYY-MM-DD)."
  );

const optionalNonNegativeInt = z
  .string()
  .trim()
  .optional()
  .transform((v) => {
    if (!v || v.length === 0) return null;
    const num = Number(v);
    return Number.isFinite(num) ? Math.round(num) : Number.NaN;
  })
  .refine(
    (v) => v === null || (Number.isInteger(v) && v >= 0 && v <= 5000000),
    "Enter a valid odometer reading."
  );

export const carComplianceSchema = z.object({
  carId: z.string().uuid("Invalid vehicle ID."),
  currentOdometer: optionalNonNegativeInt,
  nextServiceDate: optionalIsoDate,
  nextServiceOdometer: optionalNonNegativeInt,
  insuranceExpiry: optionalIsoDate,
  roadTaxExpiry: optionalIsoDate,
  fitnessExpiry: optionalIsoDate,
  pollutionExpiry: optionalIsoDate,
});

export const maintenanceRecordSchema = z.object({
  carId: z.string().uuid("Select a valid vehicle."),
  serviceDate: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Select a valid service date."),
  odometer: optionalNonNegativeInt,
  serviceType: z
    .string()
    .trim()
    .min(2, "Enter service type.")
    .max(120, "Service type is too long."),
  cost: z.coerce
    .number()
    .min(0, "Cost cannot be negative.")
    .max(2000000, "Cost exceeds allowed limit."),
  workshop: z
    .string()
    .trim()
    .max(120, "Workshop name is too long.")
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null)),
  notes: z
    .string()
    .trim()
    .max(500, "Notes are too long.")
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null)),
});

export const FUEL_LEVELS = [
  "empty",
  "quarter",
  "half",
  "three_quarter",
  "full",
] as const;

export type FuelLevel = (typeof FUEL_LEVELS)[number];

export const FUEL_LEVEL_LABELS: Record<FuelLevel, string> = {
  empty: "Empty",
  quarter: "1/4 Tank",
  half: "1/2 Tank",
  three_quarter: "3/4 Tank",
  full: "Full Tank",
};

export const bookingInspectionSchema = z.object({
  bookingId: z.string().uuid("Invalid booking ID."),
  stage: z.enum(["pickup", "return"]),
  odometer: optionalNonNegativeInt,
  fuelLevel: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null))
    .refine(
      (v) =>
        v === null ||
        (FUEL_LEVELS as readonly string[]).includes(v),
      "Select a valid fuel level."
    ),
  existingDamageNotes: z
    .string()
    .trim()
    .max(1000, "Damage notes are too long.")
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null)),
  additionalCharges: z.coerce
    .number()
    .min(0, "Additional charges cannot be negative.")
    .max(500000, "Additional charges exceed limit.")
    .default(0),
  inspectedAt: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null)),
  finalChargesApproved: z.boolean().default(false),
});
