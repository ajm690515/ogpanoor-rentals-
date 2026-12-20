import { z } from "zod";

export const PAYMENT_TYPES = [
  "advance",
  "rental_balance",
  "full_payment",
  "deposit",
  "refund",
] as const;

export type CashPaymentType = (typeof PAYMENT_TYPES)[number];

export const PAYMENT_TYPE_LABELS: Record<CashPaymentType, string> = {
  advance: "Advance",
  rental_balance: "Rental Balance",
  full_payment: "Full Payment",
  deposit: "Security Deposit",
  refund: "Refund",
};

export const cashPaymentSchema = z.object({
  bookingId: z.string().uuid("Invalid booking ID."),
  amount: z.coerce
    .number()
    .positive("Amount must be greater than zero.")
    .max(500000, "Amount exceeds allowed limit."),
  paymentType: z.enum(PAYMENT_TYPES),
  paidAt: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Select a valid payment date."),
  receiptNumber: z
    .string()
    .trim()
    .max(40, "Receipt number is too long.")
    .optional()
    .transform((v) => (v && v.length > 0 ? v.toUpperCase() : null)),
  notes: z
    .string()
    .trim()
    .max(300, "Notes must be under 300 characters.")
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null)),
});

export type CashPaymentInput = z.infer<typeof cashPaymentSchema>;
