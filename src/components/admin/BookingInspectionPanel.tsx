"use client";

import { useActionState, useState } from "react";
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  Loader2,
} from "lucide-react";
import {
  saveBookingInspection,
  type InspectionActionState,
} from "@/lib/actions/inspections";
import type { BookingInspectionView } from "@/lib/queries/maintenance";
import {
  FUEL_LEVELS,
  FUEL_LEVEL_LABELS,
} from "@/lib/validation/maintenance";
import { formatINR } from "@/lib/utils/format";

const initialState: InspectionActionState = {};

function toLocalDateTimeInput(iso?: string): string {
  const date = iso ? new Date(iso) : new Date();
  if (Number.isNaN(date.getTime())) return "";
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "00";
  return `${get("year")}-${get("month")}-${get("day")}T${get("hour")}:${get("minute")}`;
}

function StageForm({
  bookingId,
  stage,
  title,
  existing,
  pickupOdometer,
  totalDays,
  includedKmPerDay,
  extraKmRate,
}: {
  bookingId: string;
  stage: "pickup" | "return";
  title: string;
  existing: BookingInspectionView | null;
  pickupOdometer: number | null;
  totalDays: number;
  includedKmPerDay: number | null;
  extraKmRate: number | null;
}) {
  const [state, formAction, isPending] = useActionState(
    saveBookingInspection,
    initialState
  );
  const [odometerInput, setOdometerInput] = useState(
    existing?.odometer !== null && existing?.odometer !== undefined
      ? String(existing.odometer)
      : ""
  );

  // Live preview for extra KM on return stage (server always recalculates authoritatively)
  let previewExtraKm: number | null = null;
  let previewExtraCharge: number | null = null;
  if (stage === "return" && odometerInput.trim() !== "" && pickupOdometer !== null) {
    const retOdo = Number(odometerInput);
    if (Number.isFinite(retOdo) && retOdo > pickupOdometer && includedKmPerDay !== null) {
      const driven = retOdo - pickupOdometer;
      const allowance = includedKmPerDay * Math.max(1, totalDays);
      previewExtraKm = Math.max(0, Math.round(driven - allowance));
      previewExtraCharge =
        extraKmRate !== null ? Math.round(previewExtraKm * extraKmRate) : null;
    }
  }

  return (
    <form
      action={formAction}
      className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3"
    >
      <input type="hidden" name="bookingId" value={bookingId} />
      <input type="hidden" name="stage" value={stage} />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-bold text-slate-900">{title}</h3>
        {existing ? (
          <span
            className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
              stage === "return" && existing.finalChargesApproved
                ? "bg-emerald-100 text-emerald-800"
                : "bg-amber-100 text-amber-800"
            }`}
          >
            {stage === "return" && existing.finalChargesApproved
              ? "Charges Approved"
              : "Recorded"}
          </span>
        ) : (
          <span className="rounded-full bg-slate-200 px-2.5 py-0.5 text-[10px] font-semibold text-slate-600">
            Not recorded
          </span>
        )}
      </div>

      {state.error && (
        <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-2.5 text-xs text-rose-800">
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          {state.error}
        </div>
      )}
      {state.success && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-2.5 text-xs text-emerald-800">
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
          {state.success}
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-3">
        <label className="block">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            Odometer (km)
          </span>
          <input
            type="number"
            name="odometer"
            min={0}
            step={1}
            value={odometerInput}
            onChange={(e) => setOdometerInput(e.target.value)}
            placeholder="e.g. 42500"
            className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs text-slate-900 outline-none focus:border-amber-500"
          />
        </label>

        <label className="block">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            Fuel Level
          </span>
          <select
            name="fuelLevel"
            defaultValue={existing?.fuelLevel ?? ""}
            className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs text-slate-900 outline-none focus:border-amber-500"
          >
            <option value="">Select level…</option>
            {FUEL_LEVELS.map((lvl) => (
              <option key={lvl} value={lvl}>
                {FUEL_LEVEL_LABELS[lvl]}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            Date &amp; Time (IST)
          </span>
          <input
            type="datetime-local"
            name="inspectedAt"
            defaultValue={toLocalDateTimeInput(existing?.inspectedAt)}
            className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-2 text-[11px] text-slate-900 outline-none focus:border-amber-500"
          />
        </label>
      </div>

      {stage === "return" && (
        <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-3 text-xs text-slate-800 space-y-1.5">
          <p className="font-semibold text-amber-900">Extra Kilometre Calculation</p>
          {includedKmPerDay === null ? (
            <p className="text-[11px] text-amber-800">
              No included KM/day configured for this car or site settings. Set it
              under Cars or Settings to auto-calculate extra KM charges.
            </p>
          ) : (
            <p className="text-[11px] text-slate-700">
              Allowance: <strong>{includedKmPerDay * Math.max(1, totalDays)} km</strong>{" "}
              ({includedKmPerDay} km/day × {Math.max(1, totalDays)} day
              {totalDays === 1 ? "" : "s"})
              {extraKmRate !== null ? ` · Extra rate: ₹${extraKmRate}/km` : " · Extra rate not set"}
            </p>
          )}
          {previewExtraKm !== null && (
            <p className="text-xs font-semibold text-slate-900">
              Preview: {previewExtraKm} extra km
              {previewExtraCharge !== null
                ? ` → ${formatINR(previewExtraCharge)}`
                : ""}
            </p>
          )}
          {existing && (existing.extraKm > 0 || existing.extraKmCharge > 0) && (
            <p className="text-[11px] text-slate-600">
              Saved: {existing.extraKm} extra km · {formatINR(existing.extraKmCharge)}
            </p>
          )}

          <div className="grid gap-3 pt-2 sm:grid-cols-2">
            <label className="block">
              <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-600">
                Additional Charges / Damage (₹)
              </span>
              <input
                type="number"
                name="additionalCharges"
                min={0}
                step="1"
                defaultValue={existing?.additionalCharges ?? 0}
                className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs text-slate-900 outline-none focus:border-amber-500"
              />
            </label>

            <label className="flex items-center gap-2 pt-5 text-xs font-medium text-slate-900">
              <input
                type="checkbox"
                name="finalChargesApproved"
                defaultChecked={existing?.finalChargesApproved ?? false}
                className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
              />
              Approve final return charges
            </label>
          </div>
        </div>
      )}

      <label className="block">
        <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
          {stage === "pickup" ? "Existing Damage / Condition Notes" : "Return Condition / Damage Notes"}
        </span>
        <textarea
          name="existingDamageNotes"
          rows={2}
          maxLength={1000}
          defaultValue={existing?.existingDamageNotes ?? ""}
          placeholder={
            stage === "pickup"
              ? "Note scratches, dents, spare wheel, jack, documents checked…"
              : "Note any new damage, cleaning needed, fuel difference…"
          }
          className="mt-1 w-full rounded-lg border border-slate-300 bg-white p-2.5 text-xs text-slate-900 outline-none focus:border-amber-500"
        />
      </label>

      <label className="block">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
          <Camera className="h-3.5 w-3.5" />
          Upload Condition Photos (private, max 5 MB each)
        </span>
        <input
          type="file"
          name="photos"
          multiple
          accept="image/jpeg,image/png,image/webp"
          className="mt-1 block w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-900 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white hover:file:bg-slate-800"
        />
      </label>

      {existing && existing.photos.length > 0 && (
        <div className="space-y-1.5">
          <p className="text-[11px] font-semibold text-slate-500">
            Saved Photos ({existing.photos.length}, 5m private links)
          </p>
          <div className="flex flex-wrap gap-2">
            {existing.photos.map((photo, idx) => (
              <a
                key={photo.path}
                href={photo.signedUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:border-amber-400 hover:text-amber-700"
              >
                Photo {idx + 1}
                <ExternalLink className="h-3 w-3" />
              </a>
            ))}
          </div>
        </div>
      )}

      <button
        type="submit"
        disabled={isPending}
        className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-4 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
      >
        {isPending ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        ) : (
          <ClipboardCheck className="h-3.5 w-3.5" />
        )}
        Save {stage === "pickup" ? "Pickup Handover" : "Return Checklist"}
      </button>
    </form>
  );
}

export function BookingInspectionPanel({
  bookingId,
  totalDays,
  pickup,
  returnInspection,
  includedKmPerDay,
  extraKmRate,
}: {
  bookingId: string;
  totalDays: number;
  pickup: BookingInspectionView | null;
  returnInspection: BookingInspectionView | null;
  includedKmPerDay: number | null;
  extraKmRate: number | null;
}) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
      <div>
        <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
          <ClipboardCheck className="h-4 w-4 text-amber-600" />
          Vehicle Handover &amp; Return Checklists
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          Log odometer, fuel level, damage notes, and private condition photos
          at pickup and return. Extra KM charges are calculated automatically on
          the server when return odometer exceeds the configured allowance.
        </p>
      </div>

      <StageForm
        bookingId={bookingId}
        stage="pickup"
        title="1. Pickup Handover Checklist"
        existing={pickup}
        pickupOdometer={null}
        totalDays={totalDays}
        includedKmPerDay={includedKmPerDay}
        extraKmRate={extraKmRate}
      />

      <StageForm
        bookingId={bookingId}
        stage="return"
        title="2. Return Inspection & Final Charges"
        existing={returnInspection}
        pickupOdometer={pickup?.odometer ?? null}
        totalDays={totalDays}
        includedKmPerDay={includedKmPerDay}
        extraKmRate={extraKmRate}
      />
    </section>
  );
}
