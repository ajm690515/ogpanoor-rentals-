import Link from "next/link";
import {
  ArrowRight,
  CalendarCheck2,
  CarFront,
  CheckCircle2,
  KeyRound,
} from "lucide-react";
import type { Car } from "@/types/domain";
import { formatINR } from "@/lib/utils/format";

function MiniCarGrid({
  cars,
  emptyMessage,
}: {
  cars: Car[];
  emptyMessage: string;
}) {
  if (cars.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-white/15 bg-[#0A0D14]/60 px-5 py-8 text-center text-xs text-neutral-400">
        {emptyMessage}
      </div>
    );
  }

  return (
    <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
      {cars.map((car) => (
        <Link
          key={car.id}
          href={`/cars/${car.slug}`}
          className="group flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#0A0D14] shadow-lg transition hover:border-[#1558C9] active:scale-[0.99]"
        >
          <div className="relative aspect-[16/10] overflow-hidden bg-[#05070C]">
            {car.primaryImageUrl ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={car.primaryImageUrl}
                alt={car.name}
                loading="lazy"
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 text-neutral-500">
                <CarFront className="h-9 w-9 text-[#1558C9]/55" />
                <span className="text-[10px] text-neutral-400">
                  Photo pending
                </span>
              </div>
            )}
            <span className="absolute left-2.5 top-2.5 rounded-full border border-white/15 bg-[#030407]/80 px-2.5 py-0.5 text-[10px] font-semibold text-white backdrop-blur-sm">
              {car.seats} Seater
            </span>
            <span className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-full border border-[#D4FF24]/35 bg-[#030407]/80 px-2 py-0.5 text-[10px] font-bold text-[#D4FF24] backdrop-blur-sm">
              <span className="h-1.5 w-1.5 rounded-full bg-[#D4FF24]" />
              Open
            </span>
          </div>

          <div className="flex items-center justify-between gap-2 p-3.5">
            <div className="min-w-0">
              <h3 className="truncate text-sm font-bold text-white group-hover:text-blue-300">
                {car.name}
              </h3>
              <p className="truncate text-[11px] text-neutral-400">
                {car.model}
              </p>
            </div>
            <div className="shrink-0 text-right">
              <p className="tabular-nums text-base font-bold text-white">
                {formatINR(car.dailyRate)}
              </p>
              <p className="text-[10px] text-neutral-400">/day</p>
            </div>
          </div>
        </Link>
      ))}
    </div>
  );
}

export function AvailabilityCarSections({
  availableNow,
  notCurrentlyRented,
  availableToday,
}: {
  availableNow: Car[];
  notCurrentlyRented: Car[];
  availableToday: Car[];
}) {
  const sections = [
    {
      id: "available-now",
      icon: CheckCircle2,
      title: "Available Now",
      subtitle:
        "Live fleet vehicles ready to book right now (excludes maintenance, inactive, and active bookings).",
      cars: availableNow,
      emptyMessage:
        "No cars are immediately available right now. Check individual car calendars for upcoming open dates.",
    },
    {
      id: "not-currently-rented",
      icon: KeyRound,
      title: "Not Currently Rented",
      subtitle:
        "Active fleet cars that are not currently out on another confirmed booking.",
      cars: notCurrentlyRented,
      emptyMessage: "All active fleet vehicles are currently rented out.",
    },
    {
      id: "available-today",
      icon: CalendarCheck2,
      title: "Available Today",
      subtitle: "Vehicles free for pickup today with no conflicting bookings.",
      cars: availableToday,
      emptyMessage:
        "All vehicles are booked for today. Tap any car to check tomorrow and future dates.",
    },
  ];

  return (
    <div className="mx-auto max-w-5xl space-y-12 px-4 py-10 sm:px-6 sm:py-14">
      {sections.map((sec) => {
        const Icon = sec.icon;
        return (
          <section key={sec.id} id={sec.id} className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-2 border-b border-white/10 pb-3">
              <div>
                <h2 className="flex items-center gap-2 text-xl font-bold tracking-tight text-white sm:text-2xl">
                  <Icon className="h-5 w-5 text-[#D4FF24]" />
                  {sec.title}
                  <span className="rounded-full border border-[#D4FF24]/35 bg-[#D4FF24]/10 px-2.5 py-0.5 text-xs font-bold text-[#D4FF24]">
                    {sec.cars.length}
                  </span>
                </h2>
                <p className="mt-1 text-xs text-neutral-400">{sec.subtitle}</p>
              </div>
              <Link
                href="/cars"
                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-400 transition hover:text-blue-300"
              >
                All Cars
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <MiniCarGrid cars={sec.cars} emptyMessage={sec.emptyMessage} />
          </section>
        );
      })}
    </div>
  );
}
