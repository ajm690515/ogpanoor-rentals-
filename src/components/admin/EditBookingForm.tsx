"use client";

import { useActionState, useState } from "react";
import { AlertCircle, CheckCircle2, Loader2, Save } from "lucide-react";
import {
  editBookingDetails,
  type BookingActionResult,
} from "@/lib/actions/admin-bookings";
import { addDays, calculateRentalDays, formatINR } from "@/lib/utils/format";

const initialState: BookingActionResult = {};

export function EditBookingForm({
  booking,
  cars,
}: {
  booking: {
    id: string;
    carId: string;
    pickupDate: string;
    returnDate: string;
    dailyRateSnapshot: number;
    discountAmount: number;
    pickupLocation: string | null;
    customerNotes: string | null;
    adminNotes: string | null;
  };
  cars: {
    id: string;
    name: string;
    model: string;
    plateNumber: string;
    dailyRate: number;
    status: string;
  }[];
}) {
  const action = editBookingDetails.bind(null, booking.id);
  const [state, formAction, isPending] = useActionState(action, initialState);

  const [carId, setCarId] = useState(booking.carId);
  const [pickupDate, setPickupDate] = useState(booking.pickupDate);
  const [returnDate, setReturnDate] = useState(booking.returnDate);
  const [discount, setDiscount] = useState(String(booking.discountAmount));

  const selectedCar = cars.find((c) => c.id === carId);
  const rate =
    carId === booking.carId
      ? booking.dailyRateSnapshot
      : (selectedCar?.dailyRate ?? booking.dailyRateSnapshot);
  const days = calculateRentalDays(pickupDate, returnDate);
  const basePreview = days > 0 ? days * rate : 0;
  const totalPreview = Math.max(0, basePreview - (Number(discount) || 0));

  return (
    <form action={formAction} className="space-y-4">
      {state.error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <p>{state.error}</p>
        </div>
      )}

      {state.success && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          <p>{state.success}</p>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block sm:col-span-2">
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">
            Assigned Vehicle *
          </span>
          <select
            name="carId"
            value={carId}
            onChange={(e) => setCarId(e.target.value)}
            className="mt-1.5 h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none focus:border-amber-500"
          >
            {cars.map((car) => (
              <option key={car.id} value={car.id}>
                {car.name} — {car.model} ({car.plateNumber}) ·{" "}
                {formatINR(car.dailyRate)}/day
                {car.status !== "available" ? ` [${car.status}]` : ""}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">
            Pickup Date *
          </span>
          <input
            type="date"
            name="pickupDate"
            value={pickupDate}
            required
            onChange={(e) => {
              const next = e.target.value;
              setPickupDate(next);
              if (returnDate <= next) {
                setReturnDate(addDays(next, 1));
              }
            }}
            className="mt-1.5 h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none focus:border-amber-500"
          />
        </label>

        <label className="block">
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">
            Return Date *
          </span>
          <input
            type="date"
            name="returnDate"
            min={addDays(pickupDate, 1)}
            value={returnDate}
            required
            onChange={(e) => setReturnDate(e.target.value)}
            className="mt-1.5 h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none focus:border-amber-500"
          />
        </label>

        <label className="block">
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">
            Pickup Location
          </span>
          <input
            type="text"
            name="pickupLocation"
            defaultValue={booking.pickupLocation ?? ""}
            placeholder="e.g. Panoor Town Office"
            className="mt-1.5 h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none focus:border-amber-500"
          />
        </label>

        <label className="block">
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">
            Discount Amount (₹ INR)
          </span>
          <input
            type="number"
            name="discountAmount"
            min={0}
            step="1"
            value={discount}
            onChange={(e) => setDiscount(e.target.value)}
            className="mt-1.5 h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none focus:border-amber-500"
          />
        </label>

        <label className="block sm:col-span-2">
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">
            Customer Notes
          </span>
          <textarea
            name="customerNotes"
            rows={2}
            maxLength={500}
            defaultValue={booking.customerNotes ?? ""}
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white p-3 text-sm text-slate-900 outline-none focus:border-amber-500"
          />
        </label>

        <label className="block sm:col-span-2">
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">
            Internal Admin Notes
          </span>
          <textarea
            name="adminNotes"
            rows={2}
            maxLength={1000}
            defaultValue={booking.adminNotes ?? ""}
            placeholder="Handover odometer, verification notes, etc."
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white p-3 text-sm text-slate-900 outline-none focus:border-amber-500"
          />
        </label>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 px-4 py-3 text-xs">
        <span className="text-slate-600">
          Recalculated preview:{" "}
          <strong className="tabular-nums text-slate-900">
            {days} {days === 1 ? "day" : "days"} × {formatINR(rate)}
          </strong>{" "}
          − {formatINR(Number(discount) || 0)} ={" "}
          <strong className="tabular-nums text-emerald-700">
            {formatINR(totalPreview)}
          </strong>
        </span>

        <button
          type="submit"
          disabled={isPending}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-slate-900 px-4 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
        >
          {isPending ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Save className="h-3.5 w-3.5" />
          )}
          Save &amp; Recheck Availability
        </button>
      </div>
    </form>
  );
}
