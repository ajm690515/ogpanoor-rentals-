import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { CalendarDays, CarFront } from "lucide-react";
import { getPublishedCars } from "@/lib/queries/cars";
import { getAvailableCarIds } from "@/lib/queries/availability";
import { calculateRentalDays, formatDate } from "@/lib/utils/format";
import { CarCard } from "@/components/storefront/CarCard";
import { CarFilters } from "@/components/storefront/CarFilters";
import { cn } from "@/lib/utils/cn";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Available Cars",
  description:
    "Browse 5-seater and 7-seater rental vehicles from OGPANOOR RENTALS.",
};

type SearchParams = Promise<{
  seats?: string;
  category?: string;
  transmission?: string;
  fuel?: string;
  pickup?: string;
  return?: string;
}>;

export default async function CarsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const params = await searchParams;
  const { cars: allCars, source } = await getPublishedCars();
  const seats = params.seats ?? "All";
  const category = params.category ?? "All";
  const transmission = params.transmission ?? "All";
  const fuel = params.fuel ?? "All";
  const pickup = params.pickup ?? "";
  const returnDate = params.return ?? "";
  const days = pickup && returnDate ? calculateRentalDays(pickup, returnDate) : 0;

  let availableIds: Set<string> | null = null;
  if (source === "live" && days > 0) {
    const ids = await getAvailableCarIds(pickup, returnDate);
    if (ids !== null) {
      availableIds = new Set(ids);
    }
  }

  const filtered = allCars.filter((car) => {
    if (seats !== "All" && String(car.seats) !== seats) return false;
    if (category !== "All" && car.category !== category) return false;
    if (transmission !== "All" && car.transmission !== transmission)
      return false;
    if (fuel !== "All" && car.fuelType !== fuel) return false;
    if (availableIds !== null && !availableIds.has(car.id)) return false;
    return true;
  });

  const carryQuery = new URLSearchParams();
  if (pickup) carryQuery.set("pickup", pickup);
  if (returnDate) carryQuery.set("return", returnDate);
  const queryString = carryQuery.toString();

  const heading =
    seats === "5"
      ? "5 Seater Cars"
      : seats === "7"
        ? "7 Seater Cars"
        : "Our Rental Fleet";

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#D4FF24]">
            Live Fleet Catalog
          </p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-white sm:text-4xl">
            {heading}
          </h1>
          <p className="mt-2 text-sm text-neutral-400">
            Real-time published fleet with conflict-free date availability.
          </p>
        </div>

        <div className="flex gap-2">
          {[
            { label: "All", value: "All", href: "/cars" },
            { label: "5 Seater", value: "5", href: "/cars?seats=5" },
            { label: "7 Seater", value: "7", href: "/cars?seats=7" },
          ].map((tab) => (
            <Link
              key={tab.value}
              href={tab.href}
              className={cn(
                "rounded-full px-4 py-2 text-xs font-semibold transition",
                seats === tab.value
                  ? "bg-[#1558C9] text-white shadow-[0_0_16px_rgba(21,88,201,0.4)]"
                  : "border border-white/15 bg-[#0A0D14] text-neutral-300 hover:border-[#1558C9]/60 hover:text-white"
              )}
            >
              {tab.label}
            </Link>
          ))}
        </div>
      </div>

      <div className="mt-6">
        <Suspense
          fallback={
            <div className="h-24 animate-pulse rounded-2xl bg-neutral-900" />
          }
        >
          <CarFilters />
        </Suspense>
      </div>

      {pickup && returnDate && days > 0 && (
        <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-[#D4FF24]/35 bg-[#D4FF24]/10 px-3.5 py-1.5 text-xs font-medium text-[#D4FF24]">
          <CalendarDays className="h-3.5 w-3.5" />
          Showing available cars for {formatDate(pickup)} →{" "}
          {formatDate(returnDate)} ({days} {days === 1 ? "day" : "days"})
        </div>
      )}

      <div className="mt-6 text-xs text-neutral-400">
        Showing <strong className="text-white">{filtered.length}</strong> of{" "}
        {allCars.length} vehicles
      </div>

      {filtered.length === 0 ? (
        <div className="mt-8 flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/15 bg-neutral-900/50 px-6 py-16 text-center">
          <CarFront className="h-10 w-10 text-neutral-600" />
          <h2 className="mt-3 text-base font-semibold text-white">
            No matching cars found
          </h2>
          <p className="mt-1 text-sm text-neutral-400">
            Try changing seating capacity, transmission, fuel, or selected
            dates.
          </p>
        </div>
      ) : (
        <div className="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((car) => (
            <CarCard key={car.id} car={car} queryString={queryString} />
          ))}
        </div>
      )}
    </div>
  );
}
