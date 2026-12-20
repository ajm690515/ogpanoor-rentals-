import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ArrowLeft, ExternalLink, FileText } from "lucide-react";
import { getAdminCustomerById } from "@/lib/queries/customers";
import { PAYMENT_TYPE_LABELS } from "@/lib/validation/payment";
import { formatDate, formatINR } from "@/lib/utils/format";
import {
  BookingStatusBadge,
  PaymentStatusBadge,
} from "@/components/ui/StatusBadge";
import { CustomerForm } from "@/components/admin/CustomerForm";

export const metadata: Metadata = {
  title: "Customer Profile",
};

type RouteParams = Promise<{ id: string }>;

export default async function AdminCustomerDetailPage({
  params,
}: {
  params: RouteParams;
}) {
  const { id } = await params;
  const customer = await getAdminCustomerById(id);

  if (!customer) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/admin/customers"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to customers
        </Link>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
          {customer.fullName}
        </h1>
        <p className="mt-0.5 font-mono text-xs text-slate-500">
          {customer.phone}
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Total Bookings
          </p>
          <p className="tabular-nums mt-1.5 text-2xl font-bold text-slate-900">
            {customer.bookings.length}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Net Cash Paid
          </p>
          <p className="tabular-nums mt-1.5 text-2xl font-bold text-emerald-700">
            {formatINR(customer.totalCashPaid)}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Outstanding Balance
          </p>
          <p
            className={`tabular-nums mt-1.5 text-2xl font-bold ${
              customer.outstandingBalance > 0
                ? "text-amber-700"
                : "text-slate-900"
            }`}
          >
            {formatINR(customer.outstandingBalance)}
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-base font-semibold text-slate-900">
              Customer Details
            </h2>
            <CustomerForm customer={customer} />
          </section>
        </div>

        <div className="space-y-6 lg:col-span-5">
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-base font-semibold text-slate-900">
              Private Driving License Copy
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Stored in private <code>customer-documents</code> bucket. Signed
              links expire after 5 minutes.
            </p>
            <div className="mt-4">
              {customer.licenseSignedUrl ? (
                <a
                  href={customer.licenseSignedUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-semibold text-slate-800 hover:border-amber-300 hover:bg-amber-50"
                >
                  <FileText className="h-4 w-4 text-amber-600" />
                  Open Signed License Link
                  <ExternalLink className="h-3.5 w-3.5 text-slate-400" />
                </a>
              ) : (
                <p className="rounded-xl bg-slate-50 p-4 text-xs text-slate-500">
                  No driving license file uploaded yet.
                </p>
              )}
            </div>
          </section>
        </div>
      </div>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-6 py-4">
          <h2 className="text-base font-semibold text-slate-900">
            Booking History ({customer.bookings.length})
          </h2>
        </div>

        {customer.bookings.length === 0 ? (
          <p className="p-6 text-sm text-slate-500">No bookings recorded.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-6 py-3">Ref</th>
                  <th className="px-6 py-3">Vehicle</th>
                  <th className="px-6 py-3">Dates</th>
                  <th className="px-6 py-3 text-right">Total</th>
                  <th className="px-6 py-3">Booking</th>
                  <th className="px-6 py-3">Payment</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {customer.bookings.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50/70">
                    <td className="px-6 py-3.5 font-mono text-xs font-semibold">
                      <Link
                        href={`/admin/bookings/${b.id}`}
                        className="text-amber-700 hover:underline"
                      >
                        {b.bookingRef}
                      </Link>
                    </td>
                    <td className="px-6 py-3.5 font-medium text-slate-900">
                      {b.carName}
                    </td>
                    <td className="px-6 py-3.5 text-xs text-slate-600">
                      {formatDate(b.pickupDate)} → {formatDate(b.returnDate)}
                    </td>
                    <td className="tabular-nums px-6 py-3.5 text-right font-semibold text-slate-900">
                      {formatINR(b.totalAmount)}
                    </td>
                    <td className="px-6 py-3.5">
                      <BookingStatusBadge status={b.bookingStatus} />
                    </td>
                    <td className="px-6 py-3.5">
                      <PaymentStatusBadge status={b.paymentStatus} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-6 py-4">
          <h2 className="text-base font-semibold text-slate-900">
            Payment History ({customer.payments.length})
          </h2>
        </div>

        {customer.payments.length === 0 ? (
          <p className="p-6 text-sm text-slate-500">
            No cash payments recorded for this customer yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-6 py-3">Date</th>
                  <th className="px-6 py-3">Booking</th>
                  <th className="px-6 py-3">Type</th>
                  <th className="px-6 py-3">Receipt</th>
                  <th className="px-6 py-3 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {customer.payments.map((p) => (
                  <tr
                    key={p.id}
                    className={
                      p.isVoided
                        ? "bg-slate-50 opacity-55 line-through"
                        : "hover:bg-slate-50/70"
                    }
                  >
                    <td className="px-6 py-3 text-xs text-slate-600">
                      {formatDate(p.paidAt)}
                    </td>
                    <td className="px-6 py-3 font-mono text-xs font-semibold">
                      <Link
                        href={`/admin/bookings/${p.bookingId}`}
                        className="text-amber-700 hover:underline"
                      >
                        {p.bookingRef}
                      </Link>
                    </td>
                    <td className="px-6 py-3 text-xs text-slate-700">
                      {PAYMENT_TYPE_LABELS[p.paymentType]}
                      {p.isVoided ? " (Voided)" : ""}
                    </td>
                    <td className="px-6 py-3 font-mono text-xs text-slate-500">
                      {p.receiptNumber ?? "—"}
                    </td>
                    <td
                      className={`tabular-nums px-6 py-3 text-right font-bold ${
                        p.paymentType === "refund"
                          ? "text-rose-700"
                          : "text-emerald-700"
                      }`}
                    >
                      {p.paymentType === "refund" ? "−" : "+"}
                      {formatINR(p.amount)}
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
