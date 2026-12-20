"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, CarFront, Users } from "lucide-react";
import type { Car } from "@/types/domain";
import { formatINR } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";

function ShowcaseRevealCard({
  car,
  index,
}: {
  car: Car;
  index: number;
}) {
  const ref = useRef<HTMLAnchorElement | null>(null);
  const [visible, setVisible] = useState(index === 0);

  useEffect(() => {
    if (index === 0) return;
    const node = ref.current;
    if (!node) return;

    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (mq.matches) {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.14 }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [index]);

  return (
    <Link
      ref={ref}
      href={`/cars/${car.slug}`}
      className={cn(
        "group relative block overflow-hidden rounded-[1.75rem] border border-white/10 bg-[#0A0D14] shadow-[0_20px_50px_rgba(0,0,0,0.65)] transition-all duration-700 ease-out hover:border-[#1558C9]/80 active:scale-[0.99]",
        visible
          ? "translate-y-0 scale-100 opacity-100"
          : "translate-y-8 scale-[0.97] opacity-0"
      )}
    >
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#05070C] sm:aspect-[16/9]">
        {car.primaryImageUrl ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={car.primaryImageUrl}
            alt={car.name}
            loading={index === 0 ? "eager" : "lazy"}
            className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#0F172A] via-[#0A0D14] to-[#030407] text-neutral-500">
            <CarFront className="h-12 w-12 text-[#1558C9]/70" />
            <span className="text-[11px] font-medium tracking-wide text-neutral-400">
              Photo awaiting upload
            </span>
          </div>
        )}

        {/* Sporty dark bottom gradient */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#030407] via-[#030407]/30 to-transparent" />

        {/* Availability pill (Neon Lime accent) */}
        <span className="absolute right-3.5 top-3.5 inline-flex items-center gap-1.5 rounded-full border border-[#D4FF24]/40 bg-[#030407]/75 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[#D4FF24] backdrop-blur-md">
          <span className="h-1.5 w-1.5 rounded-full bg-[#D4FF24]" />
          Available
        </span>

        {/* Seating pill */}
        <span className="absolute left-3.5 top-3.5 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#030407]/75 px-3 py-1 text-[11px] font-semibold tracking-wide text-white backdrop-blur-md">
          <Users className="h-3 w-3 text-[#1558C9]" />
          {car.seats} Seater
        </span>

        {/* Bottom Info Overlay */}
        <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-4 sm:p-6">
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-neutral-300">
              {car.model}
            </p>
            <h2 className="mt-0.5 truncate text-xl font-bold tracking-tight text-white sm:text-3xl">
              {car.name}
            </h2>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            <div className="text-right">
              <p className="text-[10px] font-medium uppercase tracking-widest text-neutral-400">
                Per Day
              </p>
              <p className="tabular-nums text-xl font-extrabold text-white sm:text-2xl">
                {formatINR(car.dailyRate)}
              </p>
            </div>
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#1558C9] text-white shadow-[0_0_24px_rgba(21,88,201,0.55)] transition-all duration-300 group-hover:translate-x-1 group-hover:bg-[#1C66E0]">
              <ArrowRight className="h-5 w-5" />
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}

export function MobileCarShowcase({ cars }: { cars: Car[] }) {
  if (cars.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed border-white/15 bg-[#0A0D14] px-6 py-14 text-center">
        <CarFront className="mx-auto h-10 w-10 text-[#1558C9]/70" />
        <p className="mt-3 text-base font-semibold text-white">
          No vehicles available right now
        </p>
        <p className="mt-1 text-xs text-neutral-400">
          All vehicles may be booked or under maintenance. Please check back
          shortly or contact our desk.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4 sm:space-y-5">
      {cars.map((car, idx) => (
        <ShowcaseRevealCard key={car.id} car={car} index={idx} />
      ))}
    </div>
  );
}
