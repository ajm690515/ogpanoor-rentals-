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
      className="rounded-3xl border border-white/10 bg-[#0A0D14] p-5 shadow-2xl sm:p-6"
    >
      {/* Pricing Header */}
      <div className="flex items-end justify-between border-b border-white/10 pb-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-widest text-[#D4FF24]">
            Daily Rental
          </p>
          <p className="tabular-nums mt-0.5 text-3xl font-extrabold text-white">
            {formatINR(car.dailyRate)}
            <span className="text-sm font-medium text-neutral-400"> /day</span>
          </p>
        </div>
        <div className="text-right">
          <p className="text-[10px] uppercase tracking-wider text-neutral-400">
            Deposit
          </p>
          <p className="tabular-nums text-sm font-semibold text-neutral-200">
            {formatINR(car.securityDeposit)}
          </p>
        </div>
      </div>

      {/* KM Pricing Mini Strip */}
      <div className="mt-4 grid grid-cols-2 gap-2.5 text-xs">
        <div className="rounded-xl border border-white/5 bg-[#030407] p-3">
          <p className="text-[10px] uppercase tracking-wider text-neutral-400">
            Included KM
          </p>
          <p className="mt-0.5 font-semibold text-white">
            {includedKmPerDay !== null
              ? `${includedKmPerDay} KM / Day`
              : "Confirm with desk"}
          </p>
        </div>
        <div className="rounded-xl border border-white/5 bg-[#030407] p-3">
          <p className="text-[10px] uppercase tracking-wider text-neutral-400">
            Extra KM Rate
          </p>
          <p className="mt-0.5 font-semibold text-white">
            {extraKmCharge !== null
              ? `${formatINR(extraKmCharge)} / KM`
              : "Confirm with desk"}
          </p>
        </div>
      </div>

      {isMaintenance && (
        <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-950/50 p-3 text-xs text-amber-200">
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
          <CalendarDays className="h-4 w-4 text-[#1558C9]" />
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
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-[#030407] text-white transition hover:border-[#1558C9] hover:bg-[#1558C9] disabled:opacity-30"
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
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-[#030407] text-white transition hover:border-[#1558C9] hover:bg-[#1558C9]"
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
            className="py-1 text-[10px] font-semibold uppercase tracking-wider text-neutral-500"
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
                "flex h-10 items-center justify-center rounded-lg text-xs font-semibold transition sm:h-11",
                isOutside && "opacity-25",
                isSelectedStart || isSelectedEnd
                  ? "bg-[#1558C9] text-white shadow-[0_0_18px_rgba(21,88,201,0.55)] ring-1 ring-[#D4FF24]/60"
                  : isInRange
                    ? "bg-[#1558C9]/30 text-white"
                    : isMaintenance
                      ? "cursor-not-allowed border border-amber-500/25 bg-amber-950/55 text-amber-300/70"
                      : isPast
                        ? "cursor-not-allowed text-neutral-700"
                        : nightStatus === "confirmed"
                          ? canSelectAsReturn
                            ? "border border-dashed border-[#1558C9] bg-neutral-800/80 text-blue-200 hover:bg-[#1558C9]/30"
                            : "cursor-not-allowed bg-neutral-800/80 text-neutral-500 line-through"
                          : nightStatus === "pending"
                            ? canSelectAsReturn
                              ? "border border-dashed border-[#1558C9] bg-amber-950/35 text-blue-200"
                              : "cursor-not-allowed border border-dashed border-amber-500/35 bg-amber-950/30 text-amber-300/60"
                            : "border border-[#D4FF24]/25 bg-[#D4FF24]/[0.08] text-[#D4FF24] hover:border-[#D4FF24]/70 hover:bg-[#D4FF24]/20"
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
      <div className="mt-3.5 flex flex-wrap gap-3 text-[10px] text-neutral-400">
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
          <span className="h-2.5 w-2.5 rounded bg-[#1558C9]" />
          Selected
        </span>
      </div>

      {rangeError && (
        <p className="mt-3 text-xs font-medium text-rose-400">{rangeError}</p>
      )}

      {/* Selected Range Summary */}
      <div className="mt-4 space-y-2 rounded-2xl border border-white/10 bg-[#030407] p-4 text-xs">
        <div className="flex justify-between text-neutral-400">
          <span>Pickup</span>
          <span className="font-semibold text-white">
            {pickup ? formatDate(pickup) : "Tap start date"}
          </span>
        </div>
        <div className="flex justify-between text-neutral-400">
          <span>Return</span>
          <span className="font-semibold text-white">
            {returnDate
              ? formatDate(returnDate)
              : pickup
                ? "Tap end date"
                : "—"}
          </span>
        </div>
        {days > 0 && (
          <div className="flex justify-between border-t border-white/10 pt-2 text-sm font-bold text-white">
            <span>
              Total ({days} {days === 1 ? "day" : "days"})
            </span>
            <span className="tabular-nums text-[#D4FF24]">
              {formatINR(estTotal)}
            </span>
          </div>
        )}
      </div>

      {/* Inline Simple 4-Field Booking Form */}
      {!isMaintenance && pickup && returnDate && days > 0 ? (
        <form
          action={formAction}
          className="mt-5 space-y-3.5 border-t border-white/10 pt-5"
        >
          <input type="hidden" name="carId" value={car.id} />
          <input
            type="text"
            name="website"
            tabIndex={-1}
            autoComplete="off"
            className="hidden"
            aria-hidden="true"
          />

          <p className="text-xs font-bold uppercase tracking-wider text-[#D4FF24]">
            Quick Booking Request (No Login Needed)
          </p>

          {formState.error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
              <p>{formState.error}</p>
            </div>
          )}

          <label className="block">
            <span className="text-[11px] font-medium text-neutral-300">
              Full Name *
            </span>
            <input
              type="text"
              name="fullName"
              required
              autoComplete="name"
              placeholder="Enter your full name"
              className="mt-1 h-12 w-full rounded-xl border border-white/15 bg-[#030407] px-3.5 text-sm text-white placeholder-neutral-500 outline-none focus:border-[#1558C9]"
            />
            {fieldError("fullName") && (
              <p className="mt-1 text-xs text-rose-400">
                {fieldError("fullName")}
              </p>
            )}
          </label>

          <label className="block">
            <span className="text-[11px] font-medium text-neutral-300">
              Mobile Number *
            </span>
            <input
              type="tel"
              name="phone"
              inputMode="tel"
              autoComplete="tel"
              required
              placeholder="+91 98XXXXXXXX"
              className="mt-1 h-12 w-full rounded-xl border border-white/15 bg-[#030407] px-3.5 text-sm text-white placeholder-neutral-500 outline-none focus:border-[#1558C9]"
            />
            {fieldError("phone") && (
              <p className="mt-1 text-xs text-rose-400">
                {fieldError("phone")}
              </p>
            )}
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-[11px] font-medium text-neutral-300">
                Pickup Date
              </span>
              <input
                type="date"
                name="pickupDate"
                value={pickup}
                readOnly
                className="mt-1 h-11 w-full rounded-xl border border-white/15 bg-[#030407]/70 px-2.5 text-xs text-white outline-none"
              />
            </label>
            <label className="block">
              <span className="text-[11px] font-medium text-neutral-300">
                Return Date
              </span>
              <input
                type="date"
                name="returnDate"
                value={returnDate}
                readOnly
                className="mt-1 h-11 w-full rounded-xl border border-white/15 bg-[#030407]/70 px-2.5 text-xs text-white outline-none"
              />
            </label>
          </div>

          <div className="flex items-start gap-2 rounded-xl border border-white/10 bg-[#030407] p-3 text-[11px] text-neutral-300">
            <Banknote className="mt-0.5 h-4 w-4 shrink-0 text-[#D4FF24]" />
            <span>
              Cash payment only. Availability is re-verified on our server
              before saving your request.
            </span>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#1558C9] px-5 text-sm font-bold text-white shadow-[0_0_24px_rgba(21,88,201,0.45)] transition hover:bg-[#1C66E0] disabled:opacity-60"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Sending Request…
              </>
            ) : (
              <>
                <Send className="h-4 w-4" />
                Submit Booking Request
              </>
            )}
          </button>
        </form>
      ) : (
        <p className="mt-4 rounded-full border border-[#1558C9]/50 bg-[#1558C9]/10 px-4 py-3 text-center text-xs font-semibold text-blue-200">
          {isMaintenance
            ? "Unavailable due to maintenance"
            : "Tap available lime dates above to open the booking form"}
        </p>
      )}
    </div>
  );
}
