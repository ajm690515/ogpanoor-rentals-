import Link from "next/link";
import type { Metadata } from "next";
import { Download, Printer } from "lucide-react";
import { getAllCashPayments } from "@/lib/queries/payments";
import { getAdminBookings } from "@/lib/queries/admin-bookings";
import { getBusinessOverviewMetrics } from "@/lib/queries/business-overview";
import { PAYMENT_TYPE_LABELS } from "@/lib/validation/payment";
import { formatDate, formatINR, getTodayIST } from "@/lib/utils/format";
import { QuickCollectionForm } from "@/components/admin/QuickCollectionForm";
import { PrintReportButton } from "@/components/admin/PrintReportButton";

export const metadata: Metadata = {
  title: "Daily Cash Collections",
};

export default async function AdminCollectionsPage() {
  const today = getTodayIST();
  const [metrics, payments, bookings] = await Promise.all([
    getBusinessOverviewMetrics(),
    getAllCashPayments({ includeVoided: false }),
    getAdminBookings(),
  ]);

  const paidByBooking = new Map<string, number>();
  for (const p of payments) {
    if (p.isVoided) continue;
    let delta = 0;
    if (
      p.paymentType === "advance" ||
      p.paymentType === "rental_balance" ||
      p.paymentType === "full_payment"
    ) {
      delta = p.amount;
    } else if (p.paymentType === "refund") {
      delta = -p.amount;
    }
    if (delta !== 0) {
      paidByBooking.set(
        p.bookingId,
        (paidByBooking.get(p.bookingId) ?? 0) + delta
      );
    }
  }

  const bookingOptions = bookings
    .filter(
      (b) => b.bookingStatus !== "rejected" && b.bookingStatus !== "cancelled"
    )
    .map((b) => {
      const paid = paidByBooking.get(b.id) ?? 0;
      return {
        id: b.id,
        bookingRef: b.bookingRef,
        customerName: b.customerName,
        carName: b.carName,
        totalAmount: b.totalAmount,
        balanceDue: Math.max(0, b.totalAmount - paid),
      };
    });

  const outstandingRows = bookingOptions.filter((b) => b.balanceDue > 0);
  const todayPayments = payments.filter((p) => p.paidAt === today);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Daily Cash Collections
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Real recorded cash payments only (refunds deducted, refundable
            security deposits excluded from revenue).
          </p>
        </div>

        <div className="flex flex-wrap gap-2 print:hidden">
          <PrintReportButton />
          <a
            href="/api/admin/collections/export"
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-slate-900 px-4 text-xs font-semibold text-white hover:bg-slate-800"
          >
            <Download className="h-4 w-4" />
            Export CSV
          </a>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-slate-800 bg-slate-950 p-5 text-white">
          <p className="text-xs uppercase tracking-wide text-slate-400">
            Today&apos;s Collection
          </p>
          <p className="tabular-nums mt-2 text-2xl font-bold text-emerald-300">
            {formatINR(metrics.todayCollection)}
          </p>
          <p className="mt-1 text-[11px] text-slate-400">
            {todayPayments.length}{" "}
            {todayPayments.length === 1 ? "entry" : "entries"} today
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs uppercase tracking-wide text-slate-500">
            Yesterday
          </p>
          <p className="tabular-nums mt-2 text-2xl font-bold text-slate-900">
            {formatINR(metrics.yesterdayCollection)}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs uppercase tracking-wide text-slate-500">
            This Month
          </p>
          <p className="tabular-nums mt-2 text-2xl font-bold text-amber-700">
            {formatINR(metrics.monthCollection)}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs uppercase tracking-wide text-slate-500">
            Outstanding Balances
          </p>
          <p className="tabular-nums mt-2 text-2xl font-bold text-rose-700">
            {formatINR(metrics.outstandingPayments)}
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-5 print:hidden">
          <h2 className="mb-4 text-base font-semibold text-slate-900">
            Record Cash Received
          </h2>
          <QuickCollectionForm bookings={bookingOptions} />
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm lg:col-span-7 overflow-hidden">
          <div className="border-b border-slate-100 px-6 py-4">
            <h2 className="text-base font-semibold text-slate-900">
              Outstanding Customer Balances ({outstandingRows.length})
            </h2>
          </div>

          {outstandingRows.length === 0 ? (
            <p className="p-6 text-sm text-slate-500">
              No pending customer balances right now.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[540px] text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Booking</th>
                    <th className="px-5 py-3">Customer / Car</th>
                    <th className="px-5 py-3 text-right">Total</th>
                    <th className="px-5 py-3 text-right">Balance Due</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {outstandingRows.map((row) => (
                    <tr key={row.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3 font-mono text-xs font-semibold">
                        <Link
                          href={`/admin/bookings/${row.id}`}
                          className="text-amber-700 hover:underline"
                        >
                          {row.bookingRef}
                        </Link>
                      </td>
                      <td className="px-5 py-3">
                        <p className="font-medium text-slate-900">
                          {row.customerName}
                        </p>
                        <p className="text-xs text-slate-500">{row.carName}</p>
                      </td>
                      <td className="tabular-nums px-5 py-3 text-right text-xs text-slate-600">
                        {formatINR(row.totalAmount)}
                      </td>
                      <td className="tabular-nums px-5 py-3 text-right font-bold text-rose-700">
                        {formatINR(row.balanceDue)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Recent Payment History */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <h2 className="text-base font-semibold text-slate-900">
            Collection History ({payments.length})
          </h2>
          <Link
            href="/admin/payments"
            className="text-xs font-semibold text-amber-700 hover:underline print:hidden"
          >
            Manage / Void Entries →
          </Link>
        </div>

        {payments.length === 0 ? (
          <p className="p-6 text-sm text-slate-500">
            No cash entries recorded yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3">Date</th>
                  <th className="px-5 py-3">Booking</th>
                  <th className="px-5 py-3">Customer / Car</th>
                  <th className="px-5 py-3">Type</th>
                  <th className="px-5 py-3 text-right">Amount</th>
                  <th className="px-5 py-3 text-right print:hidden">Receipt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {payments.slice(0, 30).map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3 text-xs text-slate-600">
                      {formatDate(p.paidAt)}
                    </td>
                    <td className="px-5 py-3 font-mono text-xs font-semibold">
                      <Link
                        href={`/admin/bookings/${p.bookingId}`}
                        className="text-amber-700 hover:underline"
                      >
                        {p.bookingRef}
                      </Link>
                    </td>
                    <td className="px-5 py-3">
                      <p className="font-medium text-slate-900">
                        {p.customerName}
                      </p>
                      <p className="text-xs text-slate-500">{p.carName}</p>
                    </td>
                    <td className="px-5 py-3 text-xs text-slate-700">
                      {PAYMENT_TYPE_LABELS[p.paymentType]}
                    </td>
                    <td
                      className={`tabular-nums px-5 py-3 text-right font-bold ${
                        p.paymentType === "refund"
                          ? "text-rose-700"
                          : "text-emerald-700"
                      }`}
                    >
                      {p.paymentType === "refund" ? "−" : "+"}
                      {formatINR(p.amount)}
                    </td>
                    <td className="px-5 py-3 text-right print:hidden">
                      <Link
                        href={`/admin/payments/${p.id}/receipt`}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
                      >
                        <Printer className="h-3 w-3" />
                        Print
                      </Link>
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
