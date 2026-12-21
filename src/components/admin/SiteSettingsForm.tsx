"use client";

import { useActionState } from "react";
import { AlertCircle, CheckCircle2, Loader2, QrCode, Save } from "lucide-react";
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

      {/* Default Kilometre Pricing (Without Driver Self Drive) */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-base font-semibold text-slate-900">
          Without Driver — Default Kilometre Pricing (Optional Fallback)
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          Used on car detail pages only when a specific car leaves its own
          self-drive KM fields blank.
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

      {/* PAYMENT SETTINGS — Unified 10% Advance, Hold Expiry & Dynamic UPI QR */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-5">
        <div>
          <h2 className="flex items-center gap-2 text-base font-bold uppercase tracking-wide text-slate-900">
            <QrCode className="h-4 w-4 text-orange-600" />
            Payment Settings
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Configure the automatic advance percentage (default 10%), temporary
            reservation hold timer, and payment gateway mode. Secret API keys
            are stored strictly in server environment variables — never here.
          </p>
        </div>

        <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
          <input
            type="checkbox"
            name="advanceEnabled"
            defaultChecked={settings.advanceEnabled}
            className="mt-0.5 h-4 w-4 rounded border-slate-300 text-orange-600 focus:ring-orange-500"
          />
          <span className="text-sm">
            <strong className="block text-slate-900">
              Enable automatic advance payment calculation
            </strong>
            <span className="text-xs text-slate-600">
              Automatically calculates Total, Advance Due, and Remaining Balance
              using each rental type&apos;s existing pricing rules.
            </span>
          </span>
        </label>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">
              Advance Percentage (%)
            </span>
            <input
              type="number"
              name="advancePercentage"
              min={0}
              max={100}
              step="0.5"
              defaultValue={settings.advancePercentage}
              className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm font-semibold text-slate-900 outline-none focus:border-orange-500"
            />
          </label>

          <label className="block">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">
              Apply Advance To
            </span>
            <select
              name="advanceAppliesTo"
              defaultValue={settings.advanceAppliesTo}
              className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none focus:border-orange-500"
            >
              <option value="both">Both Self Drive &amp; With Driver</option>
              <option value="with_driver_only">With Driver Only</option>
              <option value="self_drive_only">Self Drive Only</option>
            </select>
          </label>

          <label className="block">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">
              Reservation Hold Timeout (Minutes)
            </span>
            <input
              type="number"
              name="bookingHoldMinutes"
              min={5}
              max={120}
              step="1"
              defaultValue={settings.bookingHoldMinutes}
              className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 outline-none focus:border-orange-500"
            />
            <span className="mt-1 block text-[11px] text-slate-500">
              Unpaid holds expire automatically and release dates after this time.
            </span>
          </label>

          <label className="block">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">
              Payment Gateway Mode
            </span>
            <select
              name="paymentGatewayMode"
              defaultValue={settings.paymentGatewayMode}
              className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none focus:border-orange-500"
            >
              <option value="razorpay_dynamic_qr">
                Razorpay Dynamic Single-Use UPI QR (Webhook Verified)
              </option>
              <option value="manual_qr">
                Manual Official UPI QR (Manual Admin Verification)
              </option>
              <option value="disabled">
                Disabled (Direct Pending Request — Cash Only)
              </option>
            </select>
          </label>
        </div>

        {/* Keep legacy advance fields hidden/synced so existing DB columns remain consistent */}
        <input
          type="hidden"
          name="withDriverAdvanceType"
          value={settings.withDriverAdvanceType}
        />
        <input
          type="hidden"
          name="withDriverAdvanceValue"
          value={settings.withDriverAdvanceValue ?? ""}
        />

        <div className="grid gap-4 sm:grid-cols-12 sm:items-start">
          <div className="sm:col-span-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
              Current Official QR
            </p>
            {settings.withDriverUpiQrUrl ? (
              <div className="mt-2 space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={settings.withDriverUpiQrUrl}
                  alt="Official UPI QR code"
                  className="mx-auto max-h-44 w-auto rounded-lg bg-white p-1"
                />
                <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-rose-700">
                  <input
                    type="checkbox"
                    name="removeUpiQr"
                    className="h-3.5 w-3.5 rounded border-slate-300 text-rose-600"
                  />
                  Remove QR image
                </label>
              </div>
            ) : (
              <div className="mt-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-xs text-slate-500">
                No official UPI QR uploaded yet.
              </div>
            )}
          </div>

          <div className="space-y-4 sm:col-span-8">
            <label className="block">
              <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                Upload / Replace Official UPI QR (JPG, PNG, WebP · max 2 MB)
              </span>
              <input
                type="file"
                name="upiQrFile"
                accept="image/jpeg,image/png,image/webp"
                className="mt-1.5 block w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-900 file:px-3.5 file:py-2 file:text-xs file:font-semibold file:text-white hover:file:bg-slate-800"
              />
            </label>

            <label className="block">
              <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                UPI Payment Instructions
              </span>
              <textarea
                name="withDriverUpiInstructions"
                rows={3}
                maxLength={1000}
                placeholder="e.g. Scan with GPay / PhonePe / Paytm, pay the advance amount shown, and enter the 12-digit UTR number below."
                defaultValue={settings.withDriverUpiInstructions}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white p-3 text-sm text-slate-900 outline-none focus:border-amber-500"
              />
            </label>

            <label className="flex cursor-pointer items-center gap-2.5 text-xs font-medium text-slate-800">
              <input
                type="checkbox"
                name="withDriverProofUploadEnabled"
                defaultChecked={settings.withDriverProofUploadEnabled}
                className="h-4 w-4 rounded border-slate-300 text-amber-600 focus:ring-amber-500"
              />
              Allow customers to upload payment proof screenshots (stored
              privately for admin verification only)
            </label>
          </div>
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
