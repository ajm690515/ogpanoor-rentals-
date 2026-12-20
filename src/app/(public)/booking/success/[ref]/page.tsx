import Link from "next/link";
import type { Metadata } from "next";
import { Banknote, CheckCircle2, Clock, PhoneCall } from "lucide-react";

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
      <div className="rounded-3xl border border-white/10 bg-[#0A0D14] p-8 text-center shadow-2xl sm:p-10">
        <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#D4FF24]/15 text-[#D4FF24] ring-1 ring-[#D4FF24]/30">
          <CheckCircle2 className="h-8 w-8" />
        </span>

        <h1 className="mt-5 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
          Booking request submitted
        </h1>
        <p className="mt-2 text-sm text-neutral-300">
          Thank you for choosing{" "}
          <strong className="text-white">OGPANOOR RENTALS</strong>. Your request
          is now <strong className="text-[#D4FF24]">pending review</strong> by
          our team.
        </p>

        <div className="mt-6 rounded-2xl border border-[#1558C9]/50 bg-[#030407] px-6 py-4">
          <p className="text-[11px] font-bold uppercase tracking-widest text-[#D4FF24]">
            Reference Number
          </p>
          <p className="mt-1 font-mono text-2xl font-bold tracking-wider text-white">
            {safeRef || "PENDING"}
          </p>
          <p className="mt-1 text-[11px] text-neutral-400">
            Keep this reference handy when our desk contacts you.
          </p>
        </div>

        <div className="mt-6 space-y-3 text-left">
          <div className="flex items-start gap-3 rounded-xl border border-white/10 bg-[#030407] p-3.5 text-xs text-neutral-300">
            <Banknote className="mt-0.5 h-4 w-4 shrink-0 text-[#D4FF24]" />
            <p>
              <strong className="text-white">No online payment charged.</strong>{" "}
              Payment is cash only upon manual confirmation or vehicle pickup.
            </p>
          </div>
          <div className="flex items-start gap-3 rounded-xl border border-white/10 bg-[#030407] p-3.5 text-xs text-neutral-300">
            <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#1558C9]" />
            <p>
              Our team will confirm vehicle availability and verify your trip
              details shortly. Dates are locked once confirmed by admin.
            </p>
          </div>
          <div className="flex items-start gap-3 rounded-xl border border-white/10 bg-[#030407] p-3.5 text-xs text-neutral-300">
            <PhoneCall className="mt-0.5 h-4 w-4 shrink-0 text-[#1558C9]" />
            <p>
              Please bring your original valid driving license at pickup.
            </p>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link
            href="/cars"
            className="inline-flex min-h-[44px] items-center rounded-full bg-[#1558C9] px-6 py-2.5 text-sm font-semibold text-white shadow-[0_0_20px_rgba(21,88,201,0.4)] transition hover:bg-[#1C66E0]"
          >
            Browse More Cars
          </Link>
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center rounded-full border border-white/20 bg-white/5 px-6 py-2.5 text-sm font-semibold text-white transition hover:border-[#1558C9]"
          >
            Return Home
          </Link>
        </div>
      </div>
    </div>
  );
}
