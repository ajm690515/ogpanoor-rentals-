import Link from "next/link";
import { CalendarCheck, RotateCcw, Search } from "lucide-react";
import type { AdminBookingListItem } from "@/lib/queries/admin-bookings";
import { formatDate, formatINR } from "@/lib/utils/format";
import {
  BookingStatusBadge,
  PaymentStatusBadge,
} from "@/components/ui/StatusBadge";

const BOOKING_STATUS_OPTIONS = [
  { value: "all", label: "All Statuses" },
  { value: "pending", label: "Pending" },
  { value: "confirmed", label: "Confirmed" },
  { value: "active", label: "Active" },
  { value: "completed", label: "Completed" },
  { value: "rejected", label: "Rejected" },
  { value: "cancelled", label: "Cancelled" },
];

export function BookingListSection({
  bookings,
  cars,
  actionPath,
  filters,
  title = "All Bookings",
}: {
  bookings: AdminBookingListItem[];
  cars: { id: string; name: string; model: string }[];
  actionPath: string;
  filters: {
    q?: string;
    carId?: string;
    status?: string;
    date?: string;
  };
  title?: string;
}) {
  const hasFilters = Boolean(
    filters.q ||
      (filters.carId && filters.carId !== "all") ||
      (filters.status && filters.status !== "all") ||
      filters.date
  );

  return (
    <section className="space-y-4">
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            {title}
          </h2>
          <p className="text-xs text-slate-500">
            Showing <strong className="text-slate-900">{bookings.length}</strong>{" "}
            {bookings.length === 1 ? "booking" : "bookings"} · Sorted newest
            first
          </p>
        </div>
      </div>

      {/* Filter Bar */}
      <form
        action={actionPath}
        className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-5"
      >
        <div className="relative sm:col-span-2 lg:col-span-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            name="q"
            defaultValue={filters.q ?? ""}
            placeholder="Name, phone, or ref…"
            className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-xs text-slate-900 outline-none focus:border-amber-500 focus:bg-white"
          />
        </div>

        <select
          name="car"
          defaultValue={filters.carId ?? "all"}
          className="h-10 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs text-slate-900 outline-none focus:border-amber-500 focus:bg-white"
        >
          <option value="all">All Vehicles</option>
          {cars.map((car) => (
            <option key={car.id} value={car.id}>
              {car.name} ({car.model})
            </option>
          ))}
        </select>

        <select
          name="status"
          defaultValue={filters.status ?? "all"}
          className="h-10 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs text-slate-900 outline-none focus:border-amber-500 focus:bg-white"
        >
          {BOOKING_STATUS_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>

        <input
          type="date"
          name="date"
          defaultValue={filters.date ?? ""}
          aria-label="Filter by date"
          className="h-10 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs text-slate-900 outline-none focus:border-amber-500 focus:bg-white"
        />

        <div className="flex gap-2">
          <button
            type="submit"
            className="h-10 flex-1 rounded-xl bg-slate-900 px-4 text-xs font-semibold text-white hover:bg-slate-800"
          >
            Apply Filters
          </button>
          {hasFilters && (
            <Link
              href={actionPath}
              title="Reset filters"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            >
              <RotateCcw className="h-4 w-4" />
            </Link>
          )}
        </div>
      </form>

      {bookings.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
          <CalendarCheck className="h-10 w-10 text-slate-300" />
          <h3 className="mt-3 text-base font-semibold text-slate-900">
            No bookings match your filters
          </h3>
          <p className="mt-1 text-sm text-slate-500">
            Customer requests submitted on the storefront appear here
            automatically.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[960px] text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3">Ref &amp; Created</th>
                  <th className="px-5 py-3">Customer</th>
                  <th className="px-5 py-3">Vehicle &amp; Model</th>
                  <th className="px-5 py-3">Pickup → Return</th>
                  <th className="px-5 py-3 text-right">Total</th>
                  <th className="px-5 py-3">Booking</th>
                  <th className="px-5 py-3">Payment</th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {bookings.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5">
                      <p className="font-mono text-xs font-semibold text-slate-900">
                        {b.bookingRef}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        {formatDate(b.createdAt.slice(0, 10))}
                      </p>
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="font-medium text-slate-900">
                        {b.customerName}
                      </p>
                      <p className="font-mono text-xs text-slate-500">
                        {b.customerPhone}
                      </p>
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="font-medium text-slate-900">{b.carName}</p>
                      <p className="text-xs text-slate-500">
                        {b.carModel || b.plateNumber}
                      </p>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-700">
                      <p>
                        {formatDate(b.pickupDate)} → {formatDate(b.returnDate)}
                      </p>
                      <p className="text-slate-400">
                        {b.totalDays} {b.totalDays === 1 ? "day" : "days"}
                      </p>
                    </td>
                    <td className="tabular-nums px-5 py-3.5 text-right font-semibold text-slate-900">
                      {formatINR(b.totalAmount)}
                    </td>
                    <td className="px-5 py-3.5">
                      <BookingStatusBadge status={b.bookingStatus} />
                    </td>
                    <td className="px-5 py-3.5">
                      <PaymentStatusBadge status={b.paymentStatus} />
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <Link
                        href={`/admin/bookings/${b.id}`}
                        className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:text-slate-900"
                      >
                        Details
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}
