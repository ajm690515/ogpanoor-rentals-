import Link from "next/link";
import { Banknote, CarFront, Clock, MapPin, Phone } from "lucide-react";
import { getSiteSettings } from "@/lib/queries/settings";

export async function Footer() {
  const settings = await getSiteSettings();

  return (
    <footer className="mt-auto border-t border-[#262932] bg-[#08090C] text-[#A6A8B0]">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FF5A1F] text-white">
                <CarFront className="h-5 w-5" />
              </span>
              <span className="flex flex-col leading-none">
                <span className="text-sm font-extrabold tracking-[0.16em] text-white">
                  OGPANOOR
                </span>
                <span className="text-[10px] font-semibold tracking-[0.3em] text-[#FF5A1F]">
                  RENTALS
                </span>
              </span>
            </Link>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-[#A6A8B0]">
              Private fleet of impeccably maintained 5-seater and 7-seater
              vehicles. Real-time availability, transparent INR pricing, and
              direct booking without account registration.
            </p>
            <div className="mt-4 inline-flex items-center gap-2 rounded-lg border border-[#262932] bg-[#15171D] px-3.5 py-2 text-xs font-medium text-white">
              <Banknote className="h-3.5 w-3.5 text-[#D4FF24]" />
              Cash-only settlement on confirmation or pickup
            </div>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-[0.18em] text-white">
              Explore
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link href="/cars" className="transition hover:text-white">
                  All Available Cars
                </Link>
              </li>
              <li>
                <Link
                  href="/cars?seats=5"
                  className="transition hover:text-white"
                >
                  5 Seater Cars
                </Link>
              </li>
              <li>
                <Link
                  href="/cars?seats=7"
                  className="transition hover:text-white"
                >
                  7 Seater Cars
                </Link>
              </li>
              <li>
                <Link href="/contact" className="transition hover:text-white">
                  Contact &amp; Conditions
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-[0.18em] text-white">
              Pickup Desk
            </h3>
            <ul className="mt-4 space-y-3 text-sm">
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#FF5A1F]" />
                <span>{settings.businessLocation}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 shrink-0 text-[#FF5A1F]" />
                <span className="font-mono text-white">
                  {settings.businessPhone}
                </span>
              </li>
              <li className="flex items-center gap-2.5">
                <Clock className="h-4 w-4 shrink-0 text-[#FF5A1F]" />
                <span>{settings.businessHours}</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-[#262932] pt-6 text-xs text-[#A6A8B0]/80 sm:flex-row">
          <p>
            © {new Date().getFullYear()} OGPANOOR RENTALS. All rights reserved.
          </p>
          <p>Panoor, Kerala · Cash Payments Only</p>
        </div>
      </div>
    </footer>
  );
}
