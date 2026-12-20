import "server-only";
import { createClient } from "@/lib/supabase/server";
import { addDays, getTodayIST } from "@/lib/utils/format";

export interface DocumentReminderItem {
  carId: string;
  carName: string;
  plateNumber: string;
  label: string;
  dueDate: string;
  isOverdue: boolean;
}

export interface BusinessOverviewMetrics {
  todayCollection: number;
  yesterdayCollection: number;
  monthCollection: number;
  totalRevenue: number;
  outstandingPayments: number;
  totalExpenses: number;
  netOperatingResult: number;
  totalVehicles: number;
  runningVehicles: number;
  availableVehicles: number;
  maintenanceVehicles: number;
  upcomingReturnsCount: number;
  overdueVehiclesCount: number;
  todayNewBookings: number;
  reminders: DocumentReminderItem[];
}

function getDateIST(isoTimestamp: string): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date(isoTimestamp));
  const y = parts.find((p) => p.type === "year")?.value ?? "";
  const m = parts.find((p) => p.type === "month")?.value ?? "";
  const d = parts.find((p) => p.type === "day")?.value ?? "";
  return `${y}-${m}-${d}`;
}

export async function getBusinessOverviewMetrics(): Promise<BusinessOverviewMetrics> {
  const supabase = await createClient();
  const today = getTodayIST();
  const yesterday = addDays(today, -1);
  const monthPrefix = today.slice(0, 7);
  const upcomingCutoff = addDays(today, 3);
  const reminderCutoff = addDays(today, 30);

  const [carsRes, bookingsRes, paymentsRes, expensesRes] = await Promise.all([
    supabase
      .from("cars")
      .select(
        "id, name, plate_number, status, next_service_date, insurance_expiry, road_tax_expiry, fitness_expiry, pollution_expiry"
      ),
    supabase
      .from("bookings")
      .select(
        "id, car_id, pickup_date, return_date, total_amount, booking_status, created_at"
      ),
    supabase
      .from("cash_payments")
      .select("booking_id, amount, payment_type, paid_at, is_voided")
      .eq("is_voided", false),
    supabase.from("expenses").select("amount"),
  ]);

  const cars = carsRes.data ?? [];
  const bookings = bookingsRes.data ?? [];
  const payments = paymentsRes.data ?? [];
  const expenses = expensesRes.data ?? [];

  // Real cash collections (net rental cash — excludes refundable deposits!)
  let todayCollection = 0;
  let yesterdayCollection = 0;
  let monthCollection = 0;
  let totalRevenue = 0;
  const netPaidByBooking = new Map<string, number>();

  for (const p of payments) {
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

    if (delta === 0) continue;

    totalRevenue += delta;
    if (p.paid_at === today) todayCollection += delta;
    if (p.paid_at === yesterday) yesterdayCollection += delta;
    if (p.paid_at.startsWith(monthPrefix)) monthCollection += delta;

    netPaidByBooking.set(
      p.booking_id,
      (netPaidByBooking.get(p.booking_id) ?? 0) + delta
    );
  }

  // Outstanding balances across confirmed / active / completed bookings
  let outstandingPayments = 0;
  const runningCarIds = new Set<string>();
  let upcomingReturnsCount = 0;
  let overdueVehiclesCount = 0;
  let todayNewBookings = 0;

  for (const b of bookings) {
    if (getDateIST(b.created_at) === today) {
      todayNewBookings += 1;
    }

    if (
      b.booking_status === "confirmed" ||
      b.booking_status === "active" ||
      b.booking_status === "completed"
    ) {
      const paid = netPaidByBooking.get(b.id) ?? 0;
      const due = Math.max(0, Number(b.total_amount) - paid);
      outstandingPayments += due;
    }

    if (
      b.booking_status === "active" ||
      (b.booking_status === "confirmed" &&
        b.pickup_date <= today &&
        b.return_date > today)
    ) {
      runningCarIds.add(b.car_id);
    }

    if (
      (b.booking_status === "active" || b.booking_status === "confirmed") &&
      b.return_date >= today &&
      b.return_date <= upcomingCutoff
    ) {
      upcomingReturnsCount += 1;
    }

    if (b.booking_status === "active" && b.return_date < today) {
      overdueVehiclesCount += 1;
    }
  }

  const totalExpenses = expenses.reduce((sum, e) => sum + Number(e.amount), 0);
  const netOperatingResult = totalRevenue - totalExpenses;

  const activeFleetCars = cars.filter((c) => c.status !== "retired");
  const maintenanceVehicles = activeFleetCars.filter(
    (c) => c.status === "maintenance"
  ).length;
  const runningVehicles = activeFleetCars.filter(
    (c) => c.status !== "maintenance" && runningCarIds.has(c.id)
  ).length;
  const availableVehicles = Math.max(
    0,
    activeFleetCars.length - maintenanceVehicles - runningVehicles
  );

  // Upcoming & overdue document/service reminders (within 30 days)
  const reminders: DocumentReminderItem[] = [];
  for (const car of activeFleetCars) {
    const checks: { label: string; due: string | null }[] = [
      { label: "Next Service", due: car.next_service_date },
      { label: "Insurance Expiry", due: car.insurance_expiry },
      { label: "Road Tax Expiry", due: car.road_tax_expiry },
      { label: "Fitness Expiry", due: car.fitness_expiry },
      { label: "Pollution (PUC) Expiry", due: car.pollution_expiry },
    ];
    for (const item of checks) {
      if (item.due && item.due <= reminderCutoff) {
        reminders.push({
          carId: car.id,
          carName: car.name,
          plateNumber: car.plate_number,
          label: item.label,
          dueDate: item.due,
          isOverdue: item.due < today,
        });
      }
    }
  }

  reminders.sort((a, b) => a.dueDate.localeCompare(b.dueDate));

  return {
    todayCollection,
    yesterdayCollection,
    monthCollection,
    totalRevenue,
    outstandingPayments,
    totalExpenses,
    netOperatingResult,
    totalVehicles: activeFleetCars.length,
    runningVehicles,
    availableVehicles,
    maintenanceVehicles,
    upcomingReturnsCount,
    overdueVehiclesCount,
    todayNewBookings,
    reminders,
  };
}
