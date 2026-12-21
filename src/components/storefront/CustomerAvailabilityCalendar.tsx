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
import { computeWithDriverAdvance } from "@/lib/utils/advance";
import { cn } from "@/lib/utils/cn";
import {
  WithDriverPaymentSection,
  type WithDriverPaymentConfig,
} from "@/components/storefront/WithDriverPaymentFields";
import { RentalTypeSelector } from "@/components/storefront/RentalTypeSelector";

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
  withDriverConfig,
  initialPickup,
  initialReturn,
}: {
  car: Car;
  blockedRanges: CalendarBlockedRange[];
  includedKmPerDay: number | null;
  extraKmCharge: number | null;
  withDriverConfig: WithDriverPaymentConfig;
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
  const [estimatedKmInput, setEstimatedKmInput] = useState("");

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
  const isWithDriver = rentalType === "with_driver";
  const parsedKm = Number(estimatedKmInput);
  const estimatedKm =
    isWithDriver && Number.isFinite(parsedKm) && parsedKm > 0
      ? Number(parsedKm.toFixed(2))
      : 0;
  const withDriverRate = withDriverConfig.ratePerKm;
  const withDriverConfigured = withDriverRate !== null && withDriverRate > 0;
  const withDriverEstTotal =
    withDriverConfigured && estimatedKm > 0
      ? Number((estimatedKm * withDriverRate).toFixed(2))
      : 0;
  const advanceCalc = computeWithDriverAdvance({
    estimatedTotal: withDriverEstTotal,
    advanceType: withDriverConfig.advanceType,
    advanceValue: withDriverConfig.advanceValue,
  });
  const selfDriveEstTotal = days > 0 ? days * car.dailyRate : 0;
  const fieldError = (key: string) => formState.fieldErrors?.[key];

  return (
    <div
      id="availability-calendar"
      className="rounded-2xl border border-[#262932] bg-[#15171D] p-5 sm:p-6"
    >
      {/* Neutral Pricing Header — Rental Type selector lives BELOW the date calendar */}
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

      {/* Self-Drive KM Pricing Mini Strip */}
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

      {/* Selected Dates Summary (right under calendar) */}
      <div className="mt-4 grid grid-cols-2 gap-2.5 rounded-xl border border-[#262932] bg-[#08090C] p-3.5 text-xs">
        <div>
          <p className="text-[10px] uppercase tracking-wider text-[#A6A8B0]">
            Pickup Date
          </p>
          <p className="mt-0.5 font-bold text-white">
            {pickup ? formatDate(pickup) : "Tap start date"}
          </p>
        </div>
        <div>
          <p className="text-[10px] uppercase tracking-wider text-[#A6A8B0]">
            Return Date
          </p>
          <p className="mt-0.5 font-bold text-white">
            {returnDate
              ? formatDate(returnDate)
              : pickup
                ? "Tap end date"
                : "—"}
          </p>
        </div>
      </div>

      {/* Prominent "CHOOSE YOUR RENTAL TYPE" Section — directly BELOW Pickup & Return Dates */}
      {!isMaintenance && (
        <div className="mt-5">
          <RentalTypeSelector
            value={rentalType}
            onChange={(next) => {
              setRentalType(next);
              setRentalTypeError("");
            }}
            dailyRate={car.dailyRate}
            withDriverRatePerKm={withDriverRate}
            error={rentalTypeError || fieldError("rentalType")}
          />
        </div>
      )}

      {/* Booking Summary */}
      {rentalType && (
        <div className="mt-4 space-y-2 rounded-xl border border-[#262932] bg-[#08090C] p-4 text-xs">
          <div className="flex justify-between text-[#A6A8B0]">
            <span>Vehicle</span>
            <span className="font-semibold text-white">{car.name}</span>
          </div>
          {days > 0 && (
            <div className="flex justify-between text-[#A6A8B0]">
              <span>Duration</span>
              <span className="font-semibold text-white">
                {days} {days === 1 ? "day" : "days"}
              </span>
            </div>
          )}
          <div className="flex justify-between text-[#A6A8B0]">
            <span>Rental Type</span>
            <span className="font-semibold text-[#D4FF24]">
              {rentalType === "with_driver"
                ? "With Driver"
                : "Without Driver (Self Drive)"}
            </span>
          </div>
          {!isWithDriver && days > 0 && (
            <div className="flex justify-between border-t border-[#262932] pt-2 text-sm font-extrabold text-white">
              <span>
                Total ({days} {days === 1 ? "day" : "days"})
              </span>
              <span className="tabular-nums text-[#D4FF24]">
                {formatINR(selfDriveEstTotal)}
              </span>
            </div>
          )}
          {isWithDriver && (
            <>
              <div className="flex justify-between text-[#A6A8B0]">
                <span>Per KM Rate</span>
                <span className="font-semibold text-white">
                  {withDriverConfigured
                    ? `${formatINR(withDriverRate)} / KM`
                    : "Not configured"}
                </span>
              </div>
              <div className="flex justify-between text-[#A6A8B0]">
                <span>Estimated Distance</span>
                <span className="font-semibold text-white">
                  {estimatedKm > 0 ? `${estimatedKm} KM` : "Enter below"}
                </span>
              </div>
              {estimatedKm > 0 && withDriverConfigured && (
                <>
                  <div className="flex justify-between border-t border-[#262932] pt-2 text-sm font-extrabold text-white">
                    <span>Estimated Total</span>
                    <span className="tabular-nums text-[#D4FF24]">
                      {formatINR(withDriverEstTotal)}
                    </span>
                  </div>
                  <div className="flex justify-between text-[#A6A8B0]">
                    <span>Advance Required</span>
                    <span className="tabular-nums font-semibold text-white">
                      {formatINR(advanceCalc.advanceRequired)}
                    </span>
                  </div>
                  <div className="flex justify-between text-[#A6A8B0]">
                    <span>Est. Remaining Balance</span>
                    <span className="tabular-nums font-semibold text-white">
                      {formatINR(advanceCalc.remainingBalance)}
                    </span>
                  </div>
                  <div className="flex justify-between text-[#A6A8B0]">
                    <span>Payment Verification</span>
                    <span className="font-semibold text-amber-300">
                      Pending Admin Verification
                    </span>
                  </div>
                </>
              )}
            </>
          )}
        </div>
      )}

      {/* Inline Premium Booking Form (shows ONLY after Dates + Rental Type are selected) */}
      {!isMaintenance && pickup && returnDate && days > 0 && rentalType ? (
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
            {isWithDriver
              ? "With Driver Booking Request"
              : "Quick Booking Request"}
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

          {/* Step B & C for With Driver ONLY */}
          {isWithDriver && (
            <div className="space-y-3.5">
              {!withDriverConfigured ? (
                <div className="rounded-lg border border-amber-500/30 bg-amber-950/35 p-3 text-xs text-amber-200">
                  With Driver per-KM rate has not been configured for this car
                  yet. Please choose Without Driver (Self Drive) or contact our
                  desk.
                </div>
              ) : (
                <>
                  <div className="space-y-2.5 rounded-xl border border-[#262932] bg-[#08090C] p-4">
                    <p className="text-xs font-bold uppercase tracking-[0.16em] text-white">
                      Step B · Per-KM Travel Estimate
                    </p>
                    <label className="block">
                      <span className="text-[11px] font-medium text-[#A6A8B0]">
                        Estimated Travel Distance (KM) *
                      </span>
                      <input
                        type="number"
                        name="estimatedKm"
                        min={1}
                        max={50000}
                        step="1"
                        required
                        value={estimatedKmInput}
                        onChange={(e) => setEstimatedKmInput(e.target.value)}
                        placeholder="e.g. 250"
                        className="mt-1 h-12 w-full rounded-lg border border-[#262932] bg-[#15171D] px-3.5 text-sm font-semibold text-white placeholder-[#A6A8B0]/50 outline-none focus:border-[#FF5A1F]"
                      />
                      {fieldError("estimatedKm") && (
                        <p className="mt-1 text-xs text-rose-400">
                          {fieldError("estimatedKm")}
                        </p>
                      )}
                    </label>
                    <div className="flex items-center justify-between text-xs text-[#A6A8B0]">
                      <span>
                        {estimatedKm > 0 ? `${estimatedKm} KM` : "0 KM"} ×{" "}
                        {formatINR(withDriverRate)} / KM
                      </span>
                      <span className="tabular-nums text-sm font-extrabold text-[#D4FF24]">
                        {formatINR(withDriverEstTotal)}
                      </span>
                    </div>
                  </div>

                  <WithDriverPaymentSection
                    config={withDriverConfig}
                    estimatedKm={estimatedKm}
                    estimatedTotal={withDriverEstTotal}
                    advanceRequired={advanceCalc.advanceRequired}
                    remainingBalance={advanceCalc.remainingBalance}
                    utrError={fieldError("advanceUtrNumber")}
                    proofError={fieldError("advanceProofFile")}
                  />
                </>
              )}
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
              {isWithDriver
                ? "No login required. Advance UPI payments are verified manually by our admin before marking as paid; full dates are re-validated on our server."
                : "No login required. Cash payment only. Full dates are re-validated on our server before saving."}
            </span>
          </div>

          <button
            type="submit"
            disabled={
              isSubmitting ||
              !rentalType ||
              (isWithDriver && (!withDriverConfigured || estimatedKm <= 0))
            }
            className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-[#FF5A1F] px-5 text-sm font-bold text-white transition-colors hover:bg-[#FF6E3A] disabled:cursor-not-allowed disabled:bg-[#262932] disabled:text-[#A6A8B0]"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Sending Request…
              </>
            ) : !rentalType ? (
              "Select Rental Type to Submit"
            ) : isWithDriver && !withDriverConfigured ? (
              "Per-KM Rate Not Configured"
            ) : isWithDriver && estimatedKm <= 0 ? (
              "Enter Estimated KM to Submit"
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
            : !(pickup && returnDate && days > 0)
              ? "Select available dates on the calendar above to continue"
              : "Choose WITH DRIVER or WITHOUT DRIVER above to continue"}
        </p>
      )}
    </div>
  );
}
