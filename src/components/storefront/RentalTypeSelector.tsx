"use client";

import { CarFront, Check, UserRound } from "lucide-react";
import { formatINR } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";

export type RentalTypeChoice = "with_driver" | "without_driver";

export function RentalTypeSelector({
  value,
  onChange,
  dailyRate,
  withDriverRatePerKm,
  error,
}: {
  value: RentalTypeChoice | null;
  onChange: (next: RentalTypeChoice) => void;
  dailyRate: number;
  withDriverRatePerKm: number | null;
  error?: string;
}) {
  const hasPerKmRate =
    withDriverRatePerKm !== null && withDriverRatePerKm > 0;

  return (
    <section
      aria-labelledby="choose-rental-type-heading"
      className="rounded-2xl border border-[#FF5A1F]/45 bg-[#08090C] p-4 sm:p-5"
    >
      <div className="mb-3.5 flex items-center justify-between gap-2">
        <h3
          id="choose-rental-type-heading"
          className="text-xs font-extrabold uppercase tracking-[0.2em] text-white sm:text-[13px]"
        >
          CHOOSE YOUR RENTAL TYPE
        </h3>
        <span className="rounded-md border border-[#FF5A1F]/40 bg-[#FF5A1F]/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#FF5A1F]">
          Required
        </span>
      </div>

      <div
        role="radiogroup"
        aria-labelledby="choose-rental-type-heading"
        aria-required="true"
        className="grid grid-cols-1 gap-3 sm:grid-cols-2"
      >
        {/* WITH DRIVER CARD */}
        <button
          type="button"
          role="radio"
          aria-checked={value === "with_driver"}
          onClick={() => onChange("with_driver")}
          className={cn(
            "group relative flex min-h-[126px] flex-col items-start justify-between rounded-xl border-2 bg-[#15171D] p-4 text-left transition-all duration-200 ease-out active:scale-[0.985]",
            value === "with_driver"
              ? "border-[#FF5A1F] bg-[#1C1616] shadow-[0_0_0_1px_rgba(255,90,31,0.35)]"
              : "border-[#262932] hover:border-[#FF5A1F]/65"
          )}
        >
          <div className="flex w-full items-start justify-between gap-2">
            <span
              className={cn(
                "flex h-10 w-10 items-center justify-center rounded-lg border transition-colors duration-200",
                value === "with_driver"
                  ? "border-[#FF5A1F] bg-[#FF5A1F] text-white"
                  : "border-[#262932] bg-[#08090C] text-[#FF5A1F] group-hover:border-[#FF5A1F]/60"
              )}
            >
              <UserRound className="h-5 w-5" />
            </span>

            <span
              className={cn(
                "flex h-6 w-6 items-center justify-center rounded-full border transition-all duration-200",
                value === "with_driver"
                  ? "scale-100 border-[#FF5A1F] bg-[#FF5A1F] text-white"
                  : "border-[#262932] bg-[#08090C] text-transparent"
              )}
              aria-hidden="true"
            >
              <Check className="h-3.5 w-3.5" strokeWidth={3} />
            </span>
          </div>

          <div className="mt-3 w-full">
            <p className="text-sm font-extrabold uppercase tracking-wide text-white">
              WITH DRIVER
            </p>
            <p className="mt-1 text-xs leading-snug text-[#A6A8B0]">
              Professional driver included.
            </p>
            <p className="mt-0.5 text-xs font-medium text-[#A6A8B0]">
              Per kilometre pricing.
            </p>
            <p className="tabular-nums mt-2 text-xs font-bold text-[#FF5A1F]">
              {hasPerKmRate
                ? `${formatINR(withDriverRatePerKm)} / KM`
                : "Rate not configured yet"}
            </p>
          </div>
        </button>

        {/* WITHOUT DRIVER CARD */}
        <button
          type="button"
          role="radio"
          aria-checked={value === "without_driver"}
          onClick={() => onChange("without_driver")}
          className={cn(
            "group relative flex min-h-[126px] flex-col items-start justify-between rounded-xl border-2 bg-[#15171D] p-4 text-left transition-all duration-200 ease-out active:scale-[0.985]",
            value === "without_driver"
              ? "border-[#FF5A1F] bg-[#1C1616] shadow-[0_0_0_1px_rgba(255,90,31,0.35)]"
              : "border-[#262932] hover:border-[#FF5A1F]/65"
          )}
        >
          <div className="flex w-full items-start justify-between gap-2">
            <span
              className={cn(
                "flex h-10 w-10 items-center justify-center rounded-lg border transition-colors duration-200",
                value === "without_driver"
                  ? "border-[#FF5A1F] bg-[#FF5A1F] text-white"
                  : "border-[#262932] bg-[#08090C] text-[#FF5A1F] group-hover:border-[#FF5A1F]/60"
              )}
            >
              <CarFront className="h-5 w-5" />
            </span>

            <span
              className={cn(
                "flex h-6 w-6 items-center justify-center rounded-full border transition-all duration-200",
                value === "without_driver"
                  ? "scale-100 border-[#FF5A1F] bg-[#FF5A1F] text-white"
                  : "border-[#262932] bg-[#08090C] text-transparent"
              )}
              aria-hidden="true"
            >
              <Check className="h-3.5 w-3.5" strokeWidth={3} />
            </span>
          </div>

          <div className="mt-3 w-full">
            <p className="text-sm font-extrabold uppercase tracking-wide text-white">
              WITHOUT DRIVER
            </p>
            <p className="mt-1 text-xs leading-snug text-[#A6A8B0]">
              Self-drive rental.
            </p>
            <p className="mt-0.5 text-xs font-medium text-[#A6A8B0]">
              Existing daily rental pricing.
            </p>
            <p className="tabular-nums mt-2 text-xs font-bold text-[#D4FF24]">
              {formatINR(dailyRate)} / day
            </p>
          </div>
        </button>
      </div>

      {error && <p className="mt-2.5 text-xs font-medium text-rose-400">{error}</p>}
    </section>
  );
}
