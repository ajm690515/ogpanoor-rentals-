import { z } from "zod";

export const CAR_CATEGORIES = ["Hatchback", "Sedan", "SUV", "MPV"] as const;
export const TRANSMISSIONS = ["Manual", "Automatic"] as const;
export const FUEL_TYPES = ["Petrol", "Diesel", "Hybrid", "Electric"] as const;
export const CAR_STATUSES = ["available", "maintenance", "retired"] as const;

export const ALLOWED_CAR_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;
export const MAX_CAR_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

export function slugifyCarName(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export const carFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Vehicle name must be at least 2 characters.")
    .max(100, "Vehicle name is too long."),
  slug: z
    .string()
    .trim()
    .min(2, "Slug is required.")
    .max(100, "Slug is too long.")
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      "Slug must contain only lowercase letters, numbers, and hyphens."
    ),
  brand: z
    .string()
    .trim()
    .min(2, "Brand is required.")
    .max(60, "Brand is too long."),
  model: z
    .string()
    .trim()
    .min(1, "Model is required.")
    .max(80, "Model is too long."),
  year: z.coerce
    .number()
    .int("Year must be a whole number.")
    .min(2000, "Year must be 2000 or later.")
    .max(2035, "Year must be 2035 or earlier."),
  plateNumber: z
    .string()
    .trim()
    .toUpperCase()
    .min(4, "Plate number is required.")
    .max(25, "Plate number is too long."),
  category: z.enum(CAR_CATEGORIES),
  transmission: z.enum(TRANSMISSIONS),
  fuelType: z.enum(FUEL_TYPES),
  seats: z.coerce
    .number()
    .int("Seats must be a whole number.")
    .min(2, "Minimum 2 seats.")
    .max(12, "Maximum 12 seats."),
  dailyRate: z.coerce
    .number()
    .positive("Daily rate must be greater than zero.")
    .max(100000, "Daily rate exceeds limit."),
  securityDeposit: z.coerce
    .number()
    .min(0, "Security deposit cannot be negative.")
    .max(500000, "Security deposit exceeds limit."),
  includedKmPerDay: z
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
      "Enter a valid non-negative KM limit or leave blank."
    ),
  extraKmCharge: z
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
      "Enter a valid non-negative extra KM charge or leave blank."
    ),
  withDriverRatePerKm: z
    .string()
    .trim()
    .optional()
    .transform((v) => {
      if (!v || v.length === 0) return null;
      const n = Number(v);
      return Number.isFinite(n) && n > 0 ? n : Number.NaN;
    })
    .refine(
      (v) => v === null || !Number.isNaN(v),
      "Enter a positive per-KM rate for With Driver or leave blank."
    ),
  status: z.enum(CAR_STATUSES),
  description: z.string().trim().max(2000, "Description is too long.").default(""),
  featuresText: z.string().trim().max(1000).default(""),
  isPublished: z.boolean().default(false),
  showOnHomepage: z.boolean().default(true),
});

export type CarFormInput = z.infer<typeof carFormSchema>;

export function parseFeaturesList(raw: string): string[] {
  return raw
    .split(/[,\n]/)
    .map((item) => item.trim())
    .filter((item) => item.length > 0)
    .slice(0, 20);
}

export function getExtensionForImageMime(mimeType: string): string | null {
  switch (mimeType) {
    case "image/jpeg":
      return "jpg";
    case "image/png":
      return "png";
    case "image/webp":
      return "webp";
    default:
      return null;
  }
}
