import Link from "next/link";
import { Banknote, CarFront, Clock, MapPin, Phone } from "lucide-react";
import { getSiteSettings } from "@/lib/queries/settings";

export async function Footer() {
  const settings = await getSiteSettings();

  return (
    <footer className="mt-auto border-t border-white/10 bg-[#030407] text-neutral-300">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#1558C9] to-[#0D3B8C] text-[#D4FF24] ring-1 ring-white/15">
                <CarFront className="h-5 w-5" />
              </span>
              <span className="flex flex-col leading-none">
                <span className="text-sm font-extrabold tracking-[0.14em] text-white">
                  OGPANOOR
                </span>
                <span className="text-[10px] font-semibold tracking-[0.28em] text-[#D4FF24]">
                  RENTALS
                </span>
              </span>
            </Link>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-neutral-400">
              Privately owned fleet of cleanly maintained 5-seater and 7-seater
              vehicles. Real-time availability, transparent INR pricing, and no
              customer login required.
            </p>
            <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-[#D4FF24]/30 bg-[#D4FF24]/10 px-3.5 py-1.5 text-xs font-medium text-[#D4FF24]">
              <Banknote className="h-3.5 w-3.5" />
              Cash-only payments upon confirmation or pickup
            </div>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-widest text-white">
              Explore
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link href="/cars" className="text-neutral-400 transition hover:text-white">
                  All Available Cars
                </Link>
              </li>
              <li>
                <Link
                  href="/cars?seats=5"
                  className="text-neutral-400 transition hover:text-white"
                >
                  5 Seater Cars
                </Link>
              </li>
              <li>
                <Link
                  href="/cars?seats=7"
                  className="text-neutral-400 transition hover:text-white"
                >
                  7 Seater Cars
                </Link>
              </li>
              <li>
                <Link
                  href="/contact"
                  className="text-neutral-400 transition hover:text-white"
                >
                  Contact &amp; Conditions
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-widest text-white">
              Pickup Desk
            </h3>
            <ul className="mt-4 space-y-3 text-sm text-neutral-400">
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#D4FF24]" />
                <span>{settings.businessLocation}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 shrink-0 text-[#D4FF24]" />
                <span>{settings.businessPhone}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Clock className="h-4 w-4 shrink-0 text-[#D4FF24]" />
                <span>{settings.businessHours}</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-white/10 pt-6 text-xs text-neutral-500 sm:flex-row">
          <p>
            © {new Date().getFullYear()} OGPANOOR RENTALS. All rights reserved.
          </p>
          <Link
            href="/admin/login"
            className="text-neutral-500 transition hover:text-neutral-300"
          >
            Staff Login
          </Link>
        </div>
      </div>
    </footer>
  );
}
