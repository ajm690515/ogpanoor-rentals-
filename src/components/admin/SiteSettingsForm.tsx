"use client";

import { useActionState } from "react";
import { AlertCircle, CheckCircle2, Loader2, Save } from "lucide-react";
import {
  updateSiteSettings,
  type SettingsActionState,
} from "@/lib/actions/settings";
import type { SiteSettings } from "@/lib/queries/settings";

const initialState: SettingsActionState = {};

export function SiteSettingsForm({ settings }: { settings: SiteSettings }) {
  const [state, formAction, isPending] = useActionState(
    updateSiteSettings,
    initialState
  );

  return (
    <form action={formAction} className="space-y-6">
      {state.error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <p>{state.error}</p>
        </div>
      )}

      {state.success && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          <p>{state.success}</p>
        </div>
      )}

      {/* Reservation Policy */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-base font-semibold text-slate-900">
          Availability &amp; Reservation Policy
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          Controls how unconfirmed pending booking requests appear on the
          customer availability calendar.
        </p>

        <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
          <input
            type="checkbox"
            name="pendingBlocksDates"
            defaultChecked={settings.pendingBlocksDates}
            className="mt-0.5 h-4 w-4 rounded border-slate-300 text-amber-600 focus:ring-amber-500"
          />
          <span className="text-sm">
            <strong className="block text-slate-900">
              Block pending booking dates on customer calendar
            </strong>
            <span className="text-xs text-slate-600">
              When enabled, dates with a pending request are shaded and disabled
              for other customers until you confirm or reject it. Confirmed
              bookings are always blocked.
            </span>
          </span>
        </label>
      </section>

      {/* Default Kilometre Pricing */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-base font-semibold text-slate-900">
          Default Kilometre Pricing (Optional Fallback)
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          Used on car detail pages only when a specific car leaves its own KM
          fields blank. Leave blank if you set pricing strictly per car.
        </p>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">
              Default Included KM / Day
            </span>
            <input
              type="number"
              name="defaultIncludedKmPerDay"
              min={0}
              step="1"
              placeholder="Not set"
              defaultValue={settings.defaultIncludedKmPerDay ?? ""}
              className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 outline-none focus:border-amber-500"
            />
          </label>

          <label className="block">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">
              Default Extra KM Charge (₹ / KM)
            </span>
            <input
              type="number"
              name="defaultExtraKmCharge"
              min={0}
              step="0.5"
              placeholder="Not set"
              defaultValue={settings.defaultExtraKmCharge ?? ""}
              className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 outline-none focus:border-amber-500"
            />
          </label>
        </div>
      </section>

      {/* Rental Conditions & Contact Info */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Rental Conditions &amp; Desk Contact Info
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Displayed on every car details page and the customer contact page.
          </p>
        </div>

        <label className="block">
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">
            Rental Conditions (one per line)
          </span>
          <textarea
            name="rentalConditions"
            rows={5}
            required
            defaultValue={settings.rentalConditions}
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white p-3.5 text-sm text-slate-900 outline-none focus:border-amber-500"
          />
        </label>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">
              Business Phone / WhatsApp
            </span>
            <input
              type="text"
              name="businessPhone"
              required
              defaultValue={settings.businessPhone}
              className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 outline-none focus:border-amber-500"
            />
          </label>

          <label className="block">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">
              Operating Hours
            </span>
            <input
              type="text"
              name="businessHours"
              required
              defaultValue={settings.businessHours}
              className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 outline-none focus:border-amber-500"
            />
          </label>

          <label className="block sm:col-span-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">
              Pickup Location Address
            </span>
            <input
              type="text"
              name="businessLocation"
              required
              defaultValue={settings.businessLocation}
              className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 outline-none focus:border-amber-500"
            />
          </label>
        </div>
      </section>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={isPending}
          className="inline-flex h-11 items-center gap-2 rounded-xl bg-slate-900 px-6 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
        >
          {isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          Save Settings
        </button>
      </div>
    </form>
  );
}
