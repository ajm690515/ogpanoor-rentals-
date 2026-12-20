import Link from "next/link";
import type { Metadata } from "next";
import { AlertTriangle, CalendarClock } from "lucide-react";
import { getAdminCars } from "@/lib/queries/cars";
import { getAdminBookings } from "@/lib/queries/admin-bookings";
import { addDays, formatDate, getTodayIST } from "@/lib/utils/format";
import { AdminCalendarView } from "@/components/admin/AdminCalendarView";
import { BookingListSection } from "@/components/admin/BookingListSection";

export const metadata: Metadata = {
  title: "Booking Calendar",
};

type SearchParams = Promise<{
  q?: string;
  car?: string;
  status?: string;
  date?: string;
}>;

export default async function AdminCalendarPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const params = await searchParams;
  const [cars, allBookings, filteredBookings] = await Promise.all([
    getAdminCars(),
    getAdminBookings(),
    getAdminBookings({
      q: params.q,
      carId: params.car,
      status: params.status,
      date: params.date,
    }),
  ]);

  const maintenanceCars = cars
    .filter((c) => c.status === "maintenance")
    .map((c) => ({
      id: c.id,
      name: c.name,
      model: c.model,
      plateNumber: c.plateNumber,
    }));

  const today = getTodayIST();
  const upcomingCutoff = addDays(today, 3);

  const overdueBookings = allBookings.filter(
    (b) => b.bookingStatus === "active" && b.returnDate < today
  );
  const upcomingReturns = allBookings.filter(
    (b) =>
      (b.bookingStatus === "active" || b.bookingStatus === "confirmed") &&
      b.returnDate >= today &&
      b.returnDate <= upcomingCutoff
  );

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Booking Calendar &amp; Schedule
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Full month, week, and day views powered by live Supabase bookings.
          Click any booking pill to inspect details.
        </p>
      </div>

      {/* Overdue & Upcoming Returns Highlight Strip */}
      {(overdueBookings.length > 0 || upcomingReturns.length > 0) && (
        <div className="grid gap-4 md:grid-cols-2">
          {overdueBookings.length > 0 && (
            <section className="rounded-2xl border border-rose-200 bg-rose-50 p-4">
              <h2 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-rose-800">
                <AlertTriangle className="h-4 w-4" />
                Overdue Vehicles ({overdueBookings.length})
              </h2>
              <ul className="mt-3 space-y-2">
                {overdueBookings.map((b) => (
                  <li key={b.id}>
                    <Link
                      href={`/admin/bookings/${b.id}`}
                      className="flex items-center justify-between gap-2 rounded-xl border border-rose-200 bg-white px-3 py-2 text-xs hover:border-rose-400"
                    >
                      <span>
                        <strong className="text-slate-900">{b.carName}</strong>{" "}
                        · {b.customerName} ({b.bookingRef})
                      </span>
                      <span className="font-semibold text-rose-700">
                        Due {formatDate(b.returnDate)}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {upcomingReturns.length > 0 && (
            <section className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
              <h2 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-amber-900">
                <CalendarClock className="h-4 w-4" />
                Upcoming Returns — Next 3 Days ({upcomingReturns.length})
              </h2>
              <ul className="mt-3 space-y-2">
                {upcomingReturns.map((b) => (
                  <li key={b.id}>
                    <Link
                      href={`/admin/bookings/${b.id}`}
                      className="flex items-center justify-between gap-2 rounded-xl border border-amber-200 bg-white px-3 py-2 text-xs hover:border-amber-400"
                    >
                      <span>
                        <strong className="text-slate-900">{b.carName}</strong>{" "}
                        · {b.customerName} ({b.bookingRef})
                      </span>
                      <span className="font-semibold text-amber-800">
                        {b.returnDate === today
                          ? "Due Today"
                          : formatDate(b.returnDate)}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}

      <AdminCalendarView
        bookings={allBookings}
        maintenanceCars={maintenanceCars}
        totalCarsCount={cars.filter((c) => c.status !== "retired").length}
      />

      <BookingListSection
        bookings={filteredBookings}
        cars={cars.map((c) => ({ id: c.id, name: c.name, model: c.model }))}
        actionPath="/admin/calendar"
        filters={{
          q: params.q,
          carId: params.car,
          status: params.status,
          date: params.date,
        }}
        title="Booking List"
      />
    </div>
  );
}
