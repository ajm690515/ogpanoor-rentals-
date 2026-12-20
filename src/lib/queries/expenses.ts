import "server-only";
import { createClient } from "@/lib/supabase/server";
import {
  EXPENSE_CATEGORIES,
  type ExpenseCategory,
} from "@/lib/validation/expense";
import { getTodayIST } from "@/lib/utils/format";

export interface ExpenseListItem {
  id: string;
  carId: string | null;
  carName: string | null;
  category: ExpenseCategory;
  amount: number;
  expenseDate: string;
  description: string;
  vendor: string | null;
  receiptSignedUrl: string | null;
  createdAt: string;
}

export interface ExpensePeriodTotals {
  dailyTotal: number;
  monthlyTotal: number;
  yearlyTotal: number;
  allTimeRevenueNet: number;
  allTimeExpenses: number;
  netOperatingResult: number;
}

export async function getAdminExpenses(filters?: {
  carId?: string;
  category?: string;
}): Promise<ExpenseListItem[]> {
  const supabase = await createClient();

  let query = supabase
    .from("expenses")
    .select(
      `
      *,
      cars ( name )
    `
    )
    .order("expense_date", { ascending: false })
    .order("created_at", { ascending: false });

  if (filters?.carId === "general") {
    query = query.is("car_id", null);
  } else if (filters?.carId && filters.carId !== "all") {
    query = query.eq("car_id", filters.carId);
  }

  if (
    filters?.category &&
    (EXPENSE_CATEGORIES as readonly string[]).includes(filters.category)
  ) {
    query = query.eq("category", filters.category as ExpenseCategory);
  }

  const { data, error } = await query;
  if (error || !data) {
    throw new Error(error?.message ?? "Failed to load expenses.");
  }

  // Batch generate 5-minute signed URLs for private receipt attachments
  const receiptPaths = data
    .map((r) => r.receipt_path)
    .filter((p): p is string => Boolean(p));
  const signedMap = new Map<string, string>();
  if (receiptPaths.length > 0) {
    const { data: signed } = await supabase.storage
      .from("business-documents")
      .createSignedUrls(receiptPaths, 300);
    for (const item of signed ?? []) {
      if (item.path && item.signedUrl) {
        signedMap.set(item.path, item.signedUrl);
      }
    }
  }

  return data.map((row) => {
    const car = row.cars as { name: string } | null;
    return {
      id: row.id,
      carId: row.car_id,
      carName: car?.name ?? null,
      category: row.category,
      amount: Number(row.amount),
      expenseDate: row.expense_date,
      description: row.description,
      vendor: row.vendor,
      receiptSignedUrl: row.receipt_path
        ? (signedMap.get(row.receipt_path) ?? null)
        : null,
      createdAt: row.created_at,
    };
  });
}

export async function getExpensePeriodTotals(): Promise<ExpensePeriodTotals> {
  const supabase = await createClient();
  const today = getTodayIST();
  const monthPrefix = today.slice(0, 7);
  const yearPrefix = today.slice(0, 4);

  const [expensesRes, paymentsRes] = await Promise.all([
    supabase.from("expenses").select("amount, expense_date"),
    supabase
      .from("cash_payments")
      .select("amount, payment_type")
      .eq("is_voided", false),
  ]);

  let dailyTotal = 0;
  let monthlyTotal = 0;
  let yearlyTotal = 0;
  let allTimeExpenses = 0;

  for (const e of expensesRes.data ?? []) {
    const amt = Number(e.amount);
    allTimeExpenses += amt;
    if (e.expense_date === today) dailyTotal += amt;
    if (e.expense_date.startsWith(monthPrefix)) monthlyTotal += amt;
    if (e.expense_date.startsWith(yearPrefix)) yearlyTotal += amt;
  }

  let allTimeRevenueNet = 0;
  for (const p of paymentsRes.data ?? []) {
    const amt = Number(p.amount);
    if (
      p.payment_type === "advance" ||
      p.payment_type === "rental_balance" ||
      p.payment_type === "full_payment"
    ) {
      allTimeRevenueNet += amt;
    } else if (p.payment_type === "refund") {
      allTimeRevenueNet -= amt;
    }
  }

  return {
    dailyTotal,
    monthlyTotal,
    yearlyTotal,
    allTimeRevenueNet,
    allTimeExpenses,
    netOperatingResult: allTimeRevenueNet - allTimeExpenses,
  };
}
