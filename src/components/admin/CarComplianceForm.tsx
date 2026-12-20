"use client";

import { useActionState } from "react";
import { AlertCircle, CheckCircle2, Loader2, Save } from "lucide-react";
import {
  updateCarComplianceDates,
  type MaintenanceActionState,
} from "@/lib/actions/maintenance";
import type { CarComplianceRow } from "@/lib/queries/maintenance";

const initialState: MaintenanceActionState = {};

export function CarComplianceForm({ car }: { car: CarComplianceRow }) {
  const [state, formAction, isPending] = useActionState(
    updateCarComplianceDates,
    initialState
  );

  return (
    <form
      action={formAction}
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
    >
      <input type="hidden" name="carId" value={car.id} />

      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div>
          <h3 className="text-sm font-bold text-slate-900">{car.name}</h3>
          <p className="font-mono text-[11px] text-slate-500">
            {car.plateNumber} · {car.model}
          </p>
        </div>
        <span
          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
            car.status === "available"
              ? "bg-emerald-50 text-emerald-700"
              : car.status === "maintenance"
                ? "bg-amber-50 text-amber-800"
                : "bg-slate-100 text-slate-600"
          }`}
        >
          {car.status}
        </span>
      </div>

      {state.error && (
        <div className="mb-3 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-2.5 text-xs text-rose-800">
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          {state.error}
        </div>
      )}
      {state.success && (
        <div className="mb-3 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-2.5 text-xs text-emerald-800">
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
          {state.success}
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <label className="block">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            Current Odometer (km)
          </span>
          <input
            type="number"
            name="currentOdometer"
            min={0}
            step={1}
            defaultValue={car.currentOdometer ?? ""}
            placeholder="e.g. 42500"
            className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs text-slate-900 outline-none focus:border-amber-500"
          />
        </label>

        <label className="block">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            Next Service Odo (km)
          </span>
          <input
            type="number"
            name="nextServiceOdometer"
            min={0}
            step={1}
            defaultValue={car.nextServiceOdometer ?? ""}
            placeholder="e.g. 50000"
            className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs text-slate-900 outline-none focus:border-amber-500"
          />
        </label>

        <label className="block">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            Next Service Date
          </span>
          <input
            type="date"
            name="nextServiceDate"
            defaultValue={car.nextServiceDate ?? ""}
            className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs text-slate-900 outline-none focus:border-amber-500"
          />
        </label>

        <label className="block">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            Insurance Expiry
          </span>
          <input
            type="date"
            name="insuranceExpiry"
            defaultValue={car.insuranceExpiry ?? ""}
            className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs text-slate-900 outline-none focus:border-amber-500"
          />
        </label>

        <label className="block">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            Road Tax Expiry
          </span>
          <input
            type="date"
            name="roadTaxExpiry"
            defaultValue={car.roadTaxExpiry ?? ""}
            className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs text-slate-900 outline-none focus:border-amber-500"
          />
        </label>

        <label className="block">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            Fitness Expiry
          </span>
          <input
            type="date"
            name="fitnessExpiry"
            defaultValue={car.fitnessExpiry ?? ""}
            className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs text-slate-900 outline-none focus:border-amber-500"
          />
        </label>

        <label className="block">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            Pollution (PUC) Expiry
          </span>
          <input
            type="date"
            name="pollutionExpiry"
            defaultValue={car.pollutionExpiry ?? ""}
            className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs text-slate-900 outline-none focus:border-amber-500"
          />
        </label>

        <div className="flex items-end">
          <button
            type="submit"
            disabled={isPending}
            className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-3 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
          >
            {isPending ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Save className="h-3.5 w-3.5" />
            )}
            Save Dates
          </button>
        </div>
      </div>
    </form>
  );
}
