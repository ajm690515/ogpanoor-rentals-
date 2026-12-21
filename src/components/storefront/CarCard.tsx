import Link from "next/link";
import { ArrowRight, CarFront, Fuel, Settings2, Users } from "lucide-react";
import type { Car } from "@/types/domain";
import { formatINR } from "@/lib/utils/format";

export type CardAvailabilityState = "available" | "booked" | "maintenance";

export function CarCard({
  car,
  queryString = "",
  availabilityState,
}: {
  car: Car;
  queryString?: string;
  availabilityState?: CardAvailabilityState;
}) {
  const href = queryString
    ? `/cars/${car.slug}?${queryString}`
    : `/cars/${car.slug}`;

  const state: CardAvailabilityState =
    availabilityState ??
    (car.status === "available" ? "available" : "maintenance");
  const isBooked = state === "booked";
  const isMaintenance = state === "maintenance";

  return (
    <article
      className={`group flex flex-col overflow-hidden rounded-xl border bg-[#15171D] transition-colors ${
        isBooked
          ? "border-[#262932] opacity-85 hover:border-neutral-500"
          : "border-[#262932] hover:border-[#FF5A1F]"
      }`}
    >
      <Link href={href} className="block overflow-hidden bg-[#08090C]">
        {car.primaryImageUrl ? (
          <div className="relative aspect-[16/10] overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={car.primaryImageUrl}
              alt={car.name}
              loading="lazy"
              className={`h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04] ${
                isBooked ? "grayscale-[45%]" : ""
              }`}
            />
            <span className="absolute left-3 top-3 rounded-md border border-[#262932] bg-[#08090C]/85 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-sm">
              {car.year} · {car.seats} Seater
            </span>
            {state === "available" ? (
              <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-md border border-[#D4FF24]/30 bg-[#08090C]/85 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#D4FF24] backdrop-blur-sm">
                <span className="h-1.5 w-1.5 rounded-full bg-[#D4FF24]" />
                Available
              </span>
            ) : isBooked ? (
              <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-md border border-neutral-500/50 bg-neutral-800/90 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-neutral-200 backdrop-blur-sm">
                Booked
              </span>
            ) : (
              <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-md border border-amber-500/40 bg-amber-950/90 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-300 backdrop-blur-sm">
                Maintenance
              </span>
            )}
          </div>
        ) : (
          <div className="relative flex aspect-[16/10] flex-col items-center justify-center gap-1.5 bg-[#111318] text-[#A6A8B0]">
            <CarFront className="h-10 w-10 text-[#262932]" />
            <span className="text-[10px]">Photo pending</span>
            {state === "available" ? (
              <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-md border border-[#D4FF24]/30 bg-[#08090C]/85 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#D4FF24]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#D4FF24]" />
                Available
              </span>
            ) : isBooked ? (
              <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-md border border-neutral-500/50 bg-neutral-800/90 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-neutral-200">
                Booked
              </span>
            ) : (
              <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-md border border-amber-500/40 bg-amber-950/90 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-300">
                Maintenance
              </span>
            )}
          </div>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#A6A8B0]">
            {car.model}
          </p>
          <h3 className="mt-0.5 truncate text-lg font-extrabold tracking-tight text-white">
            <Link href={href} className="transition-colors hover:text-[#FF5A1F]">
              {car.name}
            </Link>
          </h3>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2 rounded-lg border border-[#262932] bg-[#08090C] p-2.5 text-xs text-[#A6A8B0]">
          <div className="flex items-center gap-1.5">
            <Settings2 className="h-3.5 w-3.5 text-[#FF5A1F]" />
            <span className="truncate">{car.transmission}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Fuel className="h-3.5 w-3.5 text-[#FF5A1F]" />
            <span className="truncate">{car.fuelType}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Users className="h-3.5 w-3.5 text-[#FF5A1F]" />
            <span>{car.seats} Seats</span>
          </div>
        </div>

        <div className="mt-auto pt-5">
          <div className="flex items-end justify-between border-t border-[#262932] pt-4">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-widest text-[#A6A8B0]">
                Daily Rental
              </p>
              <p className="tabular-nums text-xl font-extrabold text-white">
                {formatINR(car.dailyRate)}
                <span className="text-xs font-medium text-[#A6A8B0]">
                  {" "}
                  /day
                </span>
              </p>
            </div>
            <Link
              href={href}
              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold transition-colors ${
                isBooked || isMaintenance
                  ? "border border-[#262932] bg-[#08090C] text-[#A6A8B0] hover:border-[#FF5A1F] hover:text-white"
                  : "bg-[#FF5A1F] text-white hover:bg-[#FF6E3A]"
              }`}
            >
              {isBooked ? "View Dates" : "Details"}
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
