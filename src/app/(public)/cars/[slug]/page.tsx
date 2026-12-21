import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import {
  ArrowLeft,
  CalendarCheck2,
  Check,
  FileCheck2,
  Fuel,
  Gauge,
  Route,
  Settings2,
  ShieldCheck,
  Users,
} from "lucide-react";
import { getPublishedCarBySlug } from "@/lib/queries/cars";
import { getCarAvailabilityCalendar } from "@/lib/queries/availability";
import { getSiteSettings } from "@/lib/queries/settings";
import { formatINR, getTodayIST } from "@/lib/utils/format";
import { CarGallery } from "@/components/storefront/CarGallery";
import { CustomerAvailabilityCalendar } from "@/components/storefront/CustomerAvailabilityCalendar";

export const dynamic = "force-dynamic";

type RouteParams = Promise<{ slug: string }>;
type SearchParams = Promise<{ pickup?: string; return?: string }>;

export async function generateMetadata({
  params,
}: {
  params: RouteParams;
}): Promise<Metadata> {
  const { slug } = await params;
  const { car } = await getPublishedCarBySlug(slug);
  if (!car) return { title: "Vehicle Not Found" };
  return {
    title: `${car.name} (${car.year})`,
    description: car.description,
  };
}

export default async function CarDetailPage({
  params,
  searchParams,
}: {
  params: RouteParams;
  searchParams: SearchParams;
}) {
  const { slug } = await params;
  const query = await searchParams;

  const [{ car, source }, settings] = await Promise.all([
    getPublishedCarBySlug(slug),
    getSiteSettings(),
  ]);

  if (!car) {
    notFound();
  }

  const blockedRanges =
    source === "live" ? await getCarAvailabilityCalendar(car.id) : [];

  const includedKmPerDay =
    car.includedKmPerDay ?? settings.defaultIncludedKmPerDay ?? null;
  const extraKmCharge =
    car.extraKmCharge ?? settings.defaultExtraKmCharge ?? null;

  const conditions = settings.rentalConditions
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const specs = [
    { icon: Users, label: "Seating", value: `${car.seats} Seater` },
    { icon: Settings2, label: "Transmission", value: car.transmission },
    { icon: Fuel, label: "Fuel Type", value: car.fuelType },
    { icon: Gauge, label: "Model Year", value: `${car.year}` },
    { icon: ShieldCheck, label: "Category", value: car.category },
    { icon: CalendarCheck2, label: "Turnover", value: "Same-day allowed" },
  ];

  const isAvailable = car.status === "available";
  const todayIso = getTodayIST();
  const isBookedToday =
    isAvailable &&
    blockedRanges.some(
      (r) => r.pickupDate <= todayIso && r.returnDate > todayIso
    );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
      <Link
        href="/cars"
        className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-medium text-[#A6A8B0] transition hover:text-white"
      >
        <ArrowLeft className="h-4 w-4 text-[#FF5A1F]" />
        Back to fleet
      </Link>

      <div className="mt-5 grid gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7 xl:col-span-8">
          <CarGallery car={car} />

          {/* Main Info */}
          <div className="rounded-2xl border border-[#262932] bg-[#15171D] p-6 sm:p-8">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#A6A8B0]">
                  {car.brand} · {car.model}
                </p>
                <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                  {car.name}
                </h1>
              </div>

              {!isAvailable ? (
                <span className="inline-flex items-center gap-1.5 rounded-md border border-amber-500/35 bg-amber-950/50 px-3 py-1 text-xs font-bold uppercase tracking-wider text-amber-300">
                  Maintenance
                </span>
              ) : isBookedToday ? (
                <span className="inline-flex items-center gap-1.5 rounded-md border border-neutral-500/40 bg-neutral-800 px-3 py-1 text-xs font-bold uppercase tracking-wider text-neutral-200">
                  Booked Today
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-md border border-[#D4FF24]/30 bg-[#D4FF24]/10 px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#D4FF24]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#D4FF24]" />
                  Available
                </span>
              )}
            </div>

            {car.description && (
              <p className="mt-4 text-sm leading-relaxed text-[#A6A8B0] sm:text-base">
                {car.description}
              </p>
            )}

            {/* Pricing & KM Highlight Row */}
            <div className="mt-6 grid gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-[#FF5A1F]/40 bg-[#FF5A1F]/10 p-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#FF5A1F]">
                  Daily Rental
                </p>
                <p className="tabular-nums mt-1 text-2xl font-extrabold text-white">
                  {formatINR(car.dailyRate)}
                </p>
              </div>
              <div className="rounded-xl border border-[#262932] bg-[#08090C] p-4">
                <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#A6A8B0]">
                  <Route className="h-3.5 w-3.5 text-[#FF5A1F]" />
                  Included Distance
                </p>
                <p className="mt-1 text-lg font-bold text-white">
                  {includedKmPerDay !== null
                    ? `${includedKmPerDay} KM / Day`
                    : "Confirm with desk"}
                </p>
              </div>
              <div className="rounded-xl border border-[#262932] bg-[#08090C] p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#A6A8B0]">
                  Extra Distance
                </p>
                <p className="mt-1 text-lg font-bold text-white">
                  {extraKmCharge !== null
                    ? `${formatINR(extraKmCharge)} / KM`
                    : "Confirm with desk"}
                </p>
              </div>
            </div>

            {/* Specs Grid */}
            <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {specs.map((spec) => {
                const Icon = spec.icon;
                return (
                  <div
                    key={spec.label}
                    className="rounded-lg border border-[#262932] bg-[#08090C] p-3.5"
                  >
                    <div className="flex items-center gap-1.5 text-xs text-[#A6A8B0]">
                      <Icon className="h-3.5 w-3.5 text-[#FF5A1F]" />
                      {spec.label}
                    </div>
                    <p className="mt-1 text-sm font-semibold text-white">
                      {spec.value}
                    </p>
                  </div>
                );
              })}
            </div>

            {car.features.length > 0 && (
              <div className="mt-8 border-t border-[#262932] pt-6">
                <h2 className="text-base font-bold text-white">
                  Included Features
                </h2>
                <ul className="mt-4 grid gap-2.5 sm:grid-cols-2">
                  {car.features.map((feature) => (
                    <li
                      key={feature}
                      className="flex items-center gap-2 text-sm text-[#A6A8B0]"
                    >
                      <span className="flex h-5 w-5 items-center justify-center rounded-md bg-[#D4FF24]/15 text-[#D4FF24]">
                        <Check className="h-3.5 w-3.5" />
                      </span>
                      <span className="text-white">{feature}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Rental Conditions (desktop column) */}
          <div className="hidden rounded-2xl border border-[#262932] bg-[#15171D] p-6 sm:p-8 lg:block">
            <h2 className="flex items-center gap-2 text-base font-bold text-white">
              <FileCheck2 className="h-4 w-4 text-[#FF5A1F]" />
              Rental Conditions
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm text-[#A6A8B0]">
              {conditions.map((line) => (
                <li key={line} className="flex items-start gap-2.5">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#FF5A1F]" />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="space-y-6 lg:col-span-5 xl:col-span-4">
          <CustomerAvailabilityCalendar
            car={car}
            blockedRanges={blockedRanges}
            includedKmPerDay={includedKmPerDay}
            extraKmCharge={extraKmCharge}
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

          {/* Rental Conditions (mobile flows right after calendar & booking form) */}
          <div className="rounded-2xl border border-[#262932] bg-[#15171D] p-6 lg:hidden">
            <h2 className="flex items-center gap-2 text-base font-bold text-white">
              <FileCheck2 className="h-4 w-4 text-[#FF5A1F]" />
              Rental Conditions
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm text-[#A6A8B0]">
              {conditions.map((line) => (
                <li key={line} className="flex items-start gap-2.5">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#FF5A1F]" />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
