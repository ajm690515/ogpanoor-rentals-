import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import {
  ArrowLeft,
  Banknote,
  ExternalLink,
  FileText,
  MessageCircle,
  MessageSquareText,
  Printer,
  User,
} from "lucide-react";
import {
  getAdminBookingById,
  getNotificationLogsForBooking,
} from "@/lib/queries/admin-bookings";
import { getAdminCars } from "@/lib/queries/cars";
import { getInspectionsForBooking } from "@/lib/queries/maintenance";
import {
  computeBookingPaymentSummary,
  getPaymentsForBooking,
} from "@/lib/queries/payments";
import { PAYMENT_TYPE_LABELS } from "@/lib/validation/payment";
import { formatDate, formatINR } from "@/lib/utils/format";
import { buildWhatsAppBookingUrl } from "@/lib/utils/whatsapp";
import {
  AdvancePaymentStatusBadge,
  BookingStatusBadge,
  PaymentStatusBadge,
} from "@/components/ui/StatusBadge";
import { BookingStatusControls } from "@/components/admin/BookingStatusControls";
import { AdvanceVerificationControls } from "@/components/admin/AdvanceVerificationControls";
import { BookingInspectionPanel } from "@/components/admin/BookingInspectionPanel";
import { EditBookingForm } from "@/components/admin/EditBookingForm";
import { RecordPaymentForm } from "@/components/admin/RecordPaymentForm";
import { PaymentVoidButton } from "@/components/admin/PaymentVoidButton";

export const metadata: Metadata = {
  title: "Booking Details",
};

type RouteParams = Promise<{ id: string }>;

export default async function AdminBookingDetailPage({
  params,
}: {
  params: RouteParams;
}) {
  const { id } = await params;
  const [booking, payments, cars, smsLogs] = await Promise.all([
    getAdminBookingById(id),
    getPaymentsForBooking(id),
    getAdminCars(),
    getNotificationLogsForBooking(id),
  ]);

  if (!booking) {
    notFound();
  }

  const inspections = await getInspectionsForBooking(booking.id, booking.carId);

  const paymentSummary = computeBookingPaymentSummary(
    payments,
    booking.totalAmount
  );

  const whatsappUrl = buildWhatsAppBookingUrl({
    phone: booking.customerPhone,
    customerName: booking.customerName,
    bookingRef: booking.bookingRef,
    carName: booking.carName,
    pickupDate: booking.pickupDate,
    returnDate: booking.returnDate,
    totalAmount: booking.totalAmount,
    bookingStatus: booking.bookingStatus,
    balanceDue: paymentSummary.balanceDue,
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <Link
            href="/admin/bookings"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to bookings
          </Link>
          <h1 className="mt-2 font-mono text-2xl font-bold tracking-tight text-slate-900">
            {booking.bookingRef}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {booking.carName} · {booking.plateNumber}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="text-right">
            <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-slate-400">
              Booking
            </p>
            <BookingStatusBadge status={booking.bookingStatus} />
          </div>
          <div className="h-8 w-px bg-slate-200" />
          <div className="text-right">
            <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-slate-400">
              Advance
            </p>
            <AdvancePaymentStatusBadge status={booking.advancePaymentStatus} />
          </div>
          <div className="h-8 w-px bg-slate-200" />
          <div className="text-right">
            <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-slate-400">
              Payment
            </p>
            <PaymentStatusBadge status={booking.paymentStatus} />
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-base font-semibold text-slate-900">
              Booking Workflow
            </h2>
            <p className="mb-4 mt-1 text-xs text-slate-500">
              Confirming enforces PostgreSQL overlap protection (`[)` same-day
              turnover). Payment status is tracked separately.
            </p>
            <BookingStatusControls
              bookingId={booking.id}
              currentStatus={booking.bookingStatus}
            />
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-base font-semibold text-slate-900">
              Trip &amp; Pricing Breakdown
            </h2>
            <dl className="mt-4 grid gap-4 sm:grid-cols-2 text-sm">
              <div className="rounded-xl bg-slate-50 p-3.5">
                <dt className="text-xs text-slate-500">Pickup Date</dt>
                <dd className="mt-0.5 font-semibold text-slate-900">
                  {formatDate(booking.pickupDate)}
                </dd>
              </div>
              <div className="rounded-xl bg-slate-50 p-3.5">
                <dt className="text-xs text-slate-500">Return Date</dt>
                <dd className="mt-0.5 font-semibold text-slate-900">
                  {formatDate(booking.returnDate)}
                </dd>
              </div>
              <div className="rounded-xl bg-slate-50 p-3.5">
                <dt className="text-xs text-slate-500">
                  {booking.pricingModel === "per_km"
                    ? "Estimated KM × Rate"
                    : "Duration × Rate"}
                </dt>
                <dd className="tabular-nums mt-0.5 font-semibold text-slate-900">
                  {booking.pricingModel === "per_km" ? (
                    <>
                      {booking.estimatedKm ?? 0} KM ×{" "}
                      {formatINR(booking.perKmRateSnapshot ?? 0)} / KM
                    </>
                  ) : (
                    <>
                      {booking.totalDays}{" "}
                      {booking.totalDays === 1 ? "day" : "days"} ×{" "}
                      {formatINR(booking.dailyRateSnapshot)}
                    </>
                  )}
                </dd>
              </div>
              <div className="rounded-xl bg-slate-50 p-3.5">
                <dt className="text-xs text-slate-500">Pickup Location</dt>
                <dd className="mt-0.5 font-semibold text-slate-900">
                  {booking.pickupLocation || "Panoor Office"}
                </dd>
              </div>
              <div className="rounded-xl bg-slate-50 p-3.5 sm:col-span-2 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <dt className="text-xs text-slate-500">Rental Type</dt>
                  <dd className="mt-0.5 inline-flex items-center rounded-full bg-slate-900 px-3 py-1 text-xs font-semibold text-white">
                    {booking.rentalType === "with_driver"
                      ? "With Driver"
                      : "Without Driver (Self Drive)"}
                  </dd>
                </div>
                <div className="text-right">
                  <dt className="text-xs text-slate-500">Pricing Model</dt>
                  <dd className="mt-0.5 text-xs font-bold uppercase tracking-wide text-amber-700">
                    {booking.pricingModel === "per_km"
                      ? "Per Kilometre"
                      : "Daily Rate"}
                  </dd>
                </div>
              </div>
            </dl>

            <div className="mt-5 space-y-2 border-t border-slate-100 pt-4 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>
                  {booking.pricingModel === "per_km"
                    ? "Estimated rental total"
                    : "Base rental amount"}
                </span>
                <span className="tabular-nums font-medium text-slate-900">
                  {formatINR(booking.baseAmount)}
                </span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Discount</span>
                <span className="tabular-nums font-medium text-emerald-700">
                  −{formatINR(booking.discountAmount)}
                </span>
              </div>
              <div className="flex justify-between border-t border-slate-100 pt-2 text-base font-bold text-slate-900">
                <span>
                  {booking.pricingModel === "per_km"
                    ? "Estimated Total"
                    : "Total Due (Cash)"}
                </span>
                <span className="tabular-nums">
                  {formatINR(booking.totalAmount)}
                </span>
              </div>
            </div>

            {booking.pricingModel === "per_km" && (
              <div className="mt-5 space-y-3 rounded-2xl border border-amber-200 bg-amber-50/50 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-slate-900">
                    With Driver Advance Payment Verification
                  </h3>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                      booking.advanceVerificationStatus === "verified"
                        ? "bg-emerald-100 text-emerald-800"
                        : booking.advanceVerificationStatus === "rejected"
                          ? "bg-rose-100 text-rose-800"
                          : booking.advanceVerificationStatus ===
                              "pending_verification"
                            ? "bg-amber-200 text-amber-900"
                            : "bg-slate-200 text-slate-700"
                    }`}
                  >
                    {booking.advanceVerificationStatus.replace(/_/g, " ")}
                  </span>
                </div>

                <dl className="grid gap-3 text-xs sm:grid-cols-3">
                  <div className="rounded-lg bg-white p-2.5">
                    <dt className="text-slate-500">Advance Required</dt>
                    <dd className="tabular-nums mt-0.5 text-sm font-bold text-slate-900">
                      {formatINR(booking.advanceRequiredAmount)}
                    </dd>
                  </div>
                  <div className="rounded-lg bg-white p-2.5">
                    <dt className="text-slate-500">Est. Remaining Balance</dt>
                    <dd className="tabular-nums mt-0.5 text-sm font-bold text-slate-900">
                      {formatINR(booking.estimatedRemainingBalance)}
                    </dd>
                  </div>
                  <div className="rounded-lg bg-white p-2.5">
                    <dt className="text-slate-500">UTR / Payment Ref</dt>
                    <dd className="mt-0.5 font-mono font-semibold text-slate-900">
                      {booking.advanceUtrNumber || "Not submitted"}
                    </dd>
                  </div>
                </dl>

                {booking.advanceProofSignedUrl ? (
                  <a
                    href={booking.advanceProofSignedUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:border-amber-400 hover:bg-amber-50"
                  >
                    <FileText className="h-3.5 w-3.5 text-amber-600" />
                    Open Private Payment Proof (5m link)
                    <ExternalLink className="h-3 w-3 text-slate-400" />
                  </a>
                ) : (
                  <p className="text-xs text-slate-500">
                    No payment screenshot uploaded.
                  </p>
                )}

                <AdvanceVerificationControls
                  bookingId={booking.id}
                  currentStatus={booking.advanceVerificationStatus}
                  advanceAmount={booking.advanceRequiredAmount}
                />
              </div>
            )}

            {booking.customerNotes && (
              <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-700">
                <p className="font-semibold text-slate-900">Customer Notes</p>
                <p className="mt-1">{booking.customerNotes}</p>
              </div>
            )}
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="mb-1 text-base font-semibold text-slate-900">
              Edit Booking Details
            </h2>
            <p className="mb-4 text-xs text-slate-500">
              Changing vehicle or dates rechecks maintenance status and overlap
              constraints on the server.
            </p>
            <EditBookingForm
              booking={{
                id: booking.id,
                carId: booking.carId,
                pickupDate: booking.pickupDate,
                returnDate: booking.returnDate,
                dailyRateSnapshot: booking.dailyRateSnapshot,
                discountAmount: booking.discountAmount,
                pickupLocation: booking.pickupLocation,
                customerNotes: booking.customerNotes,
                adminNotes: booking.adminNotes,
              }}
              cars={cars.map((c) => ({
                id: c.id,
                name: c.name,
                model: c.model,
                plateNumber: c.plateNumber,
                dailyRate: c.dailyRate,
                status: c.status,
              }))}
            />
          </section>

          <BookingInspectionPanel
            bookingId={booking.id}
            totalDays={booking.totalDays}
            pickup={inspections.pickup}
            returnInspection={inspections.returnInspection}
            includedKmPerDay={inspections.includedKmPerDay}
            extraKmRate={inspections.extraKmRate}
          />

          <section className="rounded-2xl border border-[#262932] bg-[#08090C] p-6 text-white shadow-sm">
            <h2 className="flex items-center gap-2 text-base font-bold text-white">
              <MessageSquareText className="h-4 w-4 text-[#FF5A1F]" />
              WhatsApp &amp; SMS Notification Log
            </h2>
            <p className="mb-4 mt-1 text-xs text-[#A6A8B0]">
              Tracks real provider status with idempotency keys to prevent
              duplicate messages. Messages show{" "}
              <span className="font-semibold text-white">accepted</span> until
              Meta&apos;s webhook confirms{" "}
              <span className="font-semibold text-[#D4FF24]">delivered</span> or{" "}
              <span className="font-semibold text-[#D4FF24]">read</span>.
              Failures never cancel or lose bookings.
            </p>
            {smsLogs.length === 0 ? (
              <p className="rounded-xl border border-[#262932] bg-[#15171D] p-4 text-xs text-[#A6A8B0]">
                No WhatsApp or SMS notifications logged for this booking yet.
              </p>
            ) : (
              <ul className="space-y-2.5">
                {smsLogs.map((log) => (
                  <li
                    key={log.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#262932] bg-[#15171D] px-3.5 py-3 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                            log.channel === "whatsapp"
                              ? "border border-[#D4FF24]/35 bg-[#D4FF24]/10 text-[#D4FF24]"
                              : "border border-[#FF5A1F]/35 bg-[#FF5A1F]/10 text-[#FF5A1F]"
                          }`}
                        >
                          {log.channel}
                        </span>
                        <p className="font-semibold text-white">
                          {log.eventType.replace(/_/g, " ")} →{" "}
                          <span className="capitalize">{log.recipientRole}</span>
                        </p>
                      </div>
                      <p className="mt-1 font-mono text-[11px] text-[#A6A8B0]">
                        {log.recipientPhone} · {log.provider}
                        {log.providerMessageId
                          ? ` · id: ${log.providerMessageId.slice(0, 18)}…`
                          : ""}
                      </p>
                      {log.errorMessage && (
                        <p className="mt-1 text-[11px] text-rose-300">
                          {log.errorMessage}
                        </p>
                      )}
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold capitalize ${
                        log.status === "delivered" || log.status === "read"
                          ? "bg-[#D4FF24] text-[#08090C]"
                          : log.status === "sent"
                            ? "bg-emerald-500/20 text-emerald-300"
                            : log.status === "accepted"
                              ? "bg-[#FF5A1F]/20 text-[#FF5A1F]"
                              : log.status === "failed"
                                ? "bg-rose-500/20 text-rose-300"
                                : "bg-neutral-700/60 text-[#A6A8B0]"
                      }`}
                    >
                      {log.status}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <div className="space-y-6 lg:col-span-4">
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
                <User className="h-4 w-4 text-amber-600" />
                Customer
              </h2>
              <Link
                href={`/admin/customers/${booking.customerId}`}
                className="text-xs font-semibold text-amber-700 hover:underline"
              >
                View Profile
              </Link>
            </div>

            <dl className="mt-4 space-y-3 text-sm">
              <div>
                <dt className="text-xs text-slate-500">Name</dt>
                <dd className="font-semibold text-slate-900">
                  {booking.customerName}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Phone</dt>
                <dd className="font-mono text-xs font-medium text-slate-800">
                  {booking.customerPhone}
                </dd>
              </div>
              {booking.customerEmail && (
                <div>
                  <dt className="text-xs text-slate-500">Email</dt>
                  <dd className="text-xs text-slate-800">
                    {booking.customerEmail}
                  </dd>
                </div>
              )}
              {booking.customerLicenseNumber && (
                <div>
                  <dt className="text-xs text-slate-500">License Number</dt>
                  <dd className="font-mono text-xs text-slate-800">
                    {booking.customerLicenseNumber}
                  </dd>
                </div>
              )}
            </dl>

            <div className="mt-5 space-y-2.5 border-t border-slate-100 pt-4">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-3 py-2.5 text-xs font-semibold text-white transition hover:bg-emerald-700"
              >
                <MessageCircle className="h-4 w-4" />
                Send WhatsApp Update
                <ExternalLink className="h-3.5 w-3.5 opacity-80" />
              </a>

              {booking.customerLicenseSignedUrl ? (
                <a
                  href={booking.customerLicenseSignedUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-semibold text-slate-800 transition hover:bg-amber-50 hover:border-amber-200"
                >
                  <FileText className="h-4 w-4 text-amber-600" />
                  View Driving License (5m link)
                  <ExternalLink className="h-3.5 w-3.5 text-slate-400" />
                </a>
              ) : (
                <p className="text-xs text-slate-500">
                  No driving license file uploaded. Collect physical copy at
                  pickup.
                </p>
              )}
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
                <Banknote className="h-4 w-4 text-emerald-600" />
                Cash Payments Ledger
              </h2>
              <PaymentStatusBadge status={booking.paymentStatus} />
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2.5 text-xs">
              <div className="rounded-xl bg-emerald-50 p-3">
                <p className="text-emerald-700">Net Rental Paid</p>
                <p className="tabular-nums mt-0.5 text-sm font-bold text-emerald-900">
                  {formatINR(paymentSummary.netRentalPaid)}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <p className="text-slate-500">Balance Due</p>
                <p className="tabular-nums mt-0.5 text-sm font-bold text-slate-900">
                  {formatINR(paymentSummary.balanceDue)}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <p className="text-slate-500">Deposits Held</p>
                <p className="tabular-nums mt-0.5 text-sm font-semibold text-slate-800">
                  {formatINR(paymentSummary.depositsCollected)}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <p className="text-slate-500">Refunded</p>
                <p className="tabular-nums mt-0.5 text-sm font-semibold text-slate-800">
                  {formatINR(paymentSummary.refunded)}
                </p>
              </div>
            </div>

            <div className="mt-5 border-t border-slate-100 pt-4">
              <RecordPaymentForm
                bookingId={booking.id}
                balanceDue={paymentSummary.balanceDue}
              />
            </div>

            <div className="mt-5 border-t border-slate-100 pt-4">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Payment History ({payments.length})
              </h3>
              {payments.length === 0 ? (
                <p className="mt-2 text-xs text-slate-500">
                  No cash entries logged for this booking yet.
                </p>
              ) : (
                <ul className="mt-3 space-y-2.5">
                  {payments.map((p) => (
                    <li
                      key={p.id}
                      className={`rounded-xl border p-3 text-xs ${
                        p.isVoided
                          ? "border-slate-200 bg-slate-50 opacity-60 line-through"
                          : "border-slate-200 bg-white"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-semibold text-slate-900">
                            {PAYMENT_TYPE_LABELS[p.paymentType]}
                            {p.isVoided && " (Voided)"}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {formatDate(p.paidAt)}
                            {p.receiptNumber ? ` · ${p.receiptNumber}` : ""}
                          </p>
                        </div>
                        <p
                          className={`tabular-nums font-bold ${
                            p.paymentType === "refund"
                              ? "text-rose-700"
                              : "text-emerald-700"
                          }`}
                        >
                          {p.paymentType === "refund" ? "−" : "+"}
                          {formatINR(p.amount)}
                        </p>
                      </div>
                      {p.notes && (
                        <p className="mt-1.5 text-[11px] text-slate-600">
                          {p.notes}
                        </p>
                      )}
                      {!p.isVoided && (
                        <div className="mt-2 flex items-center justify-end gap-2">
                          <Link
                            href={`/admin/payments/${p.id}/receipt`}
                            className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
                          >
                            <Printer className="h-3 w-3" />
                            Receipt
                          </Link>
                          <PaymentVoidButton
                            paymentId={p.id}
                            bookingId={booking.id}
                          />
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
