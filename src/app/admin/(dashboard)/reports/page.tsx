import Link from "next/link";
import type { Metadata } from "next";
import { Download } from "lucide-react";
import { getFinancialReport, getPresetRanges } from "@/lib/queries/reports";
import { EXPENSE_CATEGORY_LABELS } from "@/lib/validation/expense";
import { formatDate, formatINR } from "@/lib/utils/format";
import { PrintReportButton } from "@/components/admin/PrintReportButton";

export const metadata: Metadata = {
  title: "Revenue & Expense Reports",
};

type SearchParams = Promise<{ from?: string; to?: string }>;

export default async function AdminReportsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const params = await searchParams;
  const report = await getFinancialReport(params.from, params.to);
  const presets = getPresetRanges();
  const exportUrl = `/api/admin/reports/export?from=${encodeURIComponent(
    report.fromDate
  )}&to=${encodeURIComponent(report.toDate)}`;

  const maxBarValue = Math.max(
    1,
    ...report.byVehicle.map((v) =>
      Math.max(v.rentalCashCollected, v.expensesTotal)
    )
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Revenue, Utilization &amp; Business Reports
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Cash-basis report for {formatDate(report.fromDate)} →{" "}
            {formatDate(report.toDate)} ({report.periodDays}{" "}
            {report.periodDays === 1 ? "day" : "days"}). Refundable deposits are
            excluded from revenue.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 print:hidden">
          <PrintReportButton />
          <a
            href={exportUrl}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-slate-900 px-4 text-xs font-semibold text-white hover:bg-slate-800"
          >
            <Download className="h-4 w-4" />
            Export Excel / CSV
          </a>
        </div>
      </div>

      {/* Period Presets + Date Range Filter */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:flex-row lg:items-end print:hidden">
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            Presets:
          </span>
          {presets.map((p) => {
            const active =
              p.from === report.fromDate && p.to === report.toDate;
            return (
              <Link
                key={p.label}
                href={`/admin/reports?from=${p.from}&to=${p.to}`}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  active
                    ? "bg-slate-900 text-amber-400"
                    : "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                }`}
              >
                {p.label}
              </Link>
            );
          })}
        </div>

        <form action="/admin/reports" className="flex flex-wrap items-end gap-3">
          <label className="flex flex-col gap-1">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              From Date
            </span>
            <input
              type="date"
              name="from"
              defaultValue={report.fromDate}
              required
              className="h-10 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 outline-none focus:border-amber-500"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              To Date
            </span>
            <input
              type="date"
              name="to"
              defaultValue={report.toDate}
              required
              className="h-10 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 outline-none focus:border-amber-500"
            />
          </label>

          <button
            type="submit"
            className="h-10 rounded-xl bg-amber-500 px-5 text-xs font-semibold text-slate-950 hover:bg-amber-400"
          >
            Apply Range
          </button>
        </form>
      </div>

      {/* Summary KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Net Rental Revenue
          </p>
          <p className="tabular-nums mt-2 text-2xl font-bold text-emerald-700">
            {formatINR(report.netRentalRevenue)}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            Gross {formatINR(report.grossRentalCollected)} − Refunds{" "}
            {formatINR(report.refundsTotal)}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Total Expenses
          </p>
          <p className="tabular-nums mt-2 text-2xl font-bold text-rose-700">
            {formatINR(report.totalExpenses)}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            Fleet {formatINR(report.vehicleExpenses)} · General{" "}
            {formatINR(report.generalExpenses)}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-950 p-5 text-white shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wide text-amber-400">
            Net Operating Result
          </p>
          <p
            className={`tabular-nums mt-2 text-2xl font-bold ${
              report.netOperatingResult >= 0 ? "text-white" : "text-rose-400"
            }`}
          >
            {formatINR(report.netOperatingResult)}
          </p>
          <p className="mt-1 text-[10px] text-slate-400">
            Cash in − cash out (distinct from accounting profit)
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Outstanding Payments
          </p>
          <p className="tabular-nums mt-2 text-2xl font-bold text-amber-700">
            {formatINR(report.outstandingPayments)}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            Live unpaid balance (all active/completed)
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Deposits Held (Memo)
          </p>
          <p className="tabular-nums mt-2 text-2xl font-bold text-slate-700">
            {formatINR(report.depositsCollected)}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            Excluded from revenue
          </p>
        </div>
      </div>

      {/* Cancellation Statistics */}
      <section className="grid gap-4 sm:grid-cols-5">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            Period Requests
          </p>
          <p className="tabular-nums mt-1 text-xl font-bold text-slate-900">
            {report.cancellationStats.totalRequests}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-emerald-700">
            Confirmed / Done
          </p>
          <p className="tabular-nums mt-1 text-xl font-bold text-emerald-700">
            {report.cancellationStats.confirmedOrCompleted}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-amber-700">
            Pending
          </p>
          <p className="tabular-nums mt-1 text-xl font-bold text-amber-700">
            {report.cancellationStats.pending}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-rose-700">
            Cancelled / Rejected
          </p>
          <p className="tabular-nums mt-1 text-xl font-bold text-rose-700">
            {report.cancellationStats.cancelled} /{" "}
            {report.cancellationStats.rejected}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            Cancellation Rate
          </p>
          <p className="tabular-nums mt-1 text-xl font-bold text-slate-900">
            {report.cancellationStats.cancellationRatePct}%
          </p>
        </div>
      </section>

      {/* Revenue vs Expense Chart + Categories */}
      <div className="grid gap-6 lg:grid-cols-12">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-slate-900">
              Vehicle Revenue vs Expenses Chart
            </h2>
            <div className="flex items-center gap-4 text-[11px] font-medium text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" />
                Revenue
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-rose-500" />
                Expenses
              </span>
            </div>
          </div>

          <div className="mt-5 space-y-4">
            {report.byVehicle.map((v) => {
              const revPct = Math.round(
                (v.rentalCashCollected / maxBarValue) * 100
              );
              const expPct = Math.round((v.expensesTotal / maxBarValue) * 100);
              return (
                <div key={v.carId} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-800">
                      {v.carName}
                    </span>
                    <span className="tabular-nums text-[11px] text-slate-500">
                      {formatINR(v.rentalCashCollected)} /{" "}
                      {formatINR(v.expensesTotal)}
                    </span>
                  </div>
                  <div className="space-y-1">
                    <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-emerald-500 transition-all"
                        style={{ width: `${Math.max(0, revPct)}%` }}
                      />
                    </div>
                    <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-rose-500 transition-all"
                        style={{ width: `${Math.max(0, expPct)}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-4">
          <h2 className="text-base font-semibold text-slate-900">
            Expenses by Category
          </h2>
          {report.byCategory.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">
              No expenses recorded in this period.
            </p>
          ) : (
            <ul className="mt-4 space-y-3">
              {report.byCategory.map((item) => {
                const pct =
                  report.totalExpenses > 0
                    ? Math.round((item.amount / report.totalExpenses) * 100)
                    : 0;
                return (
                  <li key={item.category} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-700">
                        {EXPENSE_CATEGORY_LABELS[item.category]}
                      </span>
                      <span className="tabular-nums font-semibold text-slate-900">
                        {formatINR(item.amount)} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-amber-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      {/* Per-Vehicle Profitability & Utilization */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-6 py-4">
          <h2 className="text-base font-semibold text-slate-900">
            Vehicle Profitability &amp; Utilization ({report.periodDays} days in
            period)
          </h2>
        </div>

        {report.byVehicle.length === 0 ? (
          <p className="p-6 text-sm text-slate-500">No vehicles found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-6 py-3">Vehicle</th>
                  <th className="px-4 py-3 text-center">Trips</th>
                  <th className="px-4 py-3 text-center">Days Rented</th>
                  <th className="px-4 py-3 text-center">Days Available</th>
                  <th className="px-4 py-3 text-center">Utilization</th>
                  <th className="px-4 py-3 text-right">Net Revenue</th>
                  <th className="px-4 py-3 text-right">Expenses</th>
                  <th className="px-6 py-3 text-right">Operating Result</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {report.byVehicle.map((v) => (
                  <tr key={v.carId} className="hover:bg-slate-50/70">
                    <td className="px-6 py-3.5">
                      <p className="font-semibold text-slate-900">
                        {v.carName}
                      </p>
                      <p className="font-mono text-[11px] text-slate-500">
                        {v.plateNumber}
                      </p>
                    </td>
                    <td className="tabular-nums px-4 py-3.5 text-center text-slate-700">
                      {v.bookingsCount}
                    </td>
                    <td className="tabular-nums px-4 py-3.5 text-center font-medium text-slate-900">
                      {v.daysRented}d
                    </td>
                    <td className="tabular-nums px-4 py-3.5 text-center text-slate-600">
                      {v.daysAvailable}d
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="mx-auto flex w-24 items-center gap-2">
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-amber-500"
                            style={{ width: `${v.utilizationPct}%` }}
                          />
                        </div>
                        <span className="tabular-nums w-8 text-right text-[11px] font-semibold text-slate-700">
                          {v.utilizationPct}%
                        </span>
                      </div>
                    </td>
                    <td className="tabular-nums px-4 py-3.5 text-right font-medium text-emerald-700">
                      {formatINR(v.rentalCashCollected)}
                    </td>
                    <td className="tabular-nums px-4 py-3.5 text-right font-medium text-rose-700">
                      {formatINR(v.expensesTotal)}
                    </td>
                    <td
                      className={`tabular-nums px-6 py-3.5 text-right font-bold ${
                        v.netOperatingResult >= 0
                          ? "text-slate-900"
                          : "text-rose-700"
                      }`}
                    >
                      {formatINR(v.netOperatingResult)}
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
