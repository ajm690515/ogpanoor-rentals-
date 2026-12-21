import Link from "next/link";
import type { Metadata } from "next";
import { Banknote, Clock, PhoneCall } from "lucide-react";

export const metadata: Metadata = {
  title: "Booking Request Received",
};

type RouteParams = Promise<{ ref: string }>;

export default async function BookingSuccessPage({
  params,
}: {
  params: RouteParams;
}) {
  const { ref } = await params;
  const safeRef = ref.replace(/[^A-Z0-9-]/gi, "").slice(0, 24).toUpperCase();

  return (
    <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
      <div className="rounded-2xl border border-[#262932] bg-[#15171D] p-8 text-center sm:p-10">
        <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-[#D4FF24]/30 bg-[#D4FF24]/10 text-[#D4FF24]">
          <svg
            viewBox="0 0 52 52"
            className="h-10 w-10"
            fill="none"
            aria-hidden="true"
          >
            <circle
              cx="26"
              cy="26"
              r="24"
              stroke="#D4FF24"
              strokeWidth="2.5"
              className="checkmark-circle"
            />
            <path
              d="M15 27l7 7 15-15"
              stroke="#D4FF24"
              strokeWidth="3.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="checkmark-check"
            />
          </svg>
        </span>

        <h1 className="mt-5 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
          Booking request submitted
        </h1>
        <p className="mt-2 text-sm text-[#A6A8B0]">
          Thank you for choosing{" "}
          <strong className="text-white">OGPANOOR RENTALS</strong>. Your request
          is now <strong className="text-[#D4FF24]">pending review</strong> by
          our team.
        </p>

        <div className="mt-6 rounded-xl border border-[#262932] bg-[#08090C] px-6 py-4">
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#FF5A1F]">
            Reference Number
          </p>
          <p className="mt-1 font-mono text-2xl font-bold tracking-wider text-white">
            {safeRef || "PENDING"}
          </p>
          <p className="mt-1 text-[11px] text-[#A6A8B0]">
            Keep this reference handy when our desk contacts you.
          </p>
        </div>

        <div className="mt-6 space-y-3 text-left">
          <div className="flex items-start gap-3 rounded-xl border border-[#262932] bg-[#08090C] p-3.5 text-xs text-[#A6A8B0]">
            <Banknote className="mt-0.5 h-4 w-4 shrink-0 text-[#D4FF24]" />
            <p>
              <strong className="text-white">No online payment charged.</strong>{" "}
              Payment is cash only upon manual confirmation or vehicle pickup.
            </p>
          </div>
          <div className="flex items-start gap-3 rounded-xl border border-[#262932] bg-[#08090C] p-3.5 text-xs text-[#A6A8B0]">
            <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#FF5A1F]" />
            <p>
              Our team will confirm vehicle availability and verify your trip
              details shortly. Dates are locked once confirmed by admin.
            </p>
          </div>
          <div className="flex items-start gap-3 rounded-xl border border-[#262932] bg-[#08090C] p-3.5 text-xs text-[#A6A8B0]">
            <PhoneCall className="mt-0.5 h-4 w-4 shrink-0 text-[#FF5A1F]" />
            <p>
              Please bring your original valid driving license at pickup.
            </p>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link
            href="/cars"
            className="inline-flex min-h-[44px] items-center rounded-lg bg-[#FF5A1F] px-6 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#FF6E3A]"
          >
            Browse More Cars
          </Link>
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center rounded-lg border border-[#262932] bg-[#08090C] px-6 py-2.5 text-sm font-semibold text-white transition hover:border-[#FF5A1F]"
          >
            Return Home
          </Link>
        </div>
      </div>
    </div>
  );
}
