import { z } from "zod";

export const EXPENSE_CATEGORIES = [
  "fuel",
  "service",
  "repair",
  "insurance",
  "tires",
  "cleaning",
  "tax_permit",
  "fitness_certificate",
  "staff",
  "marketing",
  "other",
] as const;

export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];

export const EXPENSE_CATEGORY_LABELS: Record<ExpenseCategory, string> = {
  fuel: "Fuel",
  service: "Scheduled Service",
  repair: "Repairs",
  insurance: "Insurance",
  tires: "Tires & Alignment",
  cleaning: "Washing & Detailing",
  tax_permit: "Road Tax & Permit",
  fitness_certificate: "Fitness Certificate",
  staff: "Staff Expenses",
  marketing: "Marketing",
  other: "Other",
};

export const expenseSchema = z.object({
  carId: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null))
    .refine(
      (v) => !v || z.string().uuid().safeParse(v).success,
      "Invalid vehicle selected."
    ),
  category: z.enum(EXPENSE_CATEGORIES),
  amount: z.coerce
    .number()
    .positive("Amount must be greater than zero.")
    .max(2000000, "Amount exceeds allowed limit."),
  expenseDate: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Select a valid expense date."),
  description: z
    .string()
    .trim()
    .min(2, "Enter a short description.")
    .max(200, "Description is too long."),
  vendor: z
    .string()
    .trim()
    .max(100, "Vendor name is too long.")
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null)),
});

export type ExpenseInput = z.infer<typeof expenseSchema>;
