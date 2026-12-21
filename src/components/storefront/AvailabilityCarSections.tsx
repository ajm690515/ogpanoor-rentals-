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
      <div className="rounded-xl border border-dashed border-[#262932] bg-[#15171D] px-5 py-8 text-center text-xs text-[#A6A8B0]">
        {emptyMessage}
      </div>
    );
  }

  return (
    <div className="no-scrollbar flex snap-x snap-mandatory gap-3.5 overflow-x-auto pb-2 sm:grid sm:grid-cols-2 sm:overflow-visible sm:pb-0 lg:grid-cols-3">
      {cars.map((car) => (
        <Link
          key={car.id}
          href={`/cars/${car.slug}`}
          className="group flex w-[80vw] max-w-[320px] shrink-0 snap-start flex-col overflow-hidden rounded-xl border border-[#262932] bg-[#15171D] transition-colors hover:border-[#FF5A1F] sm:w-auto sm:max-w-none"
        >
          <div className="relative aspect-[16/10] overflow-hidden bg-[#08090C]">
            {car.primaryImageUrl ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={car.primaryImageUrl}
                alt={car.name}
                loading="lazy"
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
              />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 text-[#A6A8B0]">
                <CarFront className="h-9 w-9 text-[#262932]" />
                <span className="text-[10px]">Photo pending</span>
              </div>
            )}
            <span className="absolute left-2.5 top-2.5 rounded-md border border-[#262932] bg-[#08090C]/85 px-2 py-0.5 text-[10px] font-semibold text-white backdrop-blur-sm">
              {car.seats} Seater
            </span>
            <span className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-md border border-[#D4FF24]/30 bg-[#08090C]/85 px-2 py-0.5 text-[10px] font-bold uppercase text-[#D4FF24] backdrop-blur-sm">
              <span className="h-1.5 w-1.5 rounded-full bg-[#D4FF24]" />
              Open
            </span>
          </div>

          <div className="flex items-center justify-between gap-2 p-3.5">
            <div className="min-w-0">
              <h3 className="truncate text-sm font-bold text-white transition-colors group-hover:text-[#FF5A1F]">
                {car.name}
              </h3>
              <p className="truncate text-[11px] text-[#A6A8B0]">
                {car.model}
              </p>
            </div>
            <div className="shrink-0 text-right">
              <p className="tabular-nums text-base font-extrabold text-white">
                {formatINR(car.dailyRate)}
              </p>
              <p className="text-[10px] text-[#A6A8B0]">/day</p>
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
        "Ready to book immediately (excludes maintenance, inactive, and active bookings).",
      cars: availableNow,
      emptyMessage:
        "No cars are immediately available right now. Check individual calendars for upcoming dates.",
    },
    {
      id: "not-currently-rented",
      icon: KeyRound,
      title: "Not Currently Rented",
      subtitle:
        "Active fleet cars not currently out on another confirmed booking.",
      cars: notCurrentlyRented,
      emptyMessage: "All active fleet vehicles are currently rented out.",
    },
    {
      id: "available-today",
      icon: CalendarCheck2,
      title: "Available Today",
      subtitle: "Vehicles open for pickup today with no conflicting bookings.",
      cars: availableToday,
      emptyMessage:
        "All vehicles are booked for today. Tap any car to check upcoming dates.",
    },
  ];

  return (
    <div className="mx-auto max-w-5xl space-y-12 px-4 py-12 sm:px-6 sm:py-16">
      {sections.map((sec) => {
        const Icon = sec.icon;
        return (
          <section key={sec.id} id={sec.id} className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-2 border-b border-[#262932] pb-3.5">
              <div>
                <h2 className="flex items-center gap-2 text-xl font-extrabold tracking-tight text-white sm:text-2xl">
                  <Icon className="h-5 w-5 text-[#FF5A1F]" />
                  {sec.title}
                  <span className="rounded-md border border-[#D4FF24]/30 bg-[#D4FF24]/10 px-2 py-0.5 text-xs font-bold text-[#D4FF24]">
                    {sec.cars.length}
                  </span>
                </h2>
                <p className="mt-1 text-xs text-[#A6A8B0]">{sec.subtitle}</p>
              </div>
              <Link
                href="/cars"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#FF5A1F] transition hover:text-[#FF6E3A]"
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
