import Link from "next/link";
import type { Metadata } from "next";
import { CarFront, Pencil, Plus } from "lucide-react";
import { getAdminCars } from "@/lib/queries/cars";
import { formatINR } from "@/lib/utils/format";
import { CarStatusBadge } from "@/components/ui/StatusBadge";
import { CarPublishToggle } from "@/components/admin/CarPublishToggle";
import { CarHomepageToggle } from "@/components/admin/CarHomepageToggle";

export const metadata: Metadata = {
  title: "Manage Cars",
};

export default async function AdminCarsPage() {
  const cars = await getAdminCars();

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Fleet Management
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Add vehicles, manage daily INR pricing, upload photos, and control
            public visibility.
          </p>
        </div>
        <Link
          href="/admin/cars/new"
          className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800"
        >
          <Plus className="h-4 w-4" />
          Add Vehicle
        </Link>
      </div>

      {cars.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
          <CarFront className="h-10 w-10 text-slate-300" />
          <h2 className="mt-3 text-base font-semibold text-slate-900">
            No vehicles added yet
          </h2>
          <p className="mt-1 max-w-sm text-sm text-slate-500">
            Add your first rental car to start populating the public storefront.
          </p>
          <Link
            href="/admin/cars/new"
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-amber-400"
          >
            <Plus className="h-4 w-4" />
            Add First Vehicle
          </Link>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[880px] text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-6 py-3">Vehicle</th>
                  <th className="px-6 py-3">Plate</th>
                  <th className="px-6 py-3">Specs</th>
                  <th className="px-6 py-3 text-right">Daily Rate</th>
                  <th className="px-6 py-3">Status</th>
                  <th className="px-6 py-3">Catalog</th>
                  <th className="px-6 py-3">Homepage</th>
                  <th className="px-6 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {cars.map((car) => (
                  <tr key={car.id} className="hover:bg-slate-50/70">
                    <td className="px-6 py-3.5">
                      <div className="flex items-center gap-3">
                        {car.primaryImageUrl ? (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={car.primaryImageUrl}
                            alt={car.name}
                            className="h-11 w-16 shrink-0 rounded-lg bg-slate-100 object-cover"
                          />
                        ) : (
                          <div className="flex h-11 w-16 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-amber-400">
                            <CarFront className="h-5 w-5" />
                          </div>
                        )}
                        <div>
                          <p className="font-semibold text-slate-900">
                            {car.name}
                          </p>
                          <p className="text-xs text-slate-500">
                            {car.year} · {car.category}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-3.5 font-mono text-xs font-medium text-slate-700">
                      {car.plateNumber}
                    </td>
                    <td className="px-6 py-3.5 text-xs text-slate-600">
                      {car.transmission} · {car.fuelType} · {car.seats} seats
                    </td>
                    <td className="tabular-nums px-6 py-3.5 text-right font-semibold text-slate-900">
                      {formatINR(car.dailyRate)}
                    </td>
                    <td className="px-6 py-3.5">
                      <CarStatusBadge status={car.status} />
                    </td>
                    <td className="px-6 py-3.5">
                      <CarPublishToggle
                        carId={car.id}
                        isPublished={car.isPublished}
                      />
                    </td>
                    <td className="px-6 py-3.5">
                      <CarHomepageToggle
                        carId={car.id}
                        showOnHomepage={car.showOnHomepage !== false}
                      />
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      <Link
                        href={`/admin/cars/${car.id}`}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 hover:text-slate-900"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
