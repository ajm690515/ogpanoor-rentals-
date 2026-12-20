"use client";

import { useActionState } from "react";
import { AlertCircle, CheckCircle2, Loader2, Plus } from "lucide-react";
import {
  createMaintenanceRecord,
  type MaintenanceActionState,
} from "@/lib/actions/maintenance";
import { getTodayIST } from "@/lib/utils/format";

const initialState: MaintenanceActionState = {};

export function MaintenanceRecordForm({
  cars,
}: {
  cars: { id: string; name: string; plateNumber: string }[];
}) {
  const [state, formAction, isPending] = useActionState(
    createMaintenanceRecord,
    initialState
  );
  const today = getTodayIST();

  return (
    <form action={formAction} className="space-y-3.5">
      {state.error && (
        <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          {state.error}
        </div>
      )}
      {state.success && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {state.success}
        </div>
      )}

      <label className="block">
        <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-600">
          Vehicle *
        </span>
        <select
          name="carId"
          required
          className="mt-1 h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-xs text-slate-900 outline-none focus:border-amber-500"
        >
          {cars.map((car) => (
            <option key={car.id} value={car.id}>
              {car.name} ({car.plateNumber})
            </option>
          ))}
        </select>
      </label>

      <div className="grid grid-cols-2 gap-3">
        <label className="block">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-600">
            Service Date *
          </span>
          <input
            type="date"
            name="serviceDate"
            defaultValue={today}
            required
            className="mt-1 h-10 w-full rounded-xl border border-slate-300 bg-white px-2.5 text-xs text-slate-900 outline-none focus:border-amber-500"
          />
        </label>

        <label className="block">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-600">
            Odometer (km)
          </span>
          <input
            type="number"
            name="odometer"
            min={0}
            step={1}
            placeholder="42500"
            className="mt-1 h-10 w-full rounded-xl border border-slate-300 bg-white px-2.5 text-xs text-slate-900 outline-none focus:border-amber-500"
          />
        </label>
      </div>

      <label className="block">
        <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-600">
          Service Type *
        </span>
        <input
          type="text"
          name="serviceType"
          required
          maxLength={120}
          placeholder="e.g. Periodic Service, Oil Change, Brake Pads"
          className="mt-1 h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-xs text-slate-900 outline-none focus:border-amber-500"
        />
      </label>

      <div className="grid grid-cols-2 gap-3">
        <label className="block">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-600">
            Cost (₹) *
          </span>
          <input
            type="number"
            name="cost"
            min={0}
            step="1"
            defaultValue={0}
            required
            className="mt-1 h-10 w-full rounded-xl border border-slate-300 bg-white px-2.5 text-xs text-slate-900 outline-none focus:border-amber-500"
          />
        </label>

        <label className="block">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-600">
            Workshop
          </span>
          <input
            type="text"
            name="workshop"
            maxLength={120}
            placeholder="Service center"
            className="mt-1 h-10 w-full rounded-xl border border-slate-300 bg-white px-2.5 text-xs text-slate-900 outline-none focus:border-amber-500"
          />
        </label>
      </div>

      <textarea
        name="notes"
        rows={2}
        maxLength={500}
        placeholder="Parts replaced or notes (optional)"
        className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-900 outline-none focus:border-amber-500 focus:bg-white"
      />

      <button
        type="submit"
        disabled={isPending || cars.length === 0}
        className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
      >
        {isPending ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Plus className="h-4 w-4" />
        )}
        Log Service Entry
      </button>
    </form>
  );
}
