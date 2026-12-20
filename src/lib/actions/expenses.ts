"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/require-admin";
import { createClient } from "@/lib/supabase/server";
import { logAdminAction } from "@/lib/audit";
import { expenseSchema } from "@/lib/validation/expense";

export interface ExpenseActionState {
  error?: string;
  success?: string;
}

const RECEIPT_MIME_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "application/pdf": "pdf",
};
const MAX_RECEIPT_BYTES = 5 * 1024 * 1024;

export async function createExpense(
  _prevState: ExpenseActionState,
  formData: FormData
): Promise<ExpenseActionState> {
  const admin = await requireAdmin();

  const parsed = expenseSchema.safeParse({
    carId: formData.get("carId") ?? "",
    category: formData.get("category"),
    amount: formData.get("amount"),
    expenseDate: formData.get("expenseDate"),
    description: formData.get("description"),
    vendor: formData.get("vendor") ?? "",
  });

  if (!parsed.success) {
    return {
      error:
        parsed.error.issues[0]?.message ?? "Please check the expense fields.",
    };
  }

  const v = parsed.data;
  const supabase = await createClient();

  let receiptPath: string | null = null;
  const receiptFile = formData.get("receiptFile");
  if (receiptFile instanceof File && receiptFile.size > 0) {
    const ext = RECEIPT_MIME_EXT[receiptFile.type];
    if (!ext) {
      return {
        error: "Bill/receipt must be a JPEG, PNG, WebP, or PDF file.",
      };
    }
    if (receiptFile.size > MAX_RECEIPT_BYTES) {
      return { error: "Bill/receipt file exceeds the 5 MB limit." };
    }

    receiptPath = `expenses/${randomUUID()}.${ext}`;
    const bytes = new Uint8Array(await receiptFile.arrayBuffer());
    const { error: uploadErr } = await supabase.storage
      .from("business-documents")
      .upload(receiptPath, bytes, {
        contentType: receiptFile.type,
        upsert: false,
      });

    if (uploadErr) {
      return { error: `Receipt upload failed: ${uploadErr.message}` };
    }
  }

  const { data: inserted, error } = await supabase
    .from("expenses")
    .insert({
      car_id: v.carId,
      category: v.category,
      amount: Number(v.amount.toFixed(2)),
      expense_date: v.expenseDate,
      description: v.description,
      vendor: v.vendor,
      receipt_path: receiptPath,
      recorded_by: admin.id,
    })
    .select("id")
    .single();

  if (error || !inserted) {
    if (receiptPath) {
      await supabase.storage.from("business-documents").remove([receiptPath]);
    }
    return { error: error?.message ?? "Failed to log expense." };
  }

  await logAdminAction({
    adminId: admin.id,
    action: "expense_created",
    entityType: "expense",
    entityId: inserted.id,
    details: {
      carId: v.carId,
      category: v.category,
      amount: v.amount,
      expenseDate: v.expenseDate,
      hasReceipt: Boolean(receiptPath),
    },
  });

  revalidatePath("/admin");
  revalidatePath("/admin/expenses");
  revalidatePath("/admin/reports");
  return { success: "Expense logged successfully." };
}

export async function deleteExpense(
  expenseId: string
): Promise<{ error?: string }> {
  const admin = await requireAdmin();

  if (!z.string().uuid().safeParse(expenseId).success) {
    return { error: "Invalid expense ID." };
  }

  const supabase = await createClient();
  const { data: existing } = await supabase
    .from("expenses")
    .select("receipt_path, amount, category")
    .eq("id", expenseId)
    .maybeSingle();

  const { error } = await supabase
    .from("expenses")
    .delete()
    .eq("id", expenseId);

  if (error) {
    return { error: error.message };
  }

  if (existing?.receipt_path) {
    await supabase.storage
      .from("business-documents")
      .remove([existing.receipt_path]);
  }

  await logAdminAction({
    adminId: admin.id,
    action: "expense_deleted",
    entityType: "expense",
    entityId: expenseId,
    details: existing
      ? { amount: Number(existing.amount), category: existing.category }
      : {},
  });

  revalidatePath("/admin");
  revalidatePath("/admin/expenses");
  revalidatePath("/admin/reports");
  return {};
}
