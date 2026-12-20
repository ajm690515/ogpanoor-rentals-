import Link from "next/link";
import { ArrowRight, CarFront, Fuel, Settings2, Users } from "lucide-react";
import type { Car } from "@/types/domain";
import { formatINR } from "@/lib/utils/format";

export function CarCard({
  car,
  queryString = "",
}: {
  car: Car;
  queryString?: string;
}) {
  const href = queryString
    ? `/cars/${car.slug}?${queryString}`
    : `/cars/${car.slug}`;

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#0A0D14] shadow-xl transition-all duration-300 hover:-translate-y-1 hover:border-[#1558C9] hover:shadow-[0_12px_32px_rgba(21,88,201,0.18)]">
      <Link href={href} className="block overflow-hidden bg-[#05070C]">
        {car.primaryImageUrl ? (
          <div className="relative aspect-[16/10] overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={car.primaryImageUrl}
              alt={car.name}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
            <span className="absolute left-3.5 top-3.5 rounded-full border border-white/15 bg-[#030407]/75 px-2.5 py-1 text-[11px] font-medium tracking-wide text-white backdrop-blur-sm">
              {car.year} · {car.seats} Seater
            </span>
            {car.status === "available" && (
              <span className="absolute right-3.5 top-3.5 inline-flex items-center gap-1 rounded-full border border-[#D4FF24]/35 bg-[#030407]/80 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#D4FF24] backdrop-blur-sm">
                <span className="h-1.5 w-1.5 rounded-full bg-[#D4FF24]" />
                Available
              </span>
            )}
          </div>
        ) : (
          <div className="relative flex aspect-[16/10] flex-col items-center justify-center gap-1.5 bg-gradient-to-br from-[#0F172A] via-[#0A0D14] to-[#030407] text-neutral-500">
            <CarFront className="h-10 w-10 text-[#1558C9]/60" />
            <span className="text-[10px] text-neutral-400">Photo pending</span>
            {car.status === "available" && (
              <span className="absolute right-3.5 top-3.5 inline-flex items-center gap-1 rounded-full border border-[#D4FF24]/35 bg-[#030407]/80 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#D4FF24]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#D4FF24]" />
                Available
              </span>
            )}
          </div>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
            {car.model}
          </p>
          <h3 className="mt-0.5 truncate text-lg font-bold tracking-tight text-white">
            <Link href={href} className="transition-colors hover:text-blue-300">
              {car.name}
            </Link>
          </h3>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl border border-white/5 bg-[#030407] p-2.5 text-xs text-neutral-300">
          <div className="flex items-center gap-1.5">
            <Settings2 className="h-3.5 w-3.5 text-[#1558C9]" />
            <span>{car.transmission}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Fuel className="h-3.5 w-3.5 text-[#1558C9]" />
            <span>{car.fuelType}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Users className="h-3.5 w-3.5 text-[#1558C9]" />
            <span>{car.seats} Seats</span>
          </div>
        </div>

        <div className="mt-auto pt-5">
          <div className="flex items-end justify-between border-t border-white/10 pt-4">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-widest text-neutral-400">
                Daily Rental
              </p>
              <p className="tabular-nums text-xl font-bold text-white">
                {formatINR(car.dailyRate)}
                <span className="text-xs font-medium text-neutral-400">
                  {" "}
                  /day
                </span>
              </p>
            </div>
            <Link
              href={href}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#1558C9] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#1C66E0]"
            >
              Details
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
