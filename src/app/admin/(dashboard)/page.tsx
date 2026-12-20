import Link from "next/link";
import type { Metadata } from "next";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Banknote,
  CalendarClock,
  CalendarPlus,
  CarFront,
  CheckCircle2,
  Clock,
  Receipt,
  TrendingUp,
  Wallet,
  Wrench,
} from "lucide-react";
import { getBusinessOverviewMetrics } from "@/lib/queries/business-overview";
import { getAdminBookings } from "@/lib/queries/admin-bookings";
import { formatDate, formatINR } from "@/lib/utils/format";
import {
  BookingStatusBadge,
  PaymentStatusBadge,
} from "@/components/ui/StatusBadge";

export const metadata: Metadata = {
  title: "Business Overview",
};

export default async function AdminOverviewPage() {
  const [m, recentBookings] = await Promise.all([
    getBusinessOverviewMetrics(),
    getAdminBookings(),
  ]);

  const financialCards = [
    { label: "Today's Collection", value: formatINR(m.todayCollection), icon: Wallet, tone: "text-emerald-300" },
    { label: "Yesterday's Collection", value: formatINR(m.yesterdayCollection), icon: Banknote, tone: "text-slate-100" },
    { label: "This Month's Collection", value: formatINR(m.monthCollection), icon: TrendingUp, tone: "text-amber-300" },
    { label: "Total Revenue (Cash)", value: formatINR(m.totalRevenue), icon: TrendingUp, tone: "text-emerald-300" },
    { label: "Outstanding Payments", value: formatINR(m.outstandingPayments), icon: Clock, tone: "text-amber-300" },
    { label: "Total Expenses", value: formatINR(m.totalExpenses), icon: Receipt, tone: "text-rose-300" },
    {
      label: "Net Operating Result",
      value: formatINR(m.netOperatingResult),
      icon: TrendingUp,
      tone: m.netOperatingResult >= 0 ? "text-emerald-300" : "text-rose-300",
    },
  ];

  const fleetCards = [
    { label: "Total Vehicles", value: `${m.totalVehicles}`, icon: CarFront, tone: "text-white" },
    { label: "Running / Rented", value: `${m.runningVehicles}`, icon: Activity, tone: "text-indigo-300" },
    { label: "Currently Available", value: `${m.availableVehicles}`, icon: CheckCircle2, tone: "text-emerald-300" },
    { label: "Under Maintenance", value: `${m.maintenanceVehicles}`, icon: Wrench, tone: "text-amber-300" },
    { label: "Upcoming Returns (3d)", value: `${m.upcomingReturnsCount}`, icon: CalendarClock, tone: "text-sky-300" },
    { label: "Overdue Vehicles", value: `${m.overdueVehiclesCount}`, icon: AlertTriangle, tone: m.overdueVehiclesCount > 0 ? "text-rose-400" : "text-slate-300" },
    { label: "Today's New Bookings", value: `${m.todayNewBookings}`, icon: CalendarPlus, tone: "text-amber-300" },
  ];

  return (
    <div className="space-y-8">
      {/* Dark Navy Hero Header + 14 Live KPIs */}
      <section className="rounded-3xl border border-slate-800 bg-slate-950 p-5 text-white shadow-xl sm:p-7">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-800 pb-5 sm:flex-row sm:items-end">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-amber-400">
              Live Business Overview
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
              OGPANOOR RENTALS Command Center
            </h1>
            <p className="mt-1 text-xs text-slate-400">
              All collection figures use real recorded cash payments (net of
              refunds; refundable deposits excluded). Net Operating Result =
              Revenue − Expenses.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/admin/collections"
              className="rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400"
            >
              + Record Cash
            </Link>
            <Link
              href="/admin/calendar"
              className="rounded-xl border border-slate-700 bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:border-amber-400/50"
            >
              Calendar
            </Link>
          </div>
        </div>

        {/* 7 Financial Metrics */}
        <h2 className="mt-5 text-[11px] font-semibold uppercase tracking-widest text-slate-400">
          Cash &amp; Profitability
        </h2>
        <div className="mt-2.5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
          {financialCards.map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.label}
                className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] leading-tight text-slate-400">
                    {card.label}
                  </p>
                  <Icon className="h-3.5 w-3.5 shrink-0 text-amber-400/80" />
                </div>
                <p
                  className={`tabular-nums mt-2 text-lg font-bold ${card.tone}`}
                >
                  {card.value}
                </p>
              </div>
            );
          })}
        </div>

        {/* 7 Fleet & Operations Metrics */}
        <h2 className="mt-6 text-[11px] font-semibold uppercase tracking-widest text-slate-400">
          Fleet &amp; Operations
        </h2>
        <div className="mt-2.5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
          {fleetCards.map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.label}
                className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] leading-tight text-slate-400">
                    {card.label}
                  </p>
                  <Icon className="h-3.5 w-3.5 shrink-0 text-amber-400/80" />
                </div>
                <p
                  className={`tabular-nums mt-2 text-2xl font-bold ${card.tone}`}
                >
                  {card.value}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Maintenance & Document Reminders */}
      {m.reminders.length > 0 && (
        <section className="rounded-2xl border border-amber-300 bg-amber-50 p-5 shadow-sm">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
            <h2 className="flex items-center gap-2 text-sm font-bold text-amber-950">
              <AlertTriangle className="h-4 w-4 text-amber-700" />
              Upcoming &amp; Overdue Vehicle Reminders ({m.reminders.length})
            </h2>
            <Link
              href="/admin/maintenance"
              className="text-xs font-semibold text-amber-900 underline"
            >
              Manage Maintenance →
            </Link>
          </div>
          <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {m.reminders.slice(0, 6).map((r) => (
              <div
                key={`${r.carId}-${r.label}`}
                className="flex items-center justify-between rounded-xl border border-amber-200 bg-white px-3.5 py-2.5 text-xs"
              >
                <div>
                  <p className="font-semibold text-slate-900">{r.carName}</p>
                  <p className="text-slate-600">{r.label}</p>
                </div>
                <span
                  className={`rounded-full px-2.5 py-0.5 font-mono text-[11px] font-semibold ${
                    r.isOverdue
                      ? "bg-rose-100 text-rose-800"
                      : "bg-amber-100 text-amber-900"
                  }`}
                >
                  {r.isOverdue ? "OVERDUE " : ""}
                  {formatDate(r.dueDate)}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Recent Bookings */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col justify-between gap-2 border-b border-slate-100 px-6 py-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Recent Bookings
            </h2>
            <p className="text-xs text-slate-500">
              Booking status and cash payment status are tracked independently.
            </p>
          </div>
          <div className="flex items-center gap-4">
            <Link
              href="/admin/fleet"
              className="text-xs font-semibold text-amber-700 hover:underline"
            >
              Fleet Status
            </Link>
            <Link
              href="/admin/bookings"
              className="inline-flex items-center gap-1 text-xs font-semibold text-slate-900 hover:text-amber-700"
            >
              View All
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        {recentBookings.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            No bookings recorded yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-6 py-3">Ref</th>
                  <th className="px-6 py-3">Vehicle</th>
                  <th className="px-6 py-3">Customer</th>
                  <th className="px-6 py-3">Dates</th>
                  <th className="px-6 py-3 text-right">Total</th>
                  <th className="px-6 py-3">Booking</th>
                  <th className="px-6 py-3">Payment</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentBookings.slice(0, 6).map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50/70">
                    <td className="px-6 py-3.5 font-mono text-xs font-semibold">
                      <Link
                        href={`/admin/bookings/${row.id}`}
                        className="text-amber-700 hover:underline"
                      >
                        {row.bookingRef}
                      </Link>
                    </td>
                    <td className="px-6 py-3.5 font-medium text-slate-900">
                      {row.carName}
                    </td>
                    <td className="px-6 py-3.5 text-slate-600">
                      {row.customerName}
                    </td>
                    <td className="px-6 py-3.5 text-xs text-slate-600">
                      {formatDate(row.pickupDate)} →{" "}
                      {formatDate(row.returnDate)}
                    </td>
                    <td className="tabular-nums px-6 py-3.5 text-right font-semibold text-slate-900">
                      {formatINR(row.totalAmount)}
                    </td>
                    <td className="px-6 py-3.5">
                      <BookingStatusBadge status={row.bookingStatus} />
                    </td>
                    <td className="px-6 py-3.5">
                      <PaymentStatusBadge status={row.paymentStatus} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
