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
      className="mx-auto max-w-5xl px-4 py-12 sm:px-6 sm:py-16"
    >
      <div className="mb-5">
        <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#D4FF24]">
          Select Capacity
        </p>
        <h2 className="mt-1 text-2xl font-bold tracking-tight text-white sm:text-3xl">
          Choose your ride size
        </h2>
      </div>

      {/* Prominent 5 SEATER & 7 SEATER Touch Buttons */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4">
        <button
          type="button"
          onClick={() => setSelectedSeats(5)}
          className={cn(
            "flex min-h-[78px] flex-col items-start justify-center rounded-2xl border p-4 text-left transition-all sm:min-h-[88px] sm:p-5",
            selectedSeats === 5
              ? "border-[#1558C9] bg-gradient-to-br from-[#1558C9] to-[#0E3F94] text-white shadow-[0_0_28px_rgba(21,88,201,0.4)]"
              : "border-white/10 bg-[#0A0D14] text-white hover:border-[#1558C9]/60"
          )}
        >
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider">
            <Users
              className={cn(
                "h-4 w-4",
                selectedSeats === 5 ? "text-[#D4FF24]" : "text-[#1558C9]"
              )}
            />
            5 SEATER
          </span>
          <span
            className={cn(
              "mt-1 text-[11px] font-medium",
              selectedSeats === 5 ? "text-blue-100" : "text-neutral-400"
            )}
          >
            {fiveSeaters.length} available
          </span>
        </button>

        <button
          type="button"
          onClick={() => setSelectedSeats(7)}
          className={cn(
            "flex min-h-[78px] flex-col items-start justify-center rounded-2xl border p-4 text-left transition-all sm:min-h-[88px] sm:p-5",
            selectedSeats === 7
              ? "border-[#1558C9] bg-gradient-to-br from-[#1558C9] to-[#0E3F94] text-white shadow-[0_0_28px_rgba(21,88,201,0.4)]"
              : "border-white/10 bg-[#0A0D14] text-white hover:border-[#1558C9]/60"
          )}
        >
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider">
            <Users
              className={cn(
                "h-4 w-4",
                selectedSeats === 7 ? "text-[#D4FF24]" : "text-[#1558C9]"
              )}
            />
            7 SEATER
          </span>
          <span
            className={cn(
              "mt-1 text-[11px] font-medium",
              selectedSeats === 7 ? "text-blue-100" : "text-neutral-400"
            )}
          >
            {sevenSeaters.length} available
          </span>
        </button>
      </div>

      {/* Filtered Vehicles */}
      <div className="mt-6">
        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/15 bg-[#0A0D14]/70 px-5 py-10 text-center text-sm text-neutral-400">
            No {selectedSeats}-seater vehicles are currently available.
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {filtered.map((car) => (
              <Link
                key={car.id}
                href={`/cars/${car.slug}`}
                className="group flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#0A0D14] shadow-xl transition hover:border-[#1558C9]"
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#05070C]">
                  {car.primaryImageUrl ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={car.primaryImageUrl}
                      alt={car.name}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 text-neutral-500">
                      <CarFront className="h-10 w-10 text-[#1558C9]/55" />
                      <span className="text-[10px] text-neutral-400">
                        Photo pending
                      </span>
                    </div>
                  )}
                  <span className="absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-full border border-[#D4FF24]/35 bg-[#030407]/80 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#D4FF24] backdrop-blur-sm">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#D4FF24]" />
                    Available
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3 p-4">
                  <div className="min-w-0">
                    <p className="text-[10px] font-semibold uppercase tracking-widest text-neutral-400">
                      {car.model} · {car.seats} Seats
                    </p>
                    <h3 className="truncate text-base font-bold text-white group-hover:text-blue-300">
                      {car.name}
                    </h3>
                  </div>

                  <div className="flex shrink-0 items-center gap-2.5">
                    <div className="text-right">
                      <p className="tabular-nums text-lg font-bold text-white">
                        {formatINR(car.dailyRate)}
                      </p>
                      <p className="text-[10px] text-neutral-400">/day</p>
                    </div>
                    <ArrowRight className="h-4 w-4 text-[#1558C9] transition-transform group-hover:translate-x-0.5" />
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}

        <div className="mt-5 text-center">
          <Link
            href={`/cars?seats=${selectedSeats}`}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-white/15 bg-[#0A0D14] px-5 text-xs font-semibold text-white transition hover:border-[#1558C9] hover:bg-[#1558C9]/15"
          >
            See all {selectedSeats}-seater cars
            <ArrowRight className="h-3.5 w-3.5 text-[#D4FF24]" />
          </Link>
        </div>
      </div>
    </section>
  );
}
