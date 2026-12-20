import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ArrowLeft, CarFront } from "lucide-react";
import { getCashPaymentReceipt } from "@/lib/queries/payments";
import { PAYMENT_TYPE_LABELS } from "@/lib/validation/payment";
import { formatDate, formatINR } from "@/lib/utils/format";
import { PrintReportButton } from "@/components/admin/PrintReportButton";
import { PaymentStatusBadge } from "@/components/ui/StatusBadge";

export const metadata: Metadata = {
  title: "Cash Receipt",
};

type RouteParams = Promise<{ id: string }>;

export default async function CashPaymentReceiptPage({
  params,
}: {
  params: RouteParams;
}) {
  const { id } = await params;
  const receipt = await getCashPaymentReceipt(id);

  if (!receipt) {
    notFound();
  }

  const displayReceiptNo =
    receipt.receiptNumber || `OGP-RCP-${receipt.id.slice(0, 8).toUpperCase()}`;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex items-center justify-between print:hidden">
        <Link
          href={`/admin/bookings/${receipt.bookingId}`}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to booking
        </Link>
        <PrintReportButton />
      </div>

      <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm print:rounded-none print:border-0 print:shadow-none">
        {/* Header */}
        <div className="flex flex-col justify-between gap-4 border-b border-slate-200 bg-slate-950 p-6 text-white sm:flex-row sm:items-center print:bg-white print:text-slate-900">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500 text-slate-950 print:border print:border-slate-300">
              <CarFront className="h-5 w-5" />
            </span>
            <div>
              <h1 className="text-base font-bold tracking-[0.08em]">
                OGPANOOR RENTALS
              </h1>
              <p className="text-xs text-slate-300 print:text-slate-600">
                Panoor, Kannur District, Kerala
              </p>
            </div>
          </div>
          <div className="text-left sm:text-right">
            <p className="text-[11px] font-semibold uppercase tracking-widest text-amber-400 print:text-slate-500">
              {receipt.paymentType === "refund"
                ? "Cash Refund Voucher"
                : "Cash Payment Receipt"}
            </p>
            <p className="font-mono text-sm font-bold">{displayReceiptNo}</p>
            <p className="text-xs text-slate-300 print:text-slate-600">
              Date: {formatDate(receipt.paidAt)}
            </p>
          </div>
        </div>

        <div className="space-y-6 p-6 sm:p-8">
          {receipt.isVoided && (
            <div className="rounded-xl border border-rose-300 bg-rose-50 p-3 text-center text-xs font-bold uppercase tracking-widest text-rose-700">
              Voided — Not Valid as Proof of Payment
            </div>
          )}

          {/* Customer & Booking Meta */}
          <div className="grid gap-6 sm:grid-cols-2 text-sm">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                Received From
              </p>
              <p className="mt-1 font-semibold text-slate-900">
                {receipt.customerName}
              </p>
              <p className="font-mono text-xs text-slate-600">
                {receipt.customerPhone}
              </p>
              {receipt.customerEmail && (
                <p className="text-xs text-slate-600">
                  {receipt.customerEmail}
                </p>
              )}
            </div>

            <div className="sm:text-right">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                Booking Reference
              </p>
              <p className="mt-1 font-mono font-bold text-slate-900">
                {receipt.bookingRef}
              </p>
              <p className="text-xs font-medium text-slate-700">
                {receipt.carName} ({receipt.plateNumber})
              </p>
              <p className="text-xs text-slate-500">
                {formatDate(receipt.pickupDate)} →{" "}
                {formatDate(receipt.returnDate)} ({receipt.totalDays}{" "}
                {receipt.totalDays === 1 ? "day" : "days"})
              </p>
            </div>
          </div>

          {/* Line Item */}
          <div className="overflow-hidden rounded-xl border border-slate-200">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-2.5">Description</th>
                  <th className="px-4 py-2.5">Method</th>
                  <th className="px-4 py-2.5 text-right">Amount</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-t border-slate-100">
                  <td className="px-4 py-3.5">
                    <p className="font-semibold text-slate-900">
                      {PAYMENT_TYPE_LABELS[receipt.paymentType]}
                    </p>
                    {receipt.notes && (
                      <p className="mt-0.5 text-xs text-slate-500">
                        {receipt.notes}
                      </p>
                    )}
                  </td>
                  <td className="px-4 py-3.5 text-xs text-slate-600">Cash</td>
                  <td className="tabular-nums px-4 py-3.5 text-right text-base font-bold text-slate-900">
                    {receipt.paymentType === "refund" ? "−" : ""}
                    {formatINR(receipt.amount)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Booking Balance Summary */}
          <div className="space-y-2 rounded-xl bg-slate-50 p-4 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-600">Total Rental Fare</span>
              <span className="tabular-nums font-semibold text-slate-900">
                {formatINR(receipt.bookingTotalAmount)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-600">
                Net Rental Cash Paid (to date)
              </span>
              <span className="tabular-nums font-semibold text-emerald-700">
                {formatINR(receipt.summary.netRentalPaid)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-600">Security Deposit Held</span>
              <span className="tabular-nums font-semibold text-slate-800">
                {formatINR(receipt.summary.depositsCollected)}
              </span>
            </div>
            <div className="flex items-center justify-between border-t border-slate-200 pt-2 text-sm font-bold text-slate-900">
              <span>Balance Remaining</span>
              <span className="tabular-nums">
                {formatINR(receipt.summary.balanceDue)}
              </span>
            </div>
            <div className="flex items-center justify-between pt-1">
              <span className="text-slate-500">Booking Payment Status</span>
              <PaymentStatusBadge status={receipt.paymentStatus} />
            </div>
          </div>

          <div className="flex flex-col justify-between gap-6 border-t border-slate-100 pt-6 text-xs text-slate-500 sm:flex-row">
            <p className="max-w-xs">
              Security deposits are refundable at vehicle return subject to
              inspection. Thank you for choosing OGPANOOR RENTALS.
            </p>
            <div className="pt-4 sm:text-right">
              <div className="mb-1 h-px w-40 bg-slate-300 sm:ml-auto" />
              <p className="font-medium text-slate-700">Authorized Signature</p>
            </div>
          </div>
        </div>
      </article>
    </div>
  );
}
