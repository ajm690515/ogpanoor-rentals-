import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ArrowLeft, CheckCircle2, ExternalLink } from "lucide-react";
import { getAdminCarById } from "@/lib/queries/cars";
import { CarForm } from "@/components/admin/CarForm";
import { CarImageManager } from "@/components/admin/CarImageManager";
import { DeleteCarButton } from "@/components/admin/DeleteCarButton";

export const metadata: Metadata = {
  title: "Edit Vehicle",
};

type RouteParams = Promise<{ id: string }>;
type SearchParams = Promise<{ created?: string }>;

export default async function EditCarPage({
  params,
  searchParams,
}: {
  params: RouteParams;
  searchParams: SearchParams;
}) {
  const { id } = await params;
  const query = await searchParams;
  const car = await getAdminCarById(id);

  if (!car) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <Link
            href="/admin/cars"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to fleet
          </Link>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
            {car.name}
          </h1>
          <p className="mt-0.5 font-mono text-xs text-slate-500">
            {car.plateNumber}
          </p>
        </div>

        {car.isPublished && car.status !== "retired" && (
          <Link
            href={`/cars/${car.slug}`}
            target="_blank"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            View Public Page
          </Link>
        )}
      </div>

      {query.created === "1" && (
        <div className="flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          Vehicle created! You can now upload photos in the gallery panel.
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-8">
          <h2 className="mb-5 text-base font-semibold text-slate-900">
            Vehicle Details
          </h2>
          <CarForm car={car} />
        </div>

        <div className="space-y-6 lg:col-span-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-base font-semibold text-slate-900">
              Vehicle Photos
            </h2>
            <CarImageManager carId={car.id} images={car.images ?? []} />
          </div>

          <div className="rounded-2xl border border-rose-200 bg-rose-50/40 p-6">
            <h2 className="text-sm font-semibold text-rose-900">
              Danger Zone
            </h2>
            <p className="mt-1 mb-4 text-xs text-rose-800/80">
              If a car already has bookings, mark it as Retired and unpublish it
              instead of deleting it.
            </p>
            <DeleteCarButton carId={car.id} carName={car.name} />
          </div>
        </div>
      </div>
    </div>
  );
}
