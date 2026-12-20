import Link from "next/link";
import type { Metadata } from "next";
import { CalendarDays } from "lucide-react";
import { getAdminCars } from "@/lib/queries/cars";
import { getAdminBookings } from "@/lib/queries/admin-bookings";
import { BookingListSection } from "@/components/admin/BookingListSection";

export const metadata: Metadata = {
  title: "Manage Bookings",
};

type SearchParams = Promise<{
  q?: string;
  car?: string;
  status?: string;
  date?: string;
}>;

export default async function AdminBookingsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const params = await searchParams;
  const [cars, bookings] = await Promise.all([
    getAdminCars(),
    getAdminBookings({
      q: params.q,
      carId: params.car,
      status: params.status,
      date: params.date,
    }),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Bookings
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Search, filter, confirm, edit, and track booking status separately
            from cash payments.
          </p>
        </div>

        <Link
          href="/admin/calendar"
          className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 text-xs font-semibold text-amber-400 transition hover:bg-slate-800"
        >
          <CalendarDays className="h-4 w-4" />
          Open Calendar View
        </Link>
      </div>

      <BookingListSection
        bookings={bookings}
        cars={cars.map((c) => ({ id: c.id, name: c.name, model: c.model }))}
        actionPath="/admin/bookings"
        filters={{
          q: params.q,
          carId: params.car,
          status: params.status,
          date: params.date,
        }}
        title="All Bookings"
      />
    </div>
  );
}
