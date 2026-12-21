import Link from "next/link";
import { ArrowRight, Banknote, CalendarCheck2, ShieldCheck } from "lucide-react";
import { getRealtimeHomepageFleet } from "@/lib/queries/cars";
import { BrandSplashIntro } from "@/components/storefront/BrandSplashIntro";
import { MobileCarShowcase } from "@/components/storefront/MobileCarShowcase";
import { SeatingCategorySection } from "@/components/storefront/SeatingCategorySection";
import { AvailabilityCarSections } from "@/components/storefront/AvailabilityCarSections";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const {
    showcaseCars,
    allAvailableCars,
    availableNow,
    notCurrentlyRented,
    availableToday,
  } = await getRealtimeHomepageFleet();

  return (
    <div className="bg-[#08090C] text-white">
      {/* Animated OGPANOOR RENTALS Logo Intro (under 5s + Skip) */}
      <BrandSplashIntro />

      {/* 1. Cinematic Vertical Scrolling Real Fleet Showcase */}
      <section className="mx-auto max-w-5xl px-4 pb-8 pt-6 sm:px-6 sm:pt-10">
        <div className="mb-6 flex items-end justify-between gap-4 border-b border-[#262932] pb-5">
          <div>
            <p className="inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.26em] text-[#D4FF24]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#D4FF24]" />
              Live Available Fleet
            </p>
            <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              OGPANOOR RENTALS
            </h1>
          </div>

          <Link
            href="/cars"
            className="inline-flex min-h-[42px] shrink-0 items-center gap-1.5 rounded-lg bg-[#FF5A1F] px-4 text-xs font-bold uppercase tracking-wider text-white transition-colors hover:bg-[#FF6E3A]"
          >
            Full Fleet
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <MobileCarShowcase cars={showcaseCars} />
      </section>

      {/* 2. Prominent 5 Seater & 7 Seater Categories */}
      <div className="border-t border-[#262932]">
        <SeatingCategorySection cars={allAvailableCars} />
      </div>

      {/* 3. Real-Time Availability Sections from Supabase */}
      <div className="border-t border-[#262932]">
        <AvailabilityCarSections
          availableNow={availableNow}
          notCurrentlyRented={notCurrentlyRented}
          availableToday={availableToday}
        />
      </div>

      {/* Minimal Automotive Value Strip */}
      <section className="border-t border-[#262932]">
        <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-[#262932] bg-[#15171D] p-5">
              <CalendarCheck2 className="h-5 w-5 text-[#D4FF24]" />
              <h2 className="mt-3 text-sm font-bold text-white">
                Live Availability
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[#A6A8B0]">
                Booked and maintenance dates synced directly from our database.
              </p>
            </div>
            <div className="rounded-xl border border-[#262932] bg-[#15171D] p-5">
              <ShieldCheck className="h-5 w-5 text-[#FF5A1F]" />
              <h2 className="mt-3 text-sm font-bold text-white">
                Instant Guest Request
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[#A6A8B0]">
                No signup or login. Reserve with your name, phone, and dates.
              </p>
            </div>
            <div className="rounded-xl border border-[#262932] bg-[#15171D] p-5">
              <Banknote className="h-5 w-5 text-[#D4FF24]" />
              <h2 className="mt-3 text-sm font-bold text-white">
                Cash on Pickup
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[#A6A8B0]">
                Zero online payment fees. Settle in cash upon confirmation.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
