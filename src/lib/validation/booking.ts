import { z } from "zod";
import { getTodayIST } from "@/lib/utils/format";

export const ALLOWED_LICENSE_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
] as const;

export const MAX_LICENSE_FILE_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_RENTAL_DAYS = 90;

const isoDateRegex = /^\d{4}-\d{2}-\d{2}$/;

export function normalizePhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  // Keep leading +91 normalized cleanly for Indian numbers
  if (digits.length === 12 && digits.startsWith("91")) {
    return `+${digits}`;
  }
  if (digits.length === 10) {
    return `+91${digits}`;
  }
  return raw.trim();
}

export const guestBookingSchema = z
  .object({
    carId: z.string().uuid("Invalid vehicle selected."),
    pickupDate: z
      .string()
      .trim()
      .regex(isoDateRegex, "Select a valid pickup date."),
    returnDate: z
      .string()
      .trim()
      .regex(isoDateRegex, "Select a valid return date."),
    rentalType: z.enum(["with_driver", "without_driver"], {
      errorMap: () => ({
        message: "Please select With Driver or Without Driver (Self Drive).",
      }),
    }),
    estimatedKm: z
      .string()
      .trim()
      .optional()
      .transform((val) => {
        if (!val || val.length === 0) return undefined;
        const n = Number(val);
        return Number.isFinite(n) ? Number(n.toFixed(2)) : Number.NaN;
      })
      .refine(
        (val) =>
          val === undefined ||
          (!Number.isNaN(val) && val > 0 && val <= 50000),
        "Enter a valid estimated travel distance in KM (1 – 50,000)."
      ),
    advanceUtrNumber: z
      .string()
      .trim()
      .max(64, "UTR / reference number is too long.")
      .optional()
      .transform((val) => (val && val.length > 0 ? val.toUpperCase() : undefined)),
    fullName: z
      .string()
      .trim()
      .min(2, "Enter your full name.")
      .max(100, "Name is too long."),
    phone: z
      .string()
      .trim()
      .min(8, "Enter a valid phone number.")
      .max(20, "Phone number is too long.")
      .refine((val) => {
        const digits = val.replace(/\D/g, "");
        return digits.length >= 10 && digits.length <= 15;
      }, "Enter a valid 10–15 digit phone number."),
    email: z
      .string()
      .trim()
      .optional()
      .transform((val) => (val && val.length > 0 ? val : undefined))
      .refine(
        (val) => !val || z.string().email().safeParse(val).success,
        "Enter a valid email address."
      ),
    licenseNumber: z
      .string()
      .trim()
      .max(40, "License number is too long.")
      .optional()
      .transform((val) => (val && val.length > 0 ? val.toUpperCase() : undefined)),
    pickupLocation: z
      .string()
      .trim()
      .max(140, "Pickup location is too long.")
      .optional()
      .transform((val) => (val && val.length > 0 ? val : undefined)),
    customerNotes: z
      .string()
      .trim()
      .max(500, "Notes must be under 500 characters.")
      .optional()
      .transform((val) => (val && val.length > 0 ? val : undefined)),
    // Honeypot field — must stay empty for real users
    website: z.string().max(0, "Spam detected.").optional().default(""),
  })
  .superRefine((data, ctx) => {
    const today = getTodayIST();
    if (data.pickupDate < today) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["pickupDate"],
        message: "Pickup date cannot be in the past.",
      });
    }
    if (data.returnDate <= data.pickupDate) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["returnDate"],
        message: "Return date must be after the pickup date.",
      });
    }

    if (data.rentalType === "with_driver" && !data.estimatedKm) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["estimatedKm"],
        message: "Enter your estimated travel distance in kilometres.",
      });
    }

    const start = Date.parse(`${data.pickupDate}T00:00:00Z`);
    const end = Date.parse(`${data.returnDate}T00:00:00Z`);
    if (!Number.isNaN(start) && !Number.isNaN(end)) {
      const days = Math.round((end - start) / (1000 * 60 * 60 * 24));
      if (days > MAX_RENTAL_DAYS) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["returnDate"],
          message: `Maximum online booking request length is ${MAX_RENTAL_DAYS} days. Contact us for longer rentals.`,
        });
      }
    }
  });

export function getExtensionForLicenseMime(mimeType: string): string | null {
  switch (mimeType) {
    case "image/jpeg":
      return "jpg";
    case "image/png":
      return "png";
    case "image/webp":
      return "webp";
    case "application/pdf":
      return "pdf";
    default:
      return null;
  }
}

/**
 * Checks half-open '[)' overlap: [aStart, aEnd) overlaps [bStart, bEnd)
 * iff aStart < bEnd && bStart < aEnd.
 */
export function rangesOverlapHalfOpen(
  aStart: string,
  aEnd: string,
  bStart: string,
  bEnd: string
): boolean {
  return aStart < bEnd && bStart < aEnd;
}
