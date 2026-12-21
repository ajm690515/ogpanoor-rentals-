"use client";

import { useActionState, useMemo, useState } from "react";
import {
  AlertCircle,
  Banknote,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Send,
  UserCheck,
  Wrench,
} from "lucide-react";
import type { Car } from "@/types/domain";
import type { CalendarBlockedRange } from "@/lib/queries/availability";
import {
  submitGuestBookingRequest,
  type GuestBookingActionState,
} from "@/lib/actions/bookings";
import {
  calculateRentalDays,
  formatDate,
  formatINR,
  getTodayIST,
} from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const initialState: GuestBookingActionState = {};

type RentalType = "without_driver" | "with_driver";

function toIsoDate(d: Date): string {
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function parseIsoUtc(iso: string): Date {
  return new Date(`${iso}T00:00:00Z`);
}

function addUtcDays(d: Date, days: number): Date {
  const next = new Date(d.getTime());
  next.setUTCDate(next.getUTCDate() + days);
  return next;
}

function formatMonth(d: Date): string {
  return new Intl.DateTimeFormat("en-IN", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(d);
}

export function CustomerAvailabilityCalendar({
  car,
  blockedRanges,
  includedKmPerDay,
  extraKmCharge,
  initialPickup,
  initialReturn,
}: {
  car: Car;
  blockedRanges: CalendarBlockedRange[];
  includedKmPerDay: number | null;
  extraKmCharge: number | null;
  initialPickup?: string;
  initialReturn?: string;
}) {
  const todayIso = getTodayIST();
  const isMaintenance = car.status !== "available";

  const [formState, formAction, isSubmitting] = useActionState(
    submitGuestBookingRequest,
    initialState
  );

  const [rentalType, setRentalType] = useState<RentalType | null>(null);
  const [rentalTypeError, setRentalTypeError] = useState("");

  const [monthCursor, setMonthCursor] = useState(() => {
    const seed =
      initialPickup && initialPickup >= todayIso ? initialPickup : todayIso;
    const d = parseIsoUtc(seed);
    return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1));
  });

  const [pickup, setPickup] = useState<string | null>(
    initialPickup && initialPickup >= todayIso ? initialPickup : null
  );
  const [returnDate, setReturnDate] = useState<string | null>(
    initialPickup && initialReturn && initialReturn > initialPickup
      ? initialReturn
      : null
  );
  const [rangeError, setRangeError] = useState("");

  function getNightStatus(iso: string): "available" | "confirmed" | "pending" {
    if (
      blockedRanges.some(
        (r) =>
          r.status === "confirmed" && r.pickupDate <= iso && r.returnDate > iso
      )
    ) {
      return "confirmed";
    }
    if (
      blockedRanges.some(
        (r) => r.status === "pending" && r.pickupDate <= iso && r.returnDate > iso
      )
    ) {
      return "pending";
    }
    return "available";
  }

  function isRangeCompletelyAvailable(start: string, end: string): boolean {
    if (end <= start) return false;
    return !blockedRanges.some(
      (r) => start < r.returnDate && r.pickupDate < end
    );
  }

  const gridDays = useMemo(() => {
    const lastOfMonth = new Date(
      Date.UTC(monthCursor.getUTCFullYear(), monthCursor.getUTCMonth() + 1, 0)
    );
    const start = addUtcDays(monthCursor, -monthCursor.getUTCDay());
    const end = addUtcDays(lastOfMonth, 6 - lastOfMonth.getUTCDay());
    const list: Date[] = [];
    for (let d = start; d <= end; d = addUtcDays(d, 1)) {
      list.push(d);
    }
    return list;
  }, [monthCursor]);

  const currentMonth = monthCursor.getUTCMonth();
  const minMonth = useMemo(() => {
    const t = parseIsoUtc(todayIso);
    return new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), 1));
  }, [todayIso]);

  function handleDayClick(iso: string) {
    if (isMaintenance || iso < todayIso) return;
    setRangeError("");

    if (!pickup || (pickup && returnDate)) {
      if (getNightStatus(iso) !== "available") {
        setRangeError("That pickup date is unavailable.");
        return;
      }
      setPickup(iso);
      setReturnDate(null);
      return;
    }

    if (iso <= pickup) {
      if (getNightStatus(iso) !== "available") {
        setRangeError("That pickup date is unavailable.");
        return;
      }
      setPickup(iso);
      setReturnDate(null);
      return;
    }

    if (!isRangeCompletelyAvailable(pickup, iso)) {
      setRangeError(
        "Selected dates overlap an unavailable date. Please choose consecutive available dates."
      );
      return;
    }

    setReturnDate(iso);
  }

  const days =
    pickup && returnDate ? calculateRentalDays(pickup, returnDate) : 0;
  const estTotal = days > 0 ? days * car.dailyRate : 0;
  const fieldError = (key: string) => formState.fieldErrors?.[key];

  return (
    <div
      id="availability-calendar"
      className="rounded-2xl border border-[#262932] bg-[#15171D] p-5 sm:p-6"
    >
      {/* Pricing Header */}
      <div className="flex items-end justify-between border-b border-[#262932] pb-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#FF5A1F]">
            Daily Rental
          </p>
          <p className="tabular-nums mt-0.5 text-3xl font-extrabold text-white">
            {formatINR(car.dailyRate)}
            <span className="text-sm font-medium text-[#A6A8B0]"> /day</span>
          </p>
        </div>
        <div className="text-right">
          <p className="text-[10px] uppercase tracking-wider text-[#A6A8B0]">
            Deposit
          </p>
          <p className="tabular-nums text-sm font-semibold text-white">
            {formatINR(car.securityDeposit)}
          </p>
        </div>
      </div>

      {/* KM Pricing Mini Strip */}
      <div className="mt-4 grid grid-cols-2 gap-2.5 text-xs">
        <div className="rounded-lg border border-[#262932] bg-[#08090C] p-3">
          <p className="text-[10px] uppercase tracking-wider text-[#A6A8B0]">
            Included KM
          </p>
          <p className="mt-0.5 font-semibold text-white">
            {includedKmPerDay !== null
              ? `${includedKmPerDay} KM / Day`
              : "Confirm with desk"}
          </p>
        </div>
        <div className="rounded-lg border border-[#262932] bg-[#08090C] p-3">
          <p className="text-[10px] uppercase tracking-wider text-[#A6A8B0]">
            Extra KM Rate
          </p>
          <p className="mt-0.5 font-semibold text-white">
            {extraKmCharge !== null
              ? `${formatINR(extraKmCharge)} / KM`
              : "Confirm with desk"}
          </p>
        </div>
      </div>

      {/* Mandatory Rental Type Selection: With Driver / Without Driver (Self Drive) */}
      <div className="mt-4 rounded-xl border border-[#262932] bg-[#08090C] p-3.5">
        <p className="mb-2.5 flex items-center justify-between text-[11px] font-bold uppercase tracking-[0.16em] text-[#A6A8B0]">
          <span className="inline-flex items-center gap-1.5">
            <UserCheck className="h-3.5 w-3.5 text-[#FF5A1F]" />
            Rental Type *
          </span>
          <span className="text-[10px] font-semibold tracking-normal text-[#D4FF24]">
            Required
          </span>
        </p>
        <div
          role="radiogroup"
          aria-label="Rental Type"
          aria-required="true"
          className="grid grid-cols-1 gap-2 sm:grid-cols-2"
        >
          <button
            type="button"
            role="radio"
            aria-checked={rentalType === "with_driver"}
            onClick={() => {
              setRentalType("with_driver");
              setRentalTypeError("");
            }}
            className={cn(
              "flex min-h-[48px] items-center justify-between rounded-lg border px-3.5 text-left text-xs font-bold transition-colors",
              rentalType === "with_driver"
                ? "border-[#FF5A1F] bg-[#FF5A1F] text-white"
                : "border-[#262932] bg-[#15171D] text-[#A6A8B0] hover:border-[#FF5A1F]/70 hover:text-white"
            )}
          >
            <span>With Driver</span>
            <span
              className={cn(
                "h-3 w-3 shrink-0 rounded-full border",
                rentalType === "with_driver"
                  ? "border-[#D4FF24] bg-[#D4FF24]"
                  : "border-[#A6A8B0]/40"
              )}
            />
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={rentalType === "without_driver"}
            onClick={() => {
              setRentalType("without_driver");
              setRentalTypeError("");
            }}
            className={cn(
              "flex min-h-[48px] items-center justify-between rounded-lg border px-3.5 text-left text-xs font-bold transition-colors",
              rentalType === "without_driver"
                ? "border-[#FF5A1F] bg-[#FF5A1F] text-white"
                : "border-[#262932] bg-[#15171D] text-[#A6A8B0] hover:border-[#FF5A1F]/70 hover:text-white"
            )}
          >
            <span>Without Driver (Self Drive)</span>
            <span
              className={cn(
                "h-3 w-3 shrink-0 rounded-full border",
                rentalType === "without_driver"
                  ? "border-[#D4FF24] bg-[#D4FF24]"
                  : "border-[#A6A8B0]/40"
              )}
            />
          </button>
        </div>
        {(rentalTypeError || fieldError("rentalType")) && (
          <p className="mt-2 text-xs font-medium text-rose-400">
            {rentalTypeError || fieldError("rentalType")}
          </p>
        )}
      </div>

      {isMaintenance && (
        <div className="mt-4 flex items-start gap-2.5 rounded-lg border border-amber-500/30 bg-amber-950/40 p-3 text-xs text-amber-200">
          <Wrench className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
          <p>
            This vehicle is currently under maintenance and unavailable for
            booking.
          </p>
        </div>
      )}

      {/* Calendar Navigation */}
      <div className="mt-5 flex items-center justify-between">
        <h2 className="flex items-center gap-1.5 text-sm font-bold text-white">
          <CalendarDays className="h-4 w-4 text-[#FF5A1F]" />
          {formatMonth(monthCursor)}
        </h2>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={monthCursor <= minMonth}
            onClick={() =>
              setMonthCursor(
                new Date(
                  Date.UTC(
                    monthCursor.getUTCFullYear(),
                    monthCursor.getUTCMonth() - 1,
                    1
                  )
                )
              )
            }
            aria-label="Previous month"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#262932] bg-[#08090C] text-white transition hover:border-[#FF5A1F] hover:bg-[#FF5A1F] disabled:opacity-30"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() =>
              setMonthCursor(
                new Date(
                  Date.UTC(
                    monthCursor.getUTCFullYear(),
                    monthCursor.getUTCMonth() + 1,
                    1
                  )
                )
              )
            }
            aria-label="Next month"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#262932] bg-[#08090C] text-white transition hover:border-[#FF5A1F] hover:bg-[#FF5A1F]"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Month Grid */}
      <div className="mt-3 grid grid-cols-7 gap-1.5 text-center">
        {WEEKDAYS.map((w) => (
          <div
            key={w}
            className="py-1 text-[10px] font-semibold uppercase tracking-wider text-[#A6A8B0]/70"
          >
            {w}
          </div>
        ))}

        {gridDays.map((day) => {
          const iso = toIsoDate(day);
          const isOutside = day.getUTCMonth() !== currentMonth;
          const isPast = iso < todayIso;
          const nightStatus = getNightStatus(iso);
          const isSelectedStart = pickup === iso;
          const isSelectedEnd = returnDate === iso;
          const isInRange =
            pickup !== null &&
            returnDate !== null &&
            iso > pickup &&
            iso < returnDate;

          // Same-day turnover rule: allow returning on the start day of a booked block
          const canSelectAsReturn =
            pickup !== null &&
            !returnDate &&
            iso > pickup &&
            isRangeCompletelyAvailable(pickup, iso);

          const disabled =
            isMaintenance ||
            isPast ||
            (nightStatus !== "available" && !canSelectAsReturn);

          return (
            <button
              key={iso}
              type="button"
              disabled={disabled}
              onClick={() => handleDayClick(iso)}
              className={cn(
                "flex h-10 items-center justify-center rounded-lg text-xs font-bold transition sm:h-11",
                isOutside && "opacity-25",
                isSelectedStart || isSelectedEnd
                  ? "bg-[#FF5A1F] text-white"
                  : isInRange
                    ? "bg-[#FF5A1F]/25 text-white"
                    : isMaintenance
                      ? "cursor-not-allowed border border-amber-500/25 bg-amber-950/50 text-amber-300/70"
                      : isPast
                        ? "cursor-not-allowed text-[#262932]"
                        : nightStatus === "confirmed"
                          ? canSelectAsReturn
                            ? "border border-dashed border-[#FF5A1F] bg-neutral-800/80 text-white hover:bg-[#FF5A1F]/25"
                            : "cursor-not-allowed bg-neutral-800/80 text-neutral-500 line-through"
                          : nightStatus === "pending"
                            ? canSelectAsReturn
                              ? "border border-dashed border-[#FF5A1F] bg-amber-950/35 text-white"
                              : "cursor-not-allowed border border-dashed border-amber-500/30 bg-amber-950/30 text-amber-300/60"
                            : "border border-[#D4FF24]/25 bg-[#D4FF24]/[0.08] text-[#D4FF24] hover:border-[#D4FF24] hover:bg-[#D4FF24]/20"
              )}
              title={
                isMaintenance
                  ? "Maintenance"
                  : nightStatus === "confirmed"
                    ? "Booked"
                    : nightStatus === "pending"
                      ? "Pending request"
                      : iso
              }
            >
              {day.getUTCDate()}
            </button>
          );
        })}
      </div>

      {/* Legend */}
      <div className="mt-3.5 flex flex-wrap gap-3 text-[10px] text-[#A6A8B0]">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded border border-[#D4FF24]/50 bg-[#D4FF24]/20" />
          Available
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded bg-neutral-700" />
          Booked
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded border border-amber-500/40 bg-amber-950" />
          Maintenance
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded bg-[#FF5A1F]" />
          Selected
        </span>
      </div>

      {rangeError && (
        <p className="mt-3 text-xs font-medium text-rose-400">{rangeError}</p>
      )}

      {/* Selected Range Summary */}
      <div className="mt-4 space-y-2 rounded-xl border border-[#262932] bg-[#08090C] p-4 text-xs">
        <div className="flex justify-between text-[#A6A8B0]">
          <span>Pickup</span>
          <span className="font-semibold text-white">
            {pickup ? formatDate(pickup) : "Tap start date"}
          </span>
        </div>
        <div className="flex justify-between text-[#A6A8B0]">
          <span>Return</span>
          <span className="font-semibold text-white">
            {returnDate
              ? formatDate(returnDate)
              : pickup
                ? "Tap end date"
                : "—"}
          </span>
        </div>
        <div className="flex justify-between text-[#A6A8B0]">
          <span>Rental Type</span>
          <span
            className={cn(
              "font-semibold",
              rentalType ? "text-[#D4FF24]" : "text-neutral-400"
            )}
          >
            {rentalType === "with_driver"
              ? "With Driver"
              : rentalType === "without_driver"
                ? "Without Driver (Self Drive)"
                : "Select option above"}
          </span>
        </div>
        {days > 0 && (
          <div className="flex justify-between border-t border-[#262932] pt-2 text-sm font-extrabold text-white">
            <span>
              Total ({days} {days === 1 ? "day" : "days"})
            </span>
            <span className="tabular-nums text-[#D4FF24]">
              {formatINR(estTotal)}
            </span>
          </div>
        )}
      </div>

      {/* Inline Premium Booking Form */}
      {!isMaintenance && pickup && returnDate && days > 0 ? (
        <form
          action={formAction}
          onSubmit={(e) => {
            if (!rentalType) {
              e.preventDefault();
              setRentalTypeError(
                "Please select With Driver or Without Driver (Self Drive) before submitting."
              );
            }
          }}
          className="mt-5 space-y-3.5 border-t border-[#262932] pt-5"
        >
          <input type="hidden" name="carId" value={car.id} />
          <input type="hidden" name="rentalType" value={rentalType ?? ""} />
          <input
            type="text"
            name="website"
            tabIndex={-1}
            autoComplete="off"
            className="hidden"
            aria-hidden="true"
          />

          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#FF5A1F]">
            Quick Booking Request
          </p>

          {formState.error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
              <p>{formState.error}</p>
            </div>
          )}

          <label className="block">
            <span className="text-[11px] font-medium text-[#A6A8B0]">
              Customer Name *
            </span>
            <input
              type="text"
              name="fullName"
              required
              autoComplete="name"
              placeholder="Enter your full name"
              className="mt-1 h-12 w-full rounded-lg border border-[#262932] bg-[#08090C] px-3.5 text-sm text-white placeholder-[#A6A8B0]/50 outline-none focus:border-[#FF5A1F]"
            />
            {fieldError("fullName") && (
              <p className="mt-1 text-xs text-rose-400">
                {fieldError("fullName")}
              </p>
            )}
          </label>

          <label className="block">
            <span className="text-[11px] font-medium text-[#A6A8B0]">
              Mobile Number *
            </span>
            <input
              type="tel"
              name="phone"
              inputMode="tel"
              autoComplete="tel"
              required
              placeholder="+91 98XXXXXXXX"
              className="mt-1 h-12 w-full rounded-lg border border-[#262932] bg-[#08090C] px-3.5 text-sm text-white placeholder-[#A6A8B0]/50 outline-none focus:border-[#FF5A1F]"
            />
            {fieldError("phone") && (
              <p className="mt-1 text-xs text-rose-400">
                {fieldError("phone")}
              </p>
            )}
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-[11px] font-medium text-[#A6A8B0]">
                Pickup Date
              </span>
              <input
                type="date"
                name="pickupDate"
                value={pickup}
                readOnly
                className="mt-1 h-11 w-full rounded-lg border border-[#262932] bg-[#08090C]/70 px-2.5 text-xs text-white outline-none"
              />
            </label>
            <label className="block">
              <span className="text-[11px] font-medium text-[#A6A8B0]">
                Return Date
              </span>
              <input
                type="date"
                name="returnDate"
                value={returnDate}
                readOnly
                className="mt-1 h-11 w-full rounded-lg border border-[#262932] bg-[#08090C]/70 px-2.5 text-xs text-white outline-none"
              />
            </label>
          </div>

          <div className="flex items-start gap-2 rounded-lg border border-[#262932] bg-[#08090C] p-3 text-[11px] text-[#A6A8B0]">
            <Banknote className="mt-0.5 h-4 w-4 shrink-0 text-[#D4FF24]" />
            <span>
              No login required. Cash payment only. Full dates are re-validated
              on our server before saving.
            </span>
          </div>

          <button
            type="submit"
            disabled={isSubmitting || !rentalType}
            className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-[#FF5A1F] px-5 text-sm font-bold text-white transition-colors hover:bg-[#FF6E3A] disabled:cursor-not-allowed disabled:bg-[#262932] disabled:text-[#A6A8B0]"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Sending Request…
              </>
            ) : !rentalType ? (
              "Select Rental Type to Submit"
            ) : (
              <>
                <Send className="h-4 w-4" />
                Submit Booking Request
              </>
            )}
          </button>
        </form>
      ) : (
        <p className="mt-4 rounded-lg border border-[#262932] bg-[#08090C] px-4 py-3 text-center text-xs font-medium text-[#A6A8B0]">
          {isMaintenance
            ? "Unavailable due to maintenance"
            : "Select available green dates above to continue"}
        </p>
      )}
    </div>
  );
}
