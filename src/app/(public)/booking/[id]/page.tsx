import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ArrowLeft, Fuel, Settings2, Users } from "lucide-react";
import { getPublishedCarBySlug } from "@/lib/queries/cars";
import { getCarBookedRanges } from "@/lib/queries/availability";
import { getSiteSettings } from "@/lib/queries/settings";
import { CarVisual } from "@/components/ui/CarVisual";
import { RentalBookingCard } from "@/components/storefront/RentalBookingCard";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Book Vehicle",
  description:
    "Submit a guest booking request with no signup required — OGPANOOR RENTALS.",
};

type RouteParams = Promise<{ id: string }>;
type SearchParams = Promise<{ pickup?: string; return?: string }>;

export default async function DedicatedBookingPage({
  params,
  searchParams,
}: {
  params: RouteParams;
  searchParams: SearchParams;
}) {
  const { id } = await params;
  const query = await searchParams;
  const [{ car, source }, settings] = await Promise.all([
    getPublishedCarBySlug(id),
    getSiteSettings(),
  ]);

  if (!car) {
    notFound();
  }

  const bookedRanges =
    source === "live" ? await getCarBookedRanges(car.id) : [];

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
      <Link
        href={`/cars/${car.slug}`}
        className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-medium text-[#A6A8B0] transition hover:text-white"
      >
        <ArrowLeft className="h-4 w-4 text-[#FF5A1F]" />
        Back to {car.name} calendar
      </Link>

      <div className="mt-6 grid gap-8 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-5">
          <div className="overflow-hidden rounded-2xl border border-[#262932] bg-[#15171D]">
            {car.primaryImageUrl ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={car.primaryImageUrl}
                alt={car.name}
                className="aspect-[16/10] w-full object-cover"
              />
            ) : (
              <CarVisual car={car} className="aspect-[16/10]" />
            )}
            <div className="p-5">
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#FF5A1F]">
                {car.model}
              </p>
              <h1 className="mt-1 text-2xl font-extrabold text-white">{car.name}</h1>
              <div className="mt-3 flex flex-wrap gap-3 text-xs text-[#A6A8B0]">
                <span className="inline-flex items-center gap-1">
                  <Users className="h-3.5 w-3.5 text-[#FF5A1F]" />
                  {car.seats} Seater
                </span>
                <span className="inline-flex items-center gap-1">
                  <Settings2 className="h-3.5 w-3.5 text-[#FF5A1F]" />
                  {car.transmission}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Fuel className="h-3.5 w-3.5 text-[#FF5A1F]" />
                  {car.fuelType}
                </span>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-[#262932] bg-[#15171D] p-4 text-xs text-[#A6A8B0]">
            No customer account or password needed. Your contact information is
            private and visible only to authorized administrators.
          </div>
        </div>

        <div className="lg:col-span-7">
          <RentalBookingCard
            car={car}
            bookedRanges={bookedRanges}
            isLive={source === "live"}
            withDriverConfig={{
              ratePerKm: car.withDriverRatePerKm ?? null,
              advanceType: settings.withDriverAdvanceType,
              advanceValue: settings.withDriverAdvanceValue,
              upiQrUrl: settings.withDriverUpiQrUrl,
              upiInstructions: settings.withDriverUpiInstructions,
              proofUploadEnabled: settings.withDriverProofUploadEnabled,
            }}
            initialPickup={query.pickup}
            initialReturn={query.return}
          />
        </div>
      </div>
    </div>
  );
}
