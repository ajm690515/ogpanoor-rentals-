import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { CalendarDays, CarFront } from "lucide-react";
import { getPublishedCars } from "@/lib/queries/cars";
import { getAvailableCarIds } from "@/lib/queries/availability";
import {
  addDays,
  calculateRentalDays,
  formatDate,
  getTodayIST,
} from "@/lib/utils/format";
import {
  CarCard,
  type CardAvailabilityState,
} from "@/components/storefront/CarCard";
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

  const todayIso = getTodayIST();
  const checkStart = days > 0 ? pickup : todayIso;
  const checkEnd = days > 0 ? returnDate : addDays(todayIso, 1);

  let availableIds: Set<string> | null = null;
  if (source === "live") {
    const ids = await getAvailableCarIds(checkStart, checkEnd);
    if (ids !== null) {
      availableIds = new Set(ids);
    }
  }

  const matchesFilters = allCars.filter((car) => {
    if (seats !== "All" && String(car.seats) !== seats) return false;
    if (category !== "All" && car.category !== category) return false;
    if (transmission !== "All" && car.transmission !== transmission)
      return false;
    if (fuel !== "All" && car.fuelType !== fuel) return false;
    return true;
  });

  // Truthful real-time status per car (never mark a booked car as AVAILABLE)
  const withStatus = matchesFilters
    .map((car) => {
      let state: CardAvailabilityState = "available";
      if (car.status !== "available") {
        state = "maintenance";
      } else if (availableIds !== null && !availableIds.has(car.id)) {
        state = "booked";
      }
      return { car, state };
    })
    .sort((a, b) => {
      const order = { available: 0, booked: 1, maintenance: 2 };
      return order[a.state] - order[b.state];
    });

  const availableCount = withStatus.filter((x) => x.state === "available").length;
  const bookedCount = withStatus.filter((x) => x.state === "booked").length;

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
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#FF5A1F]">
            Live Fleet Catalog
          </p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            {heading}
          </h1>
          <p className="mt-2 text-sm text-[#A6A8B0]">
            Real-time published fleet with live conflict-free availability.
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
                "rounded-lg px-4 py-2 text-xs font-bold transition-colors",
                seats === tab.value
                  ? "bg-[#FF5A1F] text-white"
                  : "border border-[#262932] bg-[#15171D] text-[#A6A8B0] hover:border-[#FF5A1F] hover:text-white"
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
            <div className="h-24 animate-pulse rounded-xl bg-[#15171D]" />
          }
        >
          <CarFilters />
        </Suspense>
      </div>

      {pickup && returnDate && days > 0 && (
        <div className="mt-4 inline-flex items-center gap-2 rounded-lg border border-[#D4FF24]/30 bg-[#D4FF24]/10 px-3.5 py-1.5 text-xs font-medium text-[#D4FF24]">
          <CalendarDays className="h-3.5 w-3.5" />
          Availability checked for {formatDate(pickup)} →{" "}
          {formatDate(returnDate)} ({days} {days === 1 ? "day" : "days"})
        </div>
      )}

      <div className="mt-6 flex flex-wrap items-center gap-3 text-xs text-[#A6A8B0]">
        <span>
          <strong className="text-[#D4FF24]">{availableCount}</strong> Available
        </span>
        {bookedCount > 0 && (
          <>
            <span>·</span>
            <span>
              <strong className="text-neutral-200">{bookedCount}</strong> Booked
              {days > 0 ? " for selected dates" : " today"}
            </span>
          </>
        )}
      </div>

      {withStatus.length === 0 ? (
        <div className="mt-8 flex flex-col items-center justify-center rounded-xl border border-dashed border-[#262932] bg-[#15171D] px-6 py-16 text-center">
          <CarFront className="h-10 w-10 text-[#262932]" />
          <h2 className="mt-3 text-base font-semibold text-white">
            No matching cars found
          </h2>
          <p className="mt-1 text-sm text-[#A6A8B0]">
            Try changing seating capacity, transmission, fuel, or selected
            dates.
          </p>
        </div>
      ) : (
        <div className="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {withStatus.map(({ car, state }) => (
            <CarCard
              key={car.id}
              car={car}
              queryString={queryString}
              availabilityState={state}
            />
          ))}
        </div>
      )}
    </div>
  );
}
