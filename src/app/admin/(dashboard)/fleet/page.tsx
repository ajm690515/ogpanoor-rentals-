import Link from "next/link";
import type { Metadata } from "next";
import { AlertTriangle, CarFront, Gauge, Users } from "lucide-react";
import {
  getFleetRunningStatus,
  type FleetComputedStatus,
} from "@/lib/queries/fleet";
import { formatDate, formatINR } from "@/lib/utils/format";

export const metadata: Metadata = {
  title: "Fleet Running Status",
};

const STATUS_BADGE: Record<
  FleetComputedStatus,
  { label: string; className: string }
> = {
  available: {
    label: "Available",
    className: "bg-emerald-100 text-emerald-800 ring-1 ring-emerald-200",
  },
  reserved: {
    label: "Reserved",
    className: "bg-sky-100 text-sky-800 ring-1 ring-sky-200",
  },
  running: {
    label: "Running / Rented",
    className: "bg-indigo-100 text-indigo-800 ring-1 ring-indigo-200",
  },
  maintenance: {
    label: "Maintenance",
    className: "bg-amber-100 text-amber-800 ring-1 ring-amber-200",
  },
  inactive: {
    label: "Inactive",
    className: "bg-slate-200 text-slate-600 ring-1 ring-slate-300",
  },
};

export default async function AdminFleetPage() {
  const fleet = await getFleetRunningStatus();

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Fleet Running Status
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Live computed vehicle status, active renters (admin-only), rental
            durations, and latest odometer readings.
          </p>
        </div>
        <Link
          href="/admin/cars"
          className="inline-flex h-10 items-center justify-center rounded-xl bg-slate-900 px-4 text-xs font-semibold text-white hover:bg-slate-800"
        >
          Manage Cars
        </Link>
      </div>

      {fleet.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-14 text-center text-sm text-slate-500">
          No vehicles found. Add cars in Manage Cars.
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {fleet.map((v) => {
            const badge = STATUS_BADGE[v.computedStatus];
            return (
              <article
                key={v.id}
                className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
              >
                <div className="relative aspect-[16/9] bg-slate-900">
                  {v.primaryImageUrl ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={v.primaryImageUrl}
                      alt={v.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-amber-400">
                      <CarFront className="h-12 w-12" />
                    </div>
                  )}
                  <span
                    className={`absolute right-3 top-3 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${badge.className}`}
                  >
                    {badge.label}
                  </span>
                </div>

                <div className="space-y-4 p-5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h2 className="text-base font-bold text-slate-900">
                        {v.name}
                      </h2>
                      <p className="font-mono text-xs text-slate-500">
                        {v.plateNumber} · {v.model}
                      </p>
                    </div>
                    <span className="tabular-nums text-xs font-semibold text-slate-700">
                      {formatINR(v.dailyRate)}/d
                    </span>
                  </div>

                  <div className="flex items-center gap-4 text-xs text-slate-600">
                    <span className="inline-flex items-center gap-1">
                      <Users className="h-3.5 w-3.5 text-amber-600" />
                      {v.seats} Seater
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Gauge className="h-3.5 w-3.5 text-amber-600" />
                      {v.latestOdometer !== null
                        ? `${v.latestOdometer.toLocaleString("en-IN")} km`
                        : "Odometer not set"}
                    </span>
                  </div>

                  {v.currentBooking ? (
                    <div
                      className={`rounded-xl border p-3 text-xs ${
                        v.currentBooking.isOverdue
                          ? "border-rose-200 bg-rose-50 text-rose-900"
                          : "border-slate-200 bg-slate-50 text-slate-700"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <Link
                          href={`/admin/bookings/${v.currentBooking.id}`}
                          className="font-mono font-bold text-amber-700 hover:underline"
                        >
                          {v.currentBooking.bookingRef}
                        </Link>
                        {v.currentBooking.isOverdue && (
                          <span className="inline-flex items-center gap-1 font-bold text-rose-700">
                            <AlertTriangle className="h-3.5 w-3.5" />
                            OVERDUE
                          </span>
                        )}
                      </div>
                      <p className="mt-1 font-semibold text-slate-900">
                        {v.currentBooking.customerName}
                      </p>
                      <p className="font-mono text-[11px] text-slate-500">
                        {v.currentBooking.customerPhone}
                      </p>
                      <p className="mt-1.5">
                        {formatDate(v.currentBooking.pickupDate)} →{" "}
                        {formatDate(v.currentBooking.returnDate)} (
                        <strong>
                          {v.currentBooking.durationDays}{" "}
                          {v.currentBooking.durationDays === 1 ? "day" : "days"}
                        </strong>
                        )
                      </p>
                    </div>
                  ) : (
                    <div className="rounded-xl bg-slate-50 px-3 py-2.5 text-xs text-slate-500">
                      {v.computedStatus === "maintenance"
                        ? "Blocked due to maintenance status."
                        : "No active or upcoming confirmed booking."}
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
