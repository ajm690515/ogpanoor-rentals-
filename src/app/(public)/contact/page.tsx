import type { Metadata } from "next";
import { Banknote, Clock, FileCheck2, MapPin, Phone } from "lucide-react";
import { getSiteSettings } from "@/lib/queries/settings";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Contact & Rental Conditions",
  description:
    "Pickup location, operating hours, and rental conditions for OGPANOOR RENTALS.",
};

export default async function ContactPage() {
  const settings = await getSiteSettings();
  const conditions = settings.rentalConditions
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#D4FF24]">
        Support &amp; Pickup Desk
      </p>
      <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
        Contact OGPANOOR RENTALS
      </h1>
      <p className="mt-2 max-w-2xl text-sm text-neutral-400">
        Reach our desk for pickup timings, long-trip bookings, or assistance.
      </p>

      <div className="mt-8 grid gap-6 md:grid-cols-3">
        <div className="rounded-2xl border border-white/10 bg-[#0A0D14] p-6">
          <MapPin className="h-5 w-5 text-[#D4FF24]" />
          <h2 className="mt-3 text-sm font-semibold text-white">
            Pickup Office
          </h2>
          <p className="mt-1 text-sm text-neutral-400">
            {settings.businessLocation}
          </p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#0A0D14] p-6">
          <Phone className="h-5 w-5 text-[#1558C9]" />
          <h2 className="mt-3 text-sm font-semibold text-white">
            Phone / WhatsApp
          </h2>
          <p className="mt-1 font-mono text-sm text-neutral-200">
            {settings.businessPhone}
          </p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#0A0D14] p-6">
          <Clock className="h-5 w-5 text-[#1558C9]" />
          <h2 className="mt-3 text-sm font-semibold text-white">Desk Hours</h2>
          <p className="mt-1 text-sm text-neutral-400">
            {settings.businessHours}
          </p>
        </div>
      </div>

      <div className="mt-10 rounded-2xl border border-white/10 bg-[#0A0D14] p-6 sm:p-8">
        <div className="flex items-center gap-2.5">
          <FileCheck2 className="h-5 w-5 text-[#1558C9]" />
          <h2 className="text-xl font-bold text-white">Rental Conditions</h2>
        </div>

        <ul className="mt-5 space-y-3 text-sm text-neutral-300">
          {conditions.map((line) => (
            <li key={line} className="flex items-start gap-2.5">
              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#D4FF24]" />
              <span>{line}</span>
            </li>
          ))}
        </ul>

        <div className="mt-6 flex items-start gap-2.5 rounded-xl border border-white/10 bg-[#030407] p-4 text-xs text-neutral-300">
          <Banknote className="mt-0.5 h-4 w-4 shrink-0 text-[#D4FF24]" />
          <p>
            Cash payments only upon confirmation or pickup. No online card
            charges are collected through this website.
          </p>
        </div>
      </div>
    </div>
  );
}
