import Link from "next/link";
import type { Metadata } from "next";
import { Banknote, Printer } from "lucide-react";
import { getAllCashPayments } from "@/lib/queries/payments";
import {
  PAYMENT_TYPES,
  PAYMENT_TYPE_LABELS,
} from "@/lib/validation/payment";
import { formatDate, formatINR } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";
import { PaymentVoidButton } from "@/components/admin/PaymentVoidButton";

export const metadata: Metadata = {
  title: "Cash Payments Ledger",
};

type SearchParams = Promise<{ type?: string; voided?: string }>;

export default async function AdminPaymentsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const params = await searchParams;
  const activeType = params.type ?? "all";
  const includeVoided = params.voided === "1";

  const payments = await getAllCashPayments({
    type: activeType === "all" ? undefined : activeType,
    includeVoided,
  });

  let rentalCollected = 0;
  let refunded = 0;
  let deposits = 0;

  for (const p of payments) {
    if (p.isVoided) continue;
    if (
      p.paymentType === "advance" ||
      p.paymentType === "rental_balance" ||
      p.paymentType === "full_payment"
    ) {
      rentalCollected += p.amount;
    } else if (p.paymentType === "refund") {
      refunded += p.amount;
    } else if (p.paymentType === "deposit") {
      deposits += p.amount;
    }
  }

  const netRental = rentalCollected - refunded;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Cash Payments Ledger
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Audit-safe record of cash advances, balances, full payments,
            refundable deposits, and refunds.
          </p>
        </div>
        <Link
          href={
            includeVoided
              ? activeType === "all"
                ? "/admin/payments"
                : `/admin/payments?type=${activeType}`
              : `/admin/payments?${new URLSearchParams({
                  ...(activeType !== "all" ? { type: activeType } : {}),
                  voided: "1",
                }).toString()}`
          }
          className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          {includeVoided ? "Hide voided entries" : "Show voided entries"}
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Net Rental Cash (Shown)
          </p>
          <p className="tabular-nums mt-2 text-2xl font-bold text-emerald-700">
            {formatINR(netRental)}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Refunds Logged
          </p>
          <p className="tabular-nums mt-2 text-2xl font-bold text-rose-700">
            {formatINR(refunded)}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Security Deposits
          </p>
          <p className="tabular-nums mt-2 text-2xl font-bold text-slate-900">
            {formatINR(deposits)}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">
            Tracked separately from revenue
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Link
          href={includeVoided ? "/admin/payments?voided=1" : "/admin/payments"}
          className={cn(
            "rounded-full px-3.5 py-1.5 text-xs font-semibold transition",
            activeType === "all"
              ? "bg-slate-900 text-white"
              : "bg-white text-slate-600 ring-1 ring-inset ring-slate-200 hover:bg-slate-50"
          )}
        >
          All Types
        </Link>
        {PAYMENT_TYPES.map((t) => {
          const qs = new URLSearchParams({ type: t });
          if (includeVoided) qs.set("voided", "1");
          return (
            <Link
              key={t}
              href={`/admin/payments?${qs.toString()}`}
              className={cn(
                "rounded-full px-3.5 py-1.5 text-xs font-semibold transition",
                activeType === t
                  ? "bg-slate-900 text-white"
                  : "bg-white text-slate-600 ring-1 ring-inset ring-slate-200 hover:bg-slate-50"
              )}
            >
              {PAYMENT_TYPE_LABELS[t]}
            </Link>
          );
        })}
      </div>

      {payments.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
          <Banknote className="h-10 w-10 text-slate-300" />
          <h2 className="mt-3 text-base font-semibold text-slate-900">
            No cash payments recorded
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Open any booking under Bookings to log an advance, balance, deposit,
            or refund.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-6 py-3">Date</th>
                  <th className="px-6 py-3">Receipt</th>
                  <th className="px-6 py-3">Booking</th>
                  <th className="px-6 py-3">Customer / Vehicle</th>
                  <th className="px-6 py-3">Type</th>
                  <th className="px-6 py-3 text-right">Amount</th>
                  <th className="px-6 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {payments.map((p) => (
                  <tr
                    key={p.id}
                    className={cn(
                      "hover:bg-slate-50/70",
                      p.isVoided && "opacity-55 line-through"
                    )}
                  >
                    <td className="px-6 py-3.5 text-xs text-slate-600">
                      {formatDate(p.paidAt)}
                    </td>
                    <td className="px-6 py-3.5 font-mono text-xs text-slate-700">
                      {p.receiptNumber || "—"}
                    </td>
                    <td className="px-6 py-3.5 font-mono text-xs font-semibold">
                      <Link
                        href={`/admin/bookings/${p.bookingId}`}
                        className="text-amber-700 hover:underline"
                      >
                        {p.bookingRef}
                      </Link>
                    </td>
                    <td className="px-6 py-3.5">
                      <p className="font-medium text-slate-900">
                        {p.customerName}
                      </p>
                      <p className="text-xs text-slate-500">{p.carName}</p>
                    </td>
                    <td className="px-6 py-3.5 text-xs font-medium text-slate-700">
                      {PAYMENT_TYPE_LABELS[p.paymentType]}
                      {p.isVoided && " (Voided)"}
                    </td>
                    <td
                      className={cn(
                        "tabular-nums px-6 py-3.5 text-right font-bold",
                        p.paymentType === "refund"
                          ? "text-rose-700"
                          : "text-emerald-700"
                      )}
                    >
                      {p.paymentType === "refund" ? "−" : "+"}
                      {formatINR(p.amount)}
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      {!p.isVoided && (
                        <div className="inline-flex items-center gap-2">
                          <Link
                            href={`/admin/payments/${p.id}/receipt`}
                            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
                          >
                            <Printer className="h-3 w-3" />
                            Receipt
                          </Link>
                          <PaymentVoidButton
                            paymentId={p.id}
                            bookingId={p.bookingId}
                          />
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
