"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/require-admin";
import { createClient } from "@/lib/supabase/server";

const customerUpdateSchema = z.object({
  fullName: z.string().trim().min(2, "Full name is required.").max(100),
  email: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null))
    .refine(
      (v) => !v || z.string().email().safeParse(v).success,
      "Enter a valid email."
    ),
  licenseNumber: z
    .string()
    .trim()
    .max(40)
    .optional()
    .transform((v) => (v && v.length > 0 ? v.toUpperCase() : null)),
  address: z
    .string()
    .trim()
    .max(300)
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null)),
  notes: z
    .string()
    .trim()
    .max(1000)
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null)),
});

export interface CustomerActionState {
  error?: string;
  success?: string;
}

export async function updateCustomerDetails(
  customerId: string,
  _prevState: CustomerActionState,
  formData: FormData
): Promise<CustomerActionState> {
  await requireAdmin();

  if (!z.string().uuid().safeParse(customerId).success) {
    return { error: "Invalid customer ID." };
  }

  const parsed = customerUpdateSchema.safeParse({
    fullName: formData.get("fullName"),
    email: formData.get("email") ?? "",
    licenseNumber: formData.get("licenseNumber") ?? "",
    address: formData.get("address") ?? "",
    notes: formData.get("notes") ?? "",
  });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Please check the fields.",
    };
  }

  const v = parsed.data;
  const supabase = await createClient();

  const { error } = await supabase
    .from("customers")
    .update({
      full_name: v.fullName,
      email: v.email,
      license_number: v.licenseNumber,
      address: v.address,
      notes: v.notes,
    })
    .eq("id", customerId);

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/admin/customers");
  revalidatePath(`/admin/customers/${customerId}`);
  return { success: "Customer record saved." };
}
