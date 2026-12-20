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
    <div className="relative bg-[#030407] text-white">
      {/* Subtle top sporty blue radial glow */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[420px] bg-[radial-gradient(ellipse_at_top,rgba(21,88,201,0.22),transparent_65%)]" />

      {/* Premium OGPANOOR RENTALS Starting Animation (under 5s + Skip) */}
      <BrandSplashIntro />

      {/* 1. First Thing Seen on Mobile: Real Available Fleet Showcase */}
      <section className="relative mx-auto max-w-5xl px-4 pb-6 pt-5 sm:px-6 sm:pt-8">
        <div className="mb-4 flex items-end justify-between gap-3">
          <div>
            <p className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.26em] text-[#D4FF24]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#D4FF24]" />
              Live Available Fleet
            </p>
            <h1 className="mt-0.5 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              OGPANOOR RENTALS
            </h1>
          </div>

          <Link
            href="/cars"
            className="inline-flex min-h-[42px] shrink-0 items-center gap-1.5 rounded-full bg-[#1558C9] px-4 text-xs font-semibold text-white shadow-[0_0_20px_rgba(21,88,201,0.4)] transition hover:bg-[#1C66E0]"
          >
            View All
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <MobileCarShowcase cars={showcaseCars} />
      </section>

      {/* 2. Prominent 5 SEATER & 7 SEATER Interactive Categories */}
      <SeatingCategorySection cars={allAvailableCars} />

      {/* 3. Real-Time Availability Sections from Supabase */}
      <div className="border-t border-white/10 bg-[#05070C]">
        <AvailabilityCarSections
          availableNow={availableNow}
          notCurrentlyRented={notCurrentlyRented}
          availableToday={availableToday}
        />
      </div>

      {/* Compact Trust Strip */}
      <section className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="flex items-start gap-3 rounded-2xl border border-white/10 bg-[#0A0D14] p-4">
            <CalendarCheck2 className="mt-0.5 h-5 w-5 shrink-0 text-[#D4FF24]" />
            <div>
              <h2 className="text-sm font-semibold text-white">
                Real-Time Calendar
              </h2>
              <p className="mt-0.5 text-xs text-neutral-400">
                Available, booked, and maintenance dates synced live from
                Supabase.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3 rounded-2xl border border-white/10 bg-[#0A0D14] p-4">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#1558C9]" />
            <div>
              <h2 className="text-sm font-semibold text-white">
                No Account Needed
              </h2>
              <p className="mt-0.5 text-xs text-neutral-400">
                Select dates and submit with just your name and phone number.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3 rounded-2xl border border-white/10 bg-[#0A0D14] p-4">
            <Banknote className="mt-0.5 h-5 w-5 shrink-0 text-[#D4FF24]" />
            <div>
              <h2 className="text-sm font-semibold text-white">
                Cash on Pickup
              </h2>
              <p className="mt-0.5 text-xs text-neutral-400">
                Zero online payment fees. Manual confirmation from our desk.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
