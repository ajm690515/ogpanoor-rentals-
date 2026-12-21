"use client";

import { useActionState, useState } from "react";
import {
  AlertCircle,
  Banknote,
  CalendarDays,
  CalendarX2,
  Loader2,
  Send,
  Upload,
} from "lucide-react";
import type { Car } from "@/types/domain";
import type { BookedDateRange } from "@/lib/queries/availability";
import {
  submitGuestBookingRequest,
  type GuestBookingActionState,
} from "@/lib/actions/bookings";
import {
  addDays,
  calculateRentalDays,
  formatDate,
  formatINR,
  getTodayIST,
} from "@/lib/utils/format";
import { computeWithDriverAdvance } from "@/lib/utils/advance";
import {
  WithDriverPaymentSection,
  type WithDriverPaymentConfig,
} from "@/components/storefront/WithDriverPaymentFields";
import { RentalTypeSelector } from "@/components/storefront/RentalTypeSelector";

const initialState: GuestBookingActionState = {};

function hasHalfOpenOverlap(
  pickup: string,
  returnDate: string,
  bookedRanges: BookedDateRange[]
): boolean {
  if (!pickup || !returnDate || returnDate <= pickup) return false;
  return bookedRanges.some(
    (range) => pickup < range.returnDate && range.pickupDate < returnDate
  );
}

export function RentalBookingCard({
  car,
  bookedRanges,
  isLive,
  withDriverConfig,
  initialPickup,
  initialReturn,
}: {
  car: Car;
  bookedRanges: BookedDateRange[];
  isLive: boolean;
  withDriverConfig: WithDriverPaymentConfig;
  initialPickup?: string;
  initialReturn?: string;
}) {
  const [state, formAction, isPending] = useActionState(
    submitGuestBookingRequest,
    initialState
  );

  const today = getTodayIST();
  const [pickup, setPickup] = useState(
    initialPickup && initialPickup >= today ? initialPickup : addDays(today, 1)
  );
  const [returnDate, setReturnDate] = useState(
    initialReturn && initialReturn > pickup
      ? initialReturn
      : addDays(initialPickup && initialPickup >= today ? initialPickup : addDays(today, 1), 2)
  );

  const [rentalType, setRentalType] = useState<
    "without_driver" | "with_driver" | null
  >(null);
  const [rentalTypeError, setRentalTypeError] = useState("");
  const [estimatedKmInput, setEstimatedKmInput] = useState("");
  const days = calculateRentalDays(pickup, returnDate);
  const isWithDriver = rentalType === "with_driver";
  const parsedKm = Number(estimatedKmInput);
  const estimatedKm =
    isWithDriver && Number.isFinite(parsedKm) && parsedKm > 0
      ? Number(parsedKm.toFixed(2))
      : 0;
  const withDriverRate = withDriverConfig.ratePerKm;
  const withDriverConfigured = withDriverRate !== null && withDriverRate > 0;
  const rentalSubtotal = isWithDriver
    ? withDriverConfigured && estimatedKm > 0
      ? Number((estimatedKm * withDriverRate).toFixed(2))
      : 0
    : days > 0
      ? days * car.dailyRate
      : 0;
  const advanceCalc = computeWithDriverAdvance({
    estimatedTotal: rentalSubtotal,
    advanceType: withDriverConfig.advanceType,
    advanceValue: withDriverConfig.advanceValue,
  });
  const conflicts = hasHalfOpenOverlap(pickup, returnDate, bookedRanges);
  const isAvailableForBooking = car.status === "available";
  const fieldError = (key: string) => state.fieldErrors?.[key];

  return (
    <div className="rounded-2xl border border-[#262932] bg-[#15171D] p-6">
      <div className="flex items-end justify-between border-b border-[#262932] pb-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#FF5A1F]">
            {isWithDriver ? "With Driver · Per KM" : "Daily Rate"}
          </p>
          <p className="tabular-nums text-3xl font-bold text-white">
            {isWithDriver ? (
              withDriverConfigured ? (
                <>
                  {formatINR(withDriverRate)}
                  <span className="text-sm font-medium text-neutral-400"> /KM</span>
                </>
              ) : (
                <span className="text-lg text-amber-300">Rate not set</span>
              )
            ) : (
              <>
                {formatINR(car.dailyRate)}
                <span className="text-sm font-medium text-neutral-400"> /day</span>
              </>
            )}
          </p>
        </div>
        <div className="text-right">
          <p className="text-[11px] font-medium text-neutral-400">
            {isWithDriver ? "Pricing Model" : "Refundable Deposit"}
          </p>
          <p className="tabular-nums text-sm font-semibold text-neutral-200">
            {isWithDriver ? "Per Kilometre" : formatINR(car.securityDeposit)}
          </p>
        </div>
      </div>

      {/* Upcoming confirmed booked ranges (zero PII) */}
      {bookedRanges.length > 0 && (
        <div className="mt-4 rounded-lg border border-[#262932] bg-[#08090C] p-3">
          <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-neutral-300">
            <CalendarX2 className="h-3.5 w-3.5 text-rose-400" />
            Already Booked Dates
          </p>
          <ul className="mt-2 space-y-1 text-xs text-neutral-300">
            {bookedRanges.slice(0, 5).map((r) => (
              <li
                key={`${r.pickupDate}-${r.returnDate}`}
                className="flex items-center justify-between font-mono text-[11px]"
              >
                <span>{formatDate(r.pickupDate)}</span>
                <span className="text-neutral-500">→</span>
                <span>{formatDate(r.returnDate)}</span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-[10px] text-neutral-500">
            Same-day turnover allowed (pickup on a return date is free).
          </p>
        </div>
      )}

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
        className="mt-5 space-y-4"
      >
        <input type="hidden" name="carId" value={car.id} />
        <input type="hidden" name="rentalType" value={rentalType ?? ""} />

        {/* Honeypot anti-spam field */}
        <input
          type="text"
          name="website"
          tabIndex={-1}
          autoComplete="off"
          className="hidden"
          aria-hidden="true"
        />

        {state.error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
            <p>{state.error}</p>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <label className="flex flex-col gap-1.5">
            <span className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-widest text-[#A6A8B0]">
              <CalendarDays className="h-3.5 w-3.5 text-[#FF5A1F]" />
              Pickup *
            </span>
            <input
              type="date"
              name="pickupDate"
              min={today}
              value={pickup}
              required
              onChange={(e) => {
                const next = e.target.value;
                setPickup(next);
                if (returnDate <= next) {
                  setReturnDate(addDays(next, 1));
                }
              }}
              className="h-11 rounded-lg border border-[#262932] bg-[#08090C] px-2.5 text-sm text-white outline-none focus:border-[#FF5A1F]"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-widest text-[#A6A8B0]">
              <CalendarDays className="h-3.5 w-3.5 text-[#FF5A1F]" />
              Return *
            </span>
            <input
              type="date"
              name="returnDate"
              min={addDays(pickup, 1)}
              value={returnDate}
              required
              onChange={(e) => setReturnDate(e.target.value)}
              className="h-11 rounded-lg border border-[#262932] bg-[#08090C] px-2.5 text-sm text-white outline-none focus:border-[#FF5A1F]"
            />
          </label>
        </div>

        {(conflicts || fieldError("pickupDate") || fieldError("returnDate")) && (
          <p className="text-xs font-medium text-rose-400">
            {conflicts
              ? "These dates overlap a confirmed booking. Please choose other dates."
              : fieldError("pickupDate") ?? fieldError("returnDate")}
          </p>
        )}

        {/* Prominent "CHOOSE YOUR RENTAL TYPE" Section — directly BELOW Pickup & Return Dates */}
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

        {rentalType && (
          <div className="space-y-2 rounded-lg border border-[#262932] bg-[#08090C] p-3.5 text-sm">
            <div className="flex items-center justify-between text-[#A6A8B0]">
              <span>
                {isWithDriver
                  ? `${estimatedKm} KM × ${withDriverConfigured ? formatINR(withDriverRate) : "—"} / KM`
                  : `${formatINR(car.dailyRate)} × ${days} ${days === 1 ? "day" : "days"}`}
              </span>
              <span className="tabular-nums font-medium text-white">
                {formatINR(rentalSubtotal)}
              </span>
            </div>
            <div className="flex items-center justify-between border-t border-[#262932] pt-2 font-extrabold text-white">
              <span>{isWithDriver ? "Estimated Total" : "Est. Rental Total"}</span>
              <span className="tabular-nums text-[#D4FF24]">
                {formatINR(rentalSubtotal)}
              </span>
            </div>
            {isWithDriver && estimatedKm > 0 && withDriverConfigured && (
              <>
                <div className="flex items-center justify-between text-xs text-[#A6A8B0]">
                  <span>Advance Required</span>
                  <span className="tabular-nums font-semibold text-white">
                    {formatINR(advanceCalc.advanceRequired)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs text-[#A6A8B0]">
                  <span>Est. Remaining Balance</span>
                  <span className="tabular-nums font-semibold text-white">
                    {formatINR(advanceCalc.remainingBalance)}
                  </span>
                </div>
              </>
            )}
          </div>
        )}

        {isWithDriver && (
          <div className="space-y-3.5">
            {!withDriverConfigured ? (
              <div className="rounded-lg border border-amber-500/30 bg-amber-950/35 p-3 text-xs text-amber-200">
                With Driver per-KM rate has not been configured for this car yet.
                Please contact our desk or choose Without Driver (Self Drive).
              </div>
            ) : (
              <>
                <label className="block rounded-lg border border-[#262932] bg-[#08090C] p-3.5">
                  <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#A6A8B0]">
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
                    className="mt-1.5 h-11 w-full rounded-lg border border-[#262932] bg-[#15171D] px-3 text-sm font-semibold text-white outline-none focus:border-[#FF5A1F]"
                  />
                  {fieldError("estimatedKm") && (
                    <p className="mt-1 text-xs text-rose-400">
                      {fieldError("estimatedKm")}
                    </p>
                  )}
                </label>

                <WithDriverPaymentSection
                  config={withDriverConfig}
                  estimatedKm={estimatedKm}
                  estimatedTotal={rentalSubtotal}
                  advanceRequired={advanceCalc.advanceRequired}
                  remainingBalance={advanceCalc.remainingBalance}
                  utrError={fieldError("advanceUtrNumber")}
                  proofError={fieldError("advanceProofFile")}
                />
              </>
            )}
          </div>
        )}

        {isAvailableForBooking && (
          <div className="space-y-3 border-t border-[#262932] pt-4">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#FF5A1F]">
              Guest Details (No Login Needed)
            </p>

            <label className="block">
              <span className="text-[11px] font-medium text-[#A6A8B0]">
                Full Name *
              </span>
              <input
                type="text"
                name="fullName"
                required
                placeholder="Your full name"
                className="mt-1 h-11 w-full rounded-lg border border-[#262932] bg-[#08090C] px-3 text-sm text-white placeholder-[#A6A8B0]/50 outline-none focus:border-[#FF5A1F]"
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
                required
                placeholder="+91 98XXXXXXXX"
                className="mt-1 h-11 w-full rounded-lg border border-[#262932] bg-[#08090C] px-3 text-sm text-white placeholder-[#A6A8B0]/50 outline-none focus:border-[#FF5A1F]"
              />
              {fieldError("phone") && (
                <p className="mt-1 text-xs text-rose-400">
                  {fieldError("phone")}
                </p>
              )}
            </label>

            <label className="block">
              <span className="text-[11px] font-medium text-neutral-300">
                Email (optional)
              </span>
              <input
                type="email"
                name="email"
                placeholder="you@example.com"
                className="mt-1 h-10 w-full rounded-lg border border-[#262932] bg-[#08090C] px-3 text-sm text-white placeholder-[#A6A8B0]/50 outline-none focus:border-[#FF5A1F]"
              />
              {fieldError("email") && (
                <p className="mt-1 text-xs text-rose-400">
                  {fieldError("email")}
                </p>
              )}
            </label>

            <label className="block">
              <span className="text-[11px] font-medium text-neutral-300">
                Driving License Number (optional)
              </span>
              <input
                type="text"
                name="licenseNumber"
                placeholder="KL58 20200012345"
                className="mt-1 h-10 w-full rounded-lg border border-[#262932] bg-[#08090C] px-3 font-mono text-xs uppercase text-white placeholder-[#A6A8B0]/50 outline-none focus:border-[#FF5A1F]"
              />
            </label>

            <label className="block rounded-lg border border-dashed border-[#262932] bg-[#08090C] p-3">
              <span className="flex items-center gap-1.5 text-[11px] font-semibold text-white">
                <Upload className="h-3.5 w-3.5 text-[#FF5A1F]" />
                Upload Driving License (Optional)
              </span>
              <span className="mt-0.5 block text-[10px] text-[#A6A8B0]">
                JPG, PNG, WebP, or PDF (max 5 MB). Stored privately for admin
                review only.
              </span>
              <input
                type="file"
                name="licenseFile"
                accept="image/jpeg,image/png,image/webp,application/pdf"
                className="mt-2 block w-full text-[11px] text-[#A6A8B0] file:mr-2.5 file:rounded-md file:border-0 file:bg-[#FF5A1F] file:px-2.5 file:py-1 file:text-[11px] file:font-semibold file:text-white"
              />
              {fieldError("licenseFile") && (
                <p className="mt-1 text-xs text-rose-400">
                  {fieldError("licenseFile")}
                </p>
              )}
            </label>

            <label className="block">
              <span className="text-[11px] font-medium text-neutral-300">
                Pickup Location (optional)
              </span>
              <input
                type="text"
                name="pickupLocation"
                placeholder="e.g. Panoor Town Office"
                className="mt-1 h-10 w-full rounded-lg border border-[#262932] bg-[#08090C] px-3 text-sm text-white placeholder-[#A6A8B0]/50 outline-none focus:border-[#FF5A1F]"
              />
            </label>

            <label className="block">
              <textarea
                name="customerNotes"
                rows={2}
                maxLength={500}
                placeholder="Preferred pickup time or trip notes (optional)"
                className="w-full rounded-lg border border-[#262932] bg-[#08090C] p-2.5 text-sm text-white placeholder-[#A6A8B0]/50 outline-none focus:border-[#FF5A1F]"
              />
            </label>
          </div>
        )}

        <div className="flex items-start gap-2.5 rounded-lg border border-[#262932] bg-[#08090C] p-3 text-xs text-[#A6A8B0]">
          <Banknote className="mt-0.5 h-4 w-4 shrink-0 text-[#D4FF24]" />
          <p>
            {isWithDriver ? (
              <>
                <strong className="text-white">Manual verification required.</strong>{" "}
                Submitting a UTR or screenshot does not mark payment as paid. Our
                admin verifies the advance transfer before confirming.
              </>
            ) : (
              <>
                <strong className="text-white">Cash payment only.</strong> No
                online charge is taken. Our team verifies availability and
                confirms your booking manually.
              </>
            )}
          </p>
        </div>

        <button
          type="submit"
          disabled={
            !isLive ||
            !isAvailableForBooking ||
            conflicts ||
            isPending ||
            !rentalType ||
            (isWithDriver && (!withDriverConfigured || estimatedKm <= 0))
          }
          className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-[#FF5A1F] px-5 text-sm font-bold text-white transition-colors hover:bg-[#FF6E3A] disabled:cursor-not-allowed disabled:bg-[#262932] disabled:text-[#A6A8B0]"
        >
          {isPending ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Submitting Request…
            </>
          ) : !isAvailableForBooking ? (
            "Currently Under Maintenance"
          ) : !isLive ? (
            "Connect Supabase to Book"
          ) : conflicts ? (
            "Selected Dates Unavailable"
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
    </div>
  );
}
