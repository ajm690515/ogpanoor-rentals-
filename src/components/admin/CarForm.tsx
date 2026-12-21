"use client";

import { useActionState, useState } from "react";
import { AlertCircle, CheckCircle2, Loader2, Save } from "lucide-react";
import type { Car } from "@/types/domain";
import { createCar, updateCar, type CarActionState } from "@/lib/actions/cars";
import {
  CAR_CATEGORIES,
  FUEL_TYPES,
  TRANSMISSIONS,
  slugifyCarName,
} from "@/lib/validation/car";

const initialState: CarActionState = {};

export function CarForm({ car }: { car?: Car }) {
  const isEdit = Boolean(car);
  const action = isEdit && car ? updateCar.bind(null, car.id) : createCar;
  const [state, formAction, isPending] = useActionState(action, initialState);

  const [name, setName] = useState(car?.name ?? "");
  const [slug, setSlug] = useState(car?.slug ?? "");
  const [slugEdited, setSlugEdited] = useState(Boolean(car?.slug));

  const fieldError = (key: string) => state.fieldErrors?.[key];

  return (
    <form action={formAction} className="space-y-6">
      {state.error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <p>{state.error}</p>
        </div>
      )}

      {state.success && (
        <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-800">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          <p>{state.success}</p>
        </div>
      )}

      <div className="grid gap-5 sm:grid-cols-2">
        <label className="block sm:col-span-2">
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">
            Display Name *
          </span>
          <input
            type="text"
            name="name"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (!slugEdited) {
                setSlug(slugifyCarName(e.target.value));
              }
            }}
            placeholder="e.g. Toyota Innova Crysta"
            required
            className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
          />
          {fieldError("name") && (
            <p className="mt-1 text-xs text-rose-600">{fieldError("name")}</p>
          )}
        </label>

        <label className="block sm:col-span-2">
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">
            URL Slug *
          </span>
          <input
            type="text"
            name="slug"
            value={slug}
            onChange={(e) => {
              setSlugEdited(true);
              setSlug(e.target.value.toLowerCase());
            }}
            placeholder="toyota-innova-crysta-2023"
            required
            className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 font-mono text-xs text-slate-900 outline-none focus:border-amber-500 focus:bg-white focus:ring-2 focus:ring-amber-500/20"
          />
          {fieldError("slug") && (
            <p className="mt-1 text-xs text-rose-600">{fieldError("slug")}</p>
          )}
        </label>

        <label className="block">
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">
            Brand *
          </span>
          <input
            type="text"
            name="brand"
            defaultValue={car?.brand ?? ""}
            placeholder="e.g. Toyota"
            required
            className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
          />
          {fieldError("brand") && (
            <p className="mt-1 text-xs text-rose-600">{fieldError("brand")}</p>
          )}
        </label>

        <label className="block">
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">
            Model / Variant *
          </span>
          <input
            type="text"
            name="model"
            defaultValue={car?.model ?? ""}
            placeholder="e.g. Innova Crysta GX"
            required
            className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
          />
          {fieldError("model") && (
            <p className="mt-1 text-xs text-rose-600">{fieldError("model")}</p>
          )}
        </label>

        <label className="block">
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">
            Registration Plate *
          </span>
          <input
            type="text"
            name="plateNumber"
            defaultValue={car?.plateNumber ?? ""}
            placeholder="KL-58-AA-1001"
            required
            className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 font-mono text-sm uppercase text-slate-900 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
          />
          {fieldError("plateNumber") && (
            <p className="mt-1 text-xs text-rose-600">
              {fieldError("plateNumber")}
            </p>
          )}
        </label>

        <label className="block">
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">
            Model Year *
          </span>
          <input
            type="number"
            name="year"
            min={2000}
            max={2035}
            defaultValue={car?.year ?? new Date().getFullYear()}
            required
            className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
          />
          {fieldError("year") && (
            <p className="mt-1 text-xs text-rose-600">{fieldError("year")}</p>
          )}
        </label>

        <label className="block">
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">
            Category *
          </span>
          <select
            name="category"
            defaultValue={car?.category ?? "Hatchback"}
            className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
          >
            {CAR_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">
            Transmission *
          </span>
          <select
            name="transmission"
            defaultValue={car?.transmission ?? "Manual"}
            className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
          >
            {TRANSMISSIONS.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">
            Fuel Type *
          </span>
          <select
            name="fuelType"
            defaultValue={car?.fuelType ?? "Petrol"}
            className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
          >
            {FUEL_TYPES.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">
            Seating Capacity *
          </span>
          <select
            name="seats"
            defaultValue={car?.seats ?? 5}
            className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
          >
            <option value={5}>5 Seater</option>
            <option value={7}>7 Seater</option>
            <option value={4}>4 Seater</option>
            <option value={6}>6 Seater</option>
            <option value={8}>8 Seater</option>
          </select>
          {fieldError("seats") && (
            <p className="mt-1 text-xs text-rose-600">{fieldError("seats")}</p>
          )}
        </label>

        <label className="block">
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">
            Daily Rate (₹ INR) *
          </span>
          <input
            type="number"
            name="dailyRate"
            min={1}
            step="1"
            defaultValue={car?.dailyRate ?? 2000}
            required
            className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
          />
          {fieldError("dailyRate") && (
            <p className="mt-1 text-xs text-rose-600">
              {fieldError("dailyRate")}
            </p>
          )}
        </label>

        <label className="block">
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">
            Security Deposit (₹ INR)
          </span>
          <input
            type="number"
            name="securityDeposit"
            min={0}
            step="1"
            defaultValue={car?.securityDeposit ?? 3000}
            className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
          />
          {fieldError("securityDeposit") && (
            <p className="mt-1 text-xs text-rose-600">
              {fieldError("securityDeposit")}
            </p>
          )}
        </label>

        <label className="block">
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">
            Included KM / Day (Optional)
          </span>
          <input
            type="number"
            name="includedKmPerDay"
            min={0}
            step="1"
            placeholder="Uses default setting if blank"
            defaultValue={car?.includedKmPerDay ?? ""}
            className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
          />
          {fieldError("includedKmPerDay") && (
            <p className="mt-1 text-xs text-rose-600">
              {fieldError("includedKmPerDay")}
            </p>
          )}
        </label>

        <label className="block">
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">
            Extra KM Charge ₹ / KM (Optional)
          </span>
          <input
            type="number"
            name="extraKmCharge"
            min={0}
            step="0.5"
            placeholder="Uses default setting if blank"
            defaultValue={car?.extraKmCharge ?? ""}
            className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
          />
          {fieldError("extraKmCharge") && (
            <p className="mt-1 text-xs text-rose-600">
              {fieldError("extraKmCharge")}
            </p>
          )}
        </label>

        <label className="block sm:col-span-2">
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">
            With Driver Rate ₹ / KM (Separate Per-KM Flow)
          </span>
          <input
            type="number"
            name="withDriverRatePerKm"
            min={0.5}
            step="0.5"
            placeholder="Leave blank to disable online With Driver booking for this car"
            defaultValue={car?.withDriverRatePerKm ?? ""}
            className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
          />
          <p className="mt-1 text-[11px] text-slate-500">
            Used strictly when customers select <strong>With Driver</strong>{" "}
            (Estimated Total = Estimated KM × this rate). Does not affect
            Without Driver daily pricing.
          </p>
          {fieldError("withDriverRatePerKm") && (
            <p className="mt-1 text-xs text-rose-600">
              {fieldError("withDriverRatePerKm")}
            </p>
          )}
        </label>

        <label className="block">
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">
            Fleet Status *
          </span>
          <select
            name="status"
            defaultValue={car?.status ?? "available"}
            className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
          >
            <option value="available">Available</option>
            <option value="maintenance">Maintenance</option>
            <option value="retired">Retired</option>
          </select>
        </label>

        <div className="flex flex-col justify-end gap-2.5">
          <label className="flex h-11 w-full cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm font-medium text-slate-800">
            <input
              type="checkbox"
              name="isPublished"
              defaultChecked={car?.isPublished ?? true}
              className="h-4 w-4 rounded border-slate-300 text-amber-600 focus:ring-amber-500"
            />
            Show on public website
          </label>
          <label className="flex h-11 w-full cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm font-medium text-slate-800">
            <input
              type="checkbox"
              name="showOnHomepage"
              defaultChecked={car?.showOnHomepage ?? true}
              className="h-4 w-4 rounded border-slate-300 text-amber-600 focus:ring-amber-500"
            />
            Show in homepage showcase
          </label>
        </div>

        <label className="block sm:col-span-2">
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">
            Description
          </span>
          <textarea
            name="description"
            rows={4}
            defaultValue={car?.description ?? ""}
            placeholder="Describe comfort, highway performance, boot space, etc."
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white p-3.5 text-sm text-slate-900 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
          />
        </label>

        <label className="block sm:col-span-2">
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">
            Features (comma or newline separated)
          </span>
          <textarea
            name="featuresText"
            rows={3}
            defaultValue={car?.features.join(", ") ?? ""}
            placeholder="Dual-Zone AC, Rear Camera, Apple CarPlay, Cruise Control"
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white p-3.5 text-sm text-slate-900 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
          />
        </label>
      </div>

      <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-5">
        <button
          type="submit"
          disabled={isPending}
          className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-slate-900 px-6 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60"
        >
          {isPending ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Saving…
            </>
          ) : (
            <>
              <Save className="h-4 w-4" />
              {isEdit ? "Save Changes" : "Create Vehicle"}
            </>
          )}
        </button>
      </div>
    </form>
  );
}
