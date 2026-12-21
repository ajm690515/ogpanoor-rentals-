"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Loader2,
  QrCode,
  ShieldCheck,
  Upload,
} from "lucide-react";
import { submitManualAdvanceProof } from "@/lib/actions/bookings";
import { formatDate, formatINR } from "@/lib/utils/format";

export interface CheckoutPageData {
  bookingRef: string;
  paymentReference: string;
  carName: string;
  rentalType: "with_driver" | "without_driver";
  pickupDate: string;
  returnDate: string;
  totalDays: number;
  estimatedKm: number | null;
  totalAmount: number;
  advanceAmount: number;
  remainingBalance: number;
  bookingStatus: string;
  advancePaymentStatus: string;
  gateway: "razorpay" | "manual_upi";
  qrImageUrl: string | null;
  staticQrFallbackUrl: string | null;
  instructions: string;
  proofUploadEnabled: boolean;
  holdExpiresAt: string | null;
}

export function AdvancePaymentCheckout({ data }: { data: CheckoutPageData }) {
  const router = useRouter();
  const [status, setStatus] = useState(data.advancePaymentStatus);
  const [bookingStatus, setBookingStatus] = useState(data.bookingStatus);
  const [secondsLeft, setSecondsLeft] = useState<number>(() => {
    if (!data.holdExpiresAt) return 0;
    return Math.max(
      0,
      Math.floor((new Date(data.holdExpiresAt).getTime() - Date.now()) / 1000)
    );
  });

  const [utr, setUtr] = useState("");
  const [proofError, setProofError] = useState<string | null>(null);
  const [proofSuccess, setProofSuccess] = useState<string | null>(null);
  const [submittingProof, setSubmittingProof] = useState(false);

  // Countdown timer for reservation hold
  useEffect(() => {
    if (!data.holdExpiresAt || bookingStatus !== "awaiting_payment") return;
    const interval = window.setInterval(() => {
      const next = Math.max(
        0,
        Math.floor((new Date(data.holdExpiresAt!).getTime() - Date.now()) / 1000)
      );
      setSecondsLeft(next);
    }, 1000);
    return () => clearInterval(interval);
  }, [data.holdExpiresAt, bookingStatus]);

  // Poll verified server status every 4s (Razorpay webhook updates DB directly!)
  useEffect(() => {
    if (
      status === "advance_paid" ||
      bookingStatus === "confirmed" ||
      bookingStatus === "expired" ||
      bookingStatus === "cancelled"
    ) {
      return;
    }

    const poll = window.setInterval(async () => {
      try {
        const res = await fetch(
          `/api/booking/payment-status?ref=${encodeURIComponent(data.bookingRef)}`,
          { cache: "no-store" }
        );
        if (!res.ok) return;
        const json = (await res.json()) as {
          bookingStatus?: string;
          advancePaymentStatus?: string;
        };
        if (json.bookingStatus) setBookingStatus(json.bookingStatus);
        if (json.advancePaymentStatus) setStatus(json.advancePaymentStatus);

        if (
          json.advancePaymentStatus === "advance_paid" ||
          json.bookingStatus === "confirmed"
        ) {
          router.push(`/booking/success/${data.bookingRef}`);
        }
      } catch {
        // Ignore transient network errors
      }
    }, 4000);

    return () => clearInterval(poll);
  }, [bookingStatus, data.bookingRef, router, status]);

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const secs = String(secondsLeft % 60).padStart(2, "0");
  const isExpired =
    bookingStatus === "expired" ||
    (bookingStatus === "awaiting_payment" && data.holdExpiresAt !== null && secondsLeft === 0);

  async function handleManualSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setProofError(null);
    setProofSuccess(null);
    setSubmittingProof(true);

    const formData = new FormData(e.currentTarget);
    formData.set("bookingRef", data.bookingRef);
    const result = await submitManualAdvanceProof(formData);

    if (result.error) {
      setProofError(result.error);
    } else if (result.success) {
      setProofSuccess(result.success);
      setStatus("pending_verification");
    }
    setSubmittingProof(false);
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="rounded-3xl border border-[#262932] bg-[#15171D] p-6 sm:p-8">
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#262932] pb-5">
          <div>
            <p className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-[#FF5A1F]">
              Advance Payment · {data.bookingRef}
            </p>
            <h1 className="mt-1 text-2xl font-extrabold text-white sm:text-3xl">
              {data.carName}
            </h1>
            <p className="mt-1 text-xs text-[#A6A8B0]">
              {data.rentalType === "with_driver"
                ? "With Driver (Per KM)"
                : "Without Driver (Self Drive)"}{" "}
              · {formatDate(data.pickupDate)} → {formatDate(data.returnDate)}
            </p>
          </div>

          {bookingStatus === "awaiting_payment" && !isExpired && data.holdExpiresAt && (
            <div className="rounded-xl border border-[#FF5A1F]/40 bg-[#08090C] px-4 py-2.5 text-center">
              <p className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#FF5A1F]">
                <Clock className="h-3.5 w-3.5" />
                Hold Expires In
              </p>
              <p className="tabular-nums mt-0.5 font-mono text-xl font-black text-[#D4FF24]">
                {mins}:{secs}
              </p>
            </div>
          )}
        </div>

        {/* Exact Amount Summary BEFORE QR */}
        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-[#262932] bg-[#08090C] p-4">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#A6A8B0]">
              Estimated Total
            </p>
            <p className="tabular-nums mt-1 text-xl font-extrabold text-white">
              {formatINR(data.totalAmount)}
            </p>
          </div>
          <div className="rounded-xl border border-[#D4FF24]/45 bg-[#D4FF24]/[0.07] p-4">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#D4FF24]">
              Advance Due Now
            </p>
            <p className="tabular-nums mt-1 text-2xl font-black text-[#D4FF24]">
              {formatINR(data.advanceAmount)}
            </p>
          </div>
          <div className="rounded-xl border border-[#262932] bg-[#08090C] p-4">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#A6A8B0]">
              Est. Remaining Balance
            </p>
            <p className="tabular-nums mt-1 text-xl font-extrabold text-white">
              {formatINR(data.remainingBalance)}
            </p>
          </div>
        </div>

        <p className="mt-3 font-mono text-[11px] text-[#A6A8B0]">
          Payment Ref:{" "}
          <span className="font-bold text-white">{data.paymentReference}</span>
        </p>

        {/* States */}
        {status === "advance_paid" || bookingStatus === "confirmed" ? (
          <div className="mt-6 space-y-4 rounded-2xl border border-[#D4FF24]/40 bg-[#08090C] p-6 text-center">
            <CheckCircle2 className="mx-auto h-12 w-12 text-[#D4FF24]" />
            <h2 className="text-xl font-extrabold text-white">
              Advance Paid &amp; Booking Confirmed
            </h2>
            <p className="text-sm text-[#A6A8B0]">
              Payment verified by server webhook. Your vehicle dates are locked.
            </p>
            <Link
              href={`/booking/success/${data.bookingRef}`}
              className="inline-flex h-12 items-center justify-center rounded-xl bg-[#FF5A1F] px-6 text-sm font-bold text-white hover:bg-[#FF6E3A]"
            >
              Open Digital Key Pass
            </Link>
          </div>
        ) : isExpired ? (
          <div className="mt-6 space-y-4 rounded-2xl border border-rose-500/35 bg-rose-950/25 p-6 text-center">
            <AlertCircle className="mx-auto h-10 w-10 text-rose-400" />
            <h2 className="text-lg font-extrabold text-white">
              Reservation Hold Expired
            </h2>
            <p className="text-sm text-[#A6A8B0]">
              The payment window closed and these dates have been released back
              to the calendar.
            </p>
            <Link
              href="/cars"
              className="inline-flex h-11 items-center justify-center rounded-xl bg-[#FF5A1F] px-5 text-sm font-bold text-white hover:bg-[#FF6E3A]"
            >
              Choose Dates Again
            </Link>
          </div>
        ) : status === "pending_verification" ? (
          <div className="mt-6 space-y-3 rounded-2xl border border-amber-500/35 bg-amber-950/25 p-6 text-center">
            <Clock className="mx-auto h-10 w-10 text-amber-300" />
            <h2 className="text-lg font-extrabold text-white">
              Payment Pending Verification
            </h2>
            <p className="text-sm text-[#A6A8B0]">
              We received your UTR / proof submission. Our admin will verify the
              transfer manually before confirming your booking.
            </p>
            <Link
              href={`/booking/success/${data.bookingRef}`}
              className="inline-flex h-11 items-center justify-center rounded-xl border border-[#262932] bg-[#08090C] px-5 text-sm font-semibold text-white hover:border-[#FF5A1F]"
            >
              View Booking Reference Pass
            </Link>
          </div>
        ) : data.gateway === "razorpay" && data.qrImageUrl ? (
          <div className="mt-6 rounded-2xl border border-[#FF5A1F]/40 bg-[#08090C] p-6 text-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#D4FF24]/40 bg-[#D4FF24]/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#D4FF24]">
              <QrCode className="h-3.5 w-3.5" />
              Dynamic UPI QR · Locked to {formatINR(data.advanceAmount)}
            </div>
            <p className="mt-2 text-xs text-[#A6A8B0]">
              Scan with GPay, PhonePe, Paytm, or BHIM. The exact advance amount
              fills automatically — no manual typing needed.
            </p>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={data.qrImageUrl}
              alt={`Dynamic UPI QR for ${formatINR(data.advanceAmount)}`}
              className="mx-auto mt-4 max-h-64 w-auto rounded-xl bg-white p-3"
            />
            {data.instructions && (
              <p className="mt-3 text-xs text-[#A6A8B0]">{data.instructions}</p>
            )}
            <div className="mt-5 flex items-center justify-center gap-2 text-xs text-[#D4FF24]">
              <Loader2 className="h-4 w-4 animate-spin" />
              Waiting for verified payment confirmation…
            </div>
          </div>
        ) : (
          <div className="mt-6 space-y-5 rounded-2xl border border-[#262932] bg-[#08090C] p-6">
            <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-950/30 p-3.5 text-xs text-amber-200">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
              <p>
                <strong>Manual Verification Mode:</strong> Automated Dynamic UPI
                QR gateway is not enabled yet. Only use the official admin QR
                shown below (if uploaded), and submit your UTR / proof for manual
                verification. Payment is never auto-marked paid.
              </p>
            </div>

            {data.staticQrFallbackUrl ? (
              <div className="text-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={data.staticQrFallbackUrl}
                  alt="Official OGPANOOR RENTALS UPI QR Code"
                  className="mx-auto max-h-56 w-auto rounded-xl bg-white p-2.5"
                />
                {data.instructions && (
                  <p className="mt-3 text-xs text-[#A6A8B0]">
                    {data.instructions}
                  </p>
                )}
              </div>
            ) : (
              <p className="rounded-xl border border-[#262932] bg-[#15171D] p-4 text-center text-xs text-[#A6A8B0]">
                No official UPI QR has been uploaded yet. Proceed to your booking
                pass and our desk will share verified payment details.
              </p>
            )}

            <form onSubmit={handleManualSubmit} className="space-y-3.5">
              {proofError && (
                <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200">
                  {proofError}
                </p>
              )}
              {proofSuccess && (
                <p className="rounded-lg border border-[#D4FF24]/30 bg-[#D4FF24]/10 p-3 text-xs text-[#D4FF24]">
                  {proofSuccess}
                </p>
              )}

              <label className="block">
                <span className="text-[11px] font-medium text-[#A6A8B0]">
                  Payment Reference / UTR Number *
                </span>
                <input
                  type="text"
                  name="advanceUtrNumber"
                  required
                  value={utr}
                  onChange={(e) => setUtr(e.target.value)}
                  maxLength={64}
                  placeholder="Enter 12-digit UTR number"
                  className="mt-1 h-11 w-full rounded-lg border border-[#262932] bg-[#15171D] px-3 font-mono text-xs uppercase text-white outline-none focus:border-[#FF5A1F]"
                />
              </label>

              {data.proofUploadEnabled && (
                <label className="block rounded-lg border border-dashed border-[#262932] bg-[#15171D] p-3">
                  <span className="flex items-center gap-1.5 text-[11px] font-semibold text-white">
                    <Upload className="h-3.5 w-3.5 text-[#FF5A1F]" />
                    Upload Payment Screenshot (Optional)
                  </span>
                  <input
                    type="file"
                    name="advanceProofFile"
                    accept="image/jpeg,image/png,image/webp,application/pdf"
                    className="mt-2 block w-full text-[11px] text-[#A6A8B0] file:mr-2.5 file:rounded-md file:border-0 file:bg-[#FF5A1F] file:px-2.5 file:py-1 file:text-[11px] file:font-semibold file:text-white"
                  />
                </label>
              )}

              <div className="flex flex-wrap gap-3">
                <button
                  type="submit"
                  disabled={submittingProof}
                  className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[#FF5A1F] px-5 text-xs font-bold text-white hover:bg-[#FF6E3A] disabled:opacity-60"
                >
                  {submittingProof && (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  )}
                  Submit for Manual Verification
                </button>
                <Link
                  href={`/booking/success/${data.bookingRef}`}
                  className="inline-flex h-11 items-center justify-center rounded-xl border border-[#262932] px-4 text-xs font-semibold text-[#A6A8B0] hover:border-[#FF5A1F] hover:text-white"
                >
                  Pay Later / View Pass
                </Link>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
