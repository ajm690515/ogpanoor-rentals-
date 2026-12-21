"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, CarFront, Users } from "lucide-react";
import type { Car } from "@/types/domain";
import { formatINR } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";

export function SeatingCategorySection({ cars }: { cars: Car[] }) {
  const [selectedSeats, setSelectedSeats] = useState<5 | 7>(5);

  const fiveSeaters = cars.filter((c) => c.seats === 5);
  const sevenSeaters = cars.filter((c) => c.seats === 7);
  const filtered = selectedSeats === 5 ? fiveSeaters : sevenSeaters;

  return (
    <section
      id="seating-categories"
      className="mx-auto max-w-5xl px-4 py-14 sm:px-6 sm:py-16"
    >
      <div className="mb-6">
        <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#FF5A1F]">
          Fleet Categories
        </p>
        <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
          Choose by seating capacity
        </h2>
      </div>

      {/* Prominent 5 Seater & 7 Seater Controls */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4">
        <button
          type="button"
          onClick={() => setSelectedSeats(5)}
          className={cn(
            "flex min-h-[78px] flex-col items-start justify-center rounded-xl border p-4 text-left transition-colors sm:min-h-[86px] sm:p-5",
            selectedSeats === 5
              ? "border-[#FF5A1F] bg-[#FF5A1F] text-white"
              : "border-[#262932] bg-[#15171D] text-white hover:border-[#FF5A1F]/60"
          )}
        >
          <span className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.16em]">
            <Users className="h-4 w-4" />5 Seater
          </span>
          <span
            className={cn(
              "mt-1 text-xs font-medium",
              selectedSeats === 5 ? "text-orange-50" : "text-[#A6A8B0]"
            )}
          >
            {fiveSeaters.length} available
          </span>
        </button>

        <button
          type="button"
          onClick={() => setSelectedSeats(7)}
          className={cn(
            "flex min-h-[78px] flex-col items-start justify-center rounded-xl border p-4 text-left transition-colors sm:min-h-[86px] sm:p-5",
            selectedSeats === 7
              ? "border-[#FF5A1F] bg-[#FF5A1F] text-white"
              : "border-[#262932] bg-[#15171D] text-white hover:border-[#FF5A1F]/60"
          )}
        >
          <span className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.16em]">
            <Users className="h-4 w-4" />7 Seater
          </span>
          <span
            className={cn(
              "mt-1 text-xs font-medium",
              selectedSeats === 7 ? "text-orange-50" : "text-[#A6A8B0]"
            )}
          >
            {sevenSeaters.length} available
          </span>
        </button>
      </div>

      {/* Swipe-friendly row on mobile, crisp 2-col grid on tablet/desktop */}
      <div className="mt-6">
        {filtered.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#262932] bg-[#15171D] px-5 py-12 text-center text-sm text-[#A6A8B0]">
            No {selectedSeats}-seater vehicles are currently available.
          </div>
        ) : (
          <div className="no-scrollbar flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2 sm:grid sm:grid-cols-2 sm:overflow-visible sm:pb-0">
            {filtered.map((car) => (
              <Link
                key={car.id}
                href={`/cars/${car.slug}`}
                className="group flex w-[84vw] max-w-[360px] shrink-0 snap-start flex-col overflow-hidden rounded-xl border border-[#262932] bg-[#15171D] transition-colors hover:border-[#FF5A1F] sm:w-auto sm:max-w-none"
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#08090C]">
                  {car.primaryImageUrl ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={car.primaryImageUrl}
                      alt={car.name}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 text-[#A6A8B0]">
                      <CarFront className="h-10 w-10 text-[#262932]" />
                      <span className="text-[10px]">Photo pending</span>
                    </div>
                  )}
                  <span className="absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-md border border-[#D4FF24]/30 bg-[#08090C]/85 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#D4FF24] backdrop-blur-sm">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#D4FF24]" />
                    Available
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3 p-4">
                  <div className="min-w-0">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#A6A8B0]">
                      {car.model} · {car.seats} Seats
                    </p>
                    <h3 className="mt-0.5 truncate text-base font-bold text-white transition-colors group-hover:text-[#FF5A1F]">
                      {car.name}
                    </h3>
                  </div>

                  <div className="flex shrink-0 items-center gap-2.5">
                    <div className="text-right">
                      <p className="tabular-nums text-lg font-extrabold text-white">
                        {formatINR(car.dailyRate)}
                      </p>
                      <p className="text-[10px] text-[#A6A8B0]">/day</p>
                    </div>
                    <ArrowRight className="h-4 w-4 text-[#FF5A1F] transition-transform group-hover:translate-x-0.5" />
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}

        <div className="mt-6 text-center">
          <Link
            href={`/cars?seats=${selectedSeats}`}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#262932] bg-[#15171D] px-5 text-xs font-semibold text-white transition hover:border-[#FF5A1F]"
          >
            View all {selectedSeats}-seater cars
            <ArrowRight className="h-3.5 w-3.5 text-[#FF5A1F]" />
          </Link>
        </div>
      </div>
    </section>
  );
}
