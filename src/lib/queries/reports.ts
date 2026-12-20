import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { ExpenseCategory } from "@/lib/validation/expense";
import { addDays, calculateRentalDays, getTodayIST } from "@/lib/utils/format";

export interface VehicleFinancialRow {
  carId: string;
  carName: string;
  plateNumber: string;
  rentalCashCollected: number;
  expensesTotal: number;
  netOperatingResult: number;
  bookingsCount: number;
  daysRented: number;
  daysAvailable: number;
  utilizationPct: number;
}

export interface CategoryExpenseRow {
  category: ExpenseCategory;
  amount: number;
}

export interface CancellationStats {
  totalRequests: number;
  confirmedOrCompleted: number;
  cancelled: number;
  rejected: number;
  pending: number;
  cancellationRatePct: number;
}

export interface FinancialReportSummary {
  fromDate: string;
  toDate: string;
  periodDays: number;
  grossRentalCollected: number;
  refundsTotal: number;
  netRentalRevenue: number;
  depositsCollected: number;
  outstandingPayments: number;
  vehicleExpenses: number;
  generalExpenses: number;
  totalExpenses: number;
  netOperatingResult: number;
  byVehicle: VehicleFinancialRow[];
  byCategory: CategoryExpenseRow[];
  cancellationStats: CancellationStats;
}

export function getDefaultReportRange(): { fromDate: string; toDate: string } {
  const today = getTodayIST();
  return {
    fromDate: `${today.slice(0, 7)}-01`,
    toDate: today,
  };
}

export function getPresetRanges(): {
  label: string;
  from: string;
  to: string;
}[] {
  const today = getTodayIST();
  return [
    { label: "Daily", from: today, to: today },
    { label: "Weekly", from: addDays(today, -6), to: today },
    { label: "Monthly", from: `${today.slice(0, 7)}-01`, to: today },
    { label: "Yearly", from: `${today.slice(0, 4)}-01-01`, to: today },
  ];
}

function overlapDays(
  pickupDate: string,
  returnDate: string,
  periodStart: string,
  periodEndExclusive: string
): number {
  const start = pickupDate > periodStart ? pickupDate : periodStart;
  const end = returnDate < periodEndExclusive ? returnDate : periodEndExclusive;
  if (end <= start) return 0;
  return calculateRentalDays(start, end);
}

export async function getFinancialReport(
  rawFrom?: string,
  rawTo?: string
): Promise<FinancialReportSummary> {
  const defaults = getDefaultReportRange();
  const isoRegex = /^\d{4}-\d{2}-\d{2}$/;
  const fromDate =
    rawFrom && isoRegex.test(rawFrom) ? rawFrom : defaults.fromDate;
  const toDate = rawTo && isoRegex.test(rawTo) ? rawTo : defaults.toDate;
  const safeToDate = toDate >= fromDate ? toDate : fromDate;
  const periodEndExclusive = addDays(safeToDate, 1);
  const periodDays = Math.max(1, calculateRentalDays(fromDate, periodEndExclusive));

  const supabase = await createClient();

  const [carsRes, paymentsRes, expensesRes, periodBookingsRes, allBookingsRes, allPaymentsRes] =
    await Promise.all([
      supabase
        .from("cars")
        .select("id, name, plate_number")
        .order("name", { ascending: true }),
      supabase
        .from("cash_payments")
        .select(
          `
          amount,
          payment_type,
          paid_at,
          bookings ( car_id )
        `
        )
        .eq("is_voided", false)
        .gte("paid_at", fromDate)
        .lte("paid_at", safeToDate),
      supabase
        .from("expenses")
        .select("car_id, category, amount, expense_date")
        .gte("expense_date", fromDate)
        .lte("expense_date", safeToDate),
      // Bookings overlapping [fromDate, periodEndExclusive) for utilization & cancellation stats
      supabase
        .from("bookings")
        .select("car_id, booking_status, pickup_date, return_date")
        .lt("pickup_date", periodEndExclusive)
        .gt("return_date", fromDate),
      // Current live outstanding balances across confirmed/active/completed bookings
      supabase
        .from("bookings")
        .select("id, total_amount, booking_status")
        .in("booking_status", ["confirmed", "active", "completed"]),
      supabase
        .from("cash_payments")
        .select("booking_id, amount, payment_type")
        .eq("is_voided", false),
    ]);

  const vehicleMap = new Map<string, VehicleFinancialRow>();
  for (const car of carsRes.data ?? []) {
    vehicleMap.set(car.id, {
      carId: car.id,
      carName: car.name,
      plateNumber: car.plate_number,
      rentalCashCollected: 0,
      expensesTotal: 0,
      netOperatingResult: 0,
      bookingsCount: 0,
      daysRented: 0,
      daysAvailable: periodDays,
      utilizationPct: 0,
    });
  }

  let grossRentalCollected = 0;
  let refundsTotal = 0;
  let depositsCollected = 0;

  for (const p of paymentsRes.data ?? []) {
    const amount = Number(p.amount);
    const booking = p.bookings as { car_id: string } | null;
    const carRow = booking?.car_id ? vehicleMap.get(booking.car_id) : undefined;

    if (
      p.payment_type === "advance" ||
      p.payment_type === "rental_balance" ||
      p.payment_type === "full_payment"
    ) {
      grossRentalCollected += amount;
      if (carRow) carRow.rentalCashCollected += amount;
    } else if (p.payment_type === "refund") {
      refundsTotal += amount;
      if (carRow) carRow.rentalCashCollected -= amount;
    } else if (p.payment_type === "deposit") {
      depositsCollected += amount;
    }
  }

  let vehicleExpenses = 0;
  let generalExpenses = 0;
  const categoryTotals = new Map<ExpenseCategory, number>();

  for (const e of expensesRes.data ?? []) {
    const amount = Number(e.amount);
    categoryTotals.set(
      e.category,
      (categoryTotals.get(e.category) ?? 0) + amount
    );

    if (e.car_id) {
      vehicleExpenses += amount;
      const carRow = vehicleMap.get(e.car_id);
      if (carRow) carRow.expensesTotal += amount;
    } else {
      generalExpenses += amount;
    }
  }

  // Utilization & cancellation stats for bookings overlapping the selected period
  let confirmedOrCompleted = 0;
  let cancelled = 0;
  let rejected = 0;
  let pending = 0;

  for (const b of periodBookingsRes.data ?? []) {
    if (
      b.booking_status === "confirmed" ||
      b.booking_status === "active" ||
      b.booking_status === "completed"
    ) {
      confirmedOrCompleted += 1;
      const carRow = vehicleMap.get(b.car_id);
      if (carRow) {
        carRow.bookingsCount += 1;
        carRow.daysRented += overlapDays(
          b.pickup_date,
          b.return_date,
          fromDate,
          periodEndExclusive
        );
      }
    } else if (b.booking_status === "cancelled") {
      cancelled += 1;
    } else if (b.booking_status === "rejected") {
      rejected += 1;
    } else if (b.booking_status === "pending") {
      pending += 1;
    }
  }

  const totalRequests = confirmedOrCompleted + cancelled + rejected + pending;
  const cancellationRatePct =
    totalRequests > 0 ? Math.round((cancelled / totalRequests) * 100) : 0;

  // Live outstanding customer payments (net of refunds, excluding refundable deposits)
  const netPaidByBooking = new Map<string, number>();
  for (const p of allPaymentsRes.data ?? []) {
    const amt = Number(p.amount);
    let delta = 0;
    if (
      p.payment_type === "advance" ||
      p.payment_type === "rental_balance" ||
      p.payment_type === "full_payment"
    ) {
      delta = amt;
    } else if (p.payment_type === "refund") {
      delta = -amt;
    }
    if (delta !== 0) {
      netPaidByBooking.set(
        p.booking_id,
        (netPaidByBooking.get(p.booking_id) ?? 0) + delta
      );
    }
  }

  let outstandingPayments = 0;
  for (const b of allBookingsRes.data ?? []) {
    const paid = netPaidByBooking.get(b.id) ?? 0;
    outstandingPayments += Math.max(0, Number(b.total_amount) - paid);
  }

  const byVehicle = Array.from(vehicleMap.values()).map((row) => {
    const cappedRented = Math.min(periodDays, row.daysRented);
    return {
      ...row,
      daysRented: cappedRented,
      daysAvailable: Math.max(0, periodDays - cappedRented),
      utilizationPct: Math.round((cappedRented / periodDays) * 100),
      netOperatingResult: row.rentalCashCollected - row.expensesTotal,
    };
  });

  const byCategory = Array.from(categoryTotals.entries())
    .map(([category, amount]) => ({ category, amount }))
    .sort((a, b) => b.amount - a.amount);

  const netRentalRevenue = grossRentalCollected - refundsTotal;
  const totalExpenses = vehicleExpenses + generalExpenses;
  const netOperatingResult = netRentalRevenue - totalExpenses;

  return {
    fromDate,
    toDate: safeToDate,
    periodDays,
    grossRentalCollected,
    refundsTotal,
    netRentalRevenue,
    depositsCollected,
    outstandingPayments,
    vehicleExpenses,
    generalExpenses,
    totalExpenses,
    netOperatingResult,
    byVehicle,
    byCategory,
    cancellationStats: {
      totalRequests,
      confirmedOrCompleted,
      cancelled,
      rejected,
      pending,
      cancellationRatePct,
    },
  };
}
