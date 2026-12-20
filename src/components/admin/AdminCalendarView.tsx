"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowRight,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Wrench,
  X,
} from "lucide-react";
import type { AdminBookingListItem } from "@/lib/queries/admin-bookings";
import { formatDate, formatINR, getTodayIST } from "@/lib/utils/format";
import {
  BookingStatusBadge,
  PaymentStatusBadge,
} from "@/components/ui/StatusBadge";
import { cn } from "@/lib/utils/cn";

type CalendarViewMode = "month" | "week" | "day";

export interface CalendarMaintenanceCar {
  id: string;
  name: string;
  model: string;
  plateNumber: string;
}

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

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

function formatMonthTitle(d: Date): string {
  return new Intl.DateTimeFormat("en-IN", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(d);
}

function formatDayShort(d: Date): string {
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(d);
}

function bookingPillClass(status: AdminBookingListItem["bookingStatus"]): string {
  switch (status) {
    case "confirmed":
    case "active":
      return "border border-emerald-400/40 bg-emerald-500/20 text-emerald-100 hover:bg-emerald-500/30";
    case "pending":
      return "border border-dashed border-amber-400/70 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25";
    case "completed":
      return "border border-slate-600 bg-slate-800/80 text-slate-300 hover:bg-slate-700";
    default:
      return "border border-rose-500/30 bg-rose-500/10 text-rose-200/75 line-through hover:bg-rose-500/20";
  }
}

export function AdminCalendarView({
  bookings,
  maintenanceCars,
  totalCarsCount,
}: {
  bookings: AdminBookingListItem[];
  maintenanceCars: CalendarMaintenanceCar[];
  totalCarsCount: number;
}) {
  const todayIso = getTodayIST();
  const [view, setView] = useState<CalendarViewMode>("month");
  const [cursorIso, setCursorIso] = useState(todayIso);
  const [selectedBooking, setSelectedBooking] =
    useState<AdminBookingListItem | null>(null);
  const [showCancelled, setShowCancelled] = useState(false);

  const cursorDate = useMemo(() => parseIsoUtc(cursorIso), [cursorIso]);

  const visibleBookings = useMemo(() => {
    if (showCancelled) return bookings;
    return bookings.filter(
      (b) => b.bookingStatus !== "cancelled" && b.bookingStatus !== "rejected"
    );
  }, [bookings, showCancelled]);

  // Compute grid dates for active view
  const gridDays = useMemo(() => {
    if (view === "day") {
      return [cursorDate];
    }
    if (view === "week") {
      const start = addUtcDays(cursorDate, -cursorDate.getUTCDay());
      return Array.from({ length: 7 }, (_, i) => addUtcDays(start, i));
    }
    // Month view (always 5 or 6 full Sun-Sat rows)
    const firstOfMonth = new Date(
      Date.UTC(cursorDate.getUTCFullYear(), cursorDate.getUTCMonth(), 1)
    );
    const lastOfMonth = new Date(
      Date.UTC(cursorDate.getUTCFullYear(), cursorDate.getUTCMonth() + 1, 0)
    );
    const start = addUtcDays(firstOfMonth, -firstOfMonth.getUTCDay());
    const end = addUtcDays(lastOfMonth, 6 - lastOfMonth.getUTCDay());

    const days: Date[] = [];
    for (let d = start; d <= end; d = addUtcDays(d, 1)) {
      days.push(d);
    }
    return days;
  }, [view, cursorDate]);

  function getBookingsForDay(iso: string): AdminBookingListItem[] {
    // Half-open [pickup_date, return_date) matching DB rule
    return visibleBookings.filter(
      (b) => b.pickupDate <= iso && b.returnDate > iso
    );
  }

  function shiftCursor(dir: -1 | 1) {
    if (view === "day") {
      setCursorIso(toIsoDate(addUtcDays(cursorDate, dir)));
    } else if (view === "week") {
      setCursorIso(toIsoDate(addUtcDays(cursorDate, dir * 7)));
    } else {
      const next = new Date(
        Date.UTC(cursorDate.getUTCFullYear(), cursorDate.getUTCMonth() + dir, 1)
      );
      setCursorIso(toIsoDate(next));
    }
  }

  const headerTitle =
    view === "month"
      ? formatMonthTitle(cursorDate)
      : view === "week"
        ? `${formatDayShort(gridDays[0])} – ${formatDayShort(gridDays[6])}`
        : formatDate(cursorIso);

  const activeMonth = cursorDate.getUTCMonth();

  return (
    <div className="overflow-hidden rounded-3xl border border-slate-800 bg-slate-950 text-white shadow-2xl">
      {/* Top Toolbar */}
      <div className="flex flex-col gap-4 border-b border-slate-800 bg-slate-900/80 px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/20 text-amber-400">
              <CalendarDays className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-lg font-bold tracking-tight text-white">
                {headerTitle}
              </h2>
              <p className="text-[11px] text-slate-400">
                Real-time Supabase bookings · Same-day turnover ([))
              </p>
            </div>
          </div>

          <div className="ml-auto flex items-center gap-1.5 sm:ml-2">
            <button
              type="button"
              onClick={() => shiftCursor(-1)}
              aria-label="Previous period"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-700 bg-slate-900 text-slate-200 transition hover:border-amber-400/60 hover:text-amber-300"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setCursorIso(todayIso)}
              className="h-9 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3.5 text-xs font-semibold text-amber-300 transition hover:bg-amber-500/20"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => shiftCursor(1)}
              aria-label="Next period"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-700 bg-slate-900 text-slate-200 transition hover:border-amber-400/60 hover:text-amber-300"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-slate-700 bg-slate-950 p-1">
            {(["month", "week", "day"] as CalendarViewMode[]).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setView(mode)}
                className={cn(
                  "rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition",
                  view === mode
                    ? "bg-amber-500 text-slate-950"
                    : "text-slate-400 hover:text-white"
                )}
              >
                {mode}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setShowCancelled((v) => !v)}
            className={cn(
              "rounded-xl border px-3 py-2 text-[11px] font-medium transition",
              showCancelled
                ? "border-rose-400/50 bg-rose-500/15 text-rose-200"
                : "border-slate-700 bg-slate-900 text-slate-400 hover:text-white"
            )}
          >
            {showCancelled ? "Hiding Cancelled: Off" : "Show Cancelled"}
          </button>
        </div>
      </div>

      {/* Legend & Maintenance Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 bg-slate-950 px-5 py-3 text-[11px]">
        <div className="flex flex-wrap items-center gap-4 text-slate-300">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
            Confirmed / Active
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full border border-dashed border-amber-400 bg-amber-400/30" />
            Pending Request
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-slate-500" />
            Completed
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
            Maintenance
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full border border-slate-600 bg-slate-900" />
            Available
          </span>
        </div>

        {maintenanceCars.length > 0 && (
          <div className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/30 bg-rose-500/10 px-3 py-1 text-rose-200">
            <Wrench className="h-3.5 w-3.5" />
            <span>
              In maintenance:{" "}
              <strong>{maintenanceCars.map((c) => c.name).join(", ")}</strong>
            </span>
          </div>
        )}
      </div>

      {/* Calendar Body */}
      {view === "day" ? (
        <div className="p-5">
          {(() => {
            const dayBookings = getBookingsForDay(cursorIso);
            const bookedCarIds = new Set(
              dayBookings
                .filter(
                  (b) =>
                    b.bookingStatus === "confirmed" ||
                    b.bookingStatus === "active"
                )
                .map((b) => b.carId)
            );
            const availableCount = Math.max(
              0,
              totalCarsCount - maintenanceCars.length - bookedCarIds.size
            );

            return (
              <div className="space-y-4">
                <div className="flex flex-wrap gap-3 text-xs">
                  <span className="rounded-lg bg-slate-900 px-3 py-1.5 text-slate-300">
                    Booked cars:{" "}
                    <strong className="text-emerald-300">
                      {bookedCarIds.size}
                    </strong>
                  </span>
                  <span className="rounded-lg bg-slate-900 px-3 py-1.5 text-slate-300">
                    Maintenance:{" "}
                    <strong className="text-rose-300">
                      {maintenanceCars.length}
                    </strong>
                  </span>
                  <span className="rounded-lg bg-slate-900 px-3 py-1.5 text-slate-300">
                    Available:{" "}
                    <strong className="text-amber-300">{availableCount}</strong>
                  </span>
                </div>

                {dayBookings.length === 0 ? (
                  <p className="rounded-2xl border border-dashed border-slate-700 bg-slate-900/50 p-10 text-center text-sm text-slate-400">
                    No bookings scheduled on {formatDate(cursorIso)}.
                  </p>
                ) : (
                  <div className="grid gap-3 sm:grid-cols-2">
                    {dayBookings.map((b) => (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => setSelectedBooking(b)}
                        className={cn(
                          "rounded-2xl p-4 text-left transition",
                          bookingPillClass(b.bookingStatus)
                        )}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-sm font-bold">{b.carName}</p>
                            <p className="text-xs opacity-80">
                              {b.customerName} · {b.customerPhone}
                            </p>
                          </div>
                          <span className="font-mono text-[11px] opacity-80">
                            {b.bookingRef}
                          </span>
                        </div>
                        <p className="mt-2 text-xs opacity-80">
                          {formatDate(b.pickupDate)} →{" "}
                          {formatDate(b.returnDate)}
                        </p>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })()}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <div className="min-w-[700px]">
            {/* Weekday headers */}
            <div className="grid grid-cols-7 border-b border-slate-800 bg-slate-900/60">
              {WEEKDAYS.map((day) => (
                <div
                  key={day}
                  className="px-3 py-2.5 text-center text-[11px] font-semibold uppercase tracking-wider text-slate-400"
                >
                  {day}
                </div>
              ))}
            </div>

            {/* Day cells */}
            <div className="grid grid-cols-7 divide-x divide-y divide-slate-800/80">
              {gridDays.map((day) => {
                const iso = toIsoDate(day);
                const isToday = iso === todayIso;
                const isOutsideMonth =
                  view === "month" && day.getUTCMonth() !== activeMonth;
                const dayBookings = getBookingsForDay(iso);
                const visibleCap = view === "week" ? 8 : 3;
                const overflow = dayBookings.length - visibleCap;

                return (
                  <div
                    key={iso}
                    className={cn(
                      "flex flex-col p-2 transition",
                      view === "week" ? "min-h-[210px]" : "min-h-[118px]",
                      isOutsideMonth ? "bg-slate-950/60 opacity-45" : "bg-slate-950",
                      isToday && "ring-1 ring-inset ring-amber-400/70 bg-amber-500/[0.04]"
                    )}
                  >
                    <div className="mb-1.5 flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() => {
                          setCursorIso(iso);
                          setView("day");
                        }}
                        className={cn(
                          "inline-flex h-6 min-w-6 items-center justify-center rounded-full px-1.5 text-xs font-semibold transition",
                          isToday
                            ? "bg-amber-500 text-slate-950"
                            : "text-slate-300 hover:bg-slate-800"
                        )}
                      >
                        {day.getUTCDate()}
                      </button>
                      {dayBookings.length === 0 && maintenanceCars.length === 0 && (
                        <span className="h-1.5 w-1.5 rounded-full bg-slate-800" title="All cars available" />
                      )}
                    </div>

                    <div className="space-y-1">
                      {dayBookings.slice(0, visibleCap).map((b) => (
                        <button
                          key={b.id}
                          type="button"
                          onClick={() => setSelectedBooking(b)}
                          className={cn(
                            "block w-full truncate rounded-md px-2 py-1 text-left text-[11px] font-medium transition",
                            bookingPillClass(b.bookingStatus)
                          )}
                          title={`${b.carName} — ${b.customerName} (${b.bookingStatus})`}
                        >
                          {b.carName.split(" ").slice(0, 2).join(" ")} ·{" "}
                          {b.customerName.split(" ")[0]}
                        </button>
                      ))}
                      {overflow > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            setCursorIso(iso);
                            setView("day");
                          }}
                          className="w-full rounded px-1.5 py-0.5 text-left text-[10px] font-semibold text-amber-400 hover:bg-slate-900"
                        >
                          +{overflow} more
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Booking Quick-Detail Modal */}
      {selectedBooking && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
          onClick={() => setSelectedBooking(null)}
        >
          <div
            className="w-full max-w-md rounded-3xl border border-slate-700 bg-slate-900 p-6 text-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-mono text-xs font-semibold text-amber-400">
                  {selectedBooking.bookingRef}
                </p>
                <h3 className="mt-1 text-xl font-bold text-white">
                  {selectedBooking.carName}
                </h3>
                {selectedBooking.carModel && (
                  <p className="text-xs text-slate-400">
                    {selectedBooking.carModel} · {selectedBooking.plateNumber}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setSelectedBooking(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
                aria-label="Close booking preview"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              <BookingStatusBadge status={selectedBooking.bookingStatus} />
              <PaymentStatusBadge status={selectedBooking.paymentStatus} />
            </div>

            <dl className="mt-5 space-y-2.5 rounded-2xl border border-slate-800 bg-slate-950/70 p-4 text-sm">
              <div className="flex justify-between gap-2">
                <dt className="text-slate-400">Customer</dt>
                <dd className="font-semibold text-white">
                  {selectedBooking.customerName}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-400">Phone</dt>
                <dd className="font-mono text-xs text-slate-200">
                  {selectedBooking.customerPhone}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-400">Dates</dt>
                <dd className="text-xs text-slate-200">
                  {formatDate(selectedBooking.pickupDate)} →{" "}
                  {formatDate(selectedBooking.returnDate)}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-400">Total Rental</dt>
                <dd className="tabular-nums font-bold text-amber-300">
                  {formatINR(selectedBooking.totalAmount)}
                </dd>
              </div>
            </dl>

            <div className="mt-5 flex gap-2.5">
              <Link
                href={`/admin/bookings/${selectedBooking.id}`}
                className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 text-sm font-semibold text-slate-950 transition hover:bg-amber-400"
              >
                Open Full Details
                <ArrowRight className="h-4 w-4" />
              </Link>
              <button
                type="button"
                onClick={() => setSelectedBooking(null)}
                className="h-11 rounded-xl border border-slate-700 px-4 text-sm font-medium text-slate-300 hover:bg-slate-800"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
