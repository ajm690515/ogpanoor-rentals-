"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, CarFront, Users } from "lucide-react";
import type { Car } from "@/types/domain";
import { formatINR } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";

function ShowcaseRevealCard({ car, index }: { car: Car; index: number }) {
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
      { threshold: 0.12 }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [index]);

  return (
    <Link
      ref={ref}
      href={`/cars/${car.slug}`}
      className={cn(
        "group block overflow-hidden rounded-2xl border border-[#262932] bg-[#15171D] transition-all duration-700 ease-out hover:border-[#FF5A1F] active:scale-[0.995]",
        visible
          ? "translate-y-0 opacity-100"
          : "translate-y-8 opacity-0"
      )}
    >
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#08090C] sm:aspect-[16/9]">
        {car.primaryImageUrl ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={car.primaryImageUrl}
            alt={car.name}
            loading={index === 0 ? "eager" : "lazy"}
            className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-[#111318] text-[#A6A8B0]">
            <CarFront className="h-12 w-12 text-[#262932]" />
            <span className="text-[11px] font-medium tracking-wide">
              Real vehicle photo awaiting upload
            </span>
          </div>
        )}

        {/* Cinematic subtle bottom scrim for legibility */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-[#08090C]/95 via-[#08090C]/45 to-transparent" />

        {/* Top badges */}
        <span className="absolute left-3.5 top-3.5 inline-flex items-center gap-1.5 rounded-md border border-[#262932] bg-[#08090C]/85 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-sm">
          <Users className="h-3 w-3 text-[#FF5A1F]" />
          {car.seats} Seater
        </span>

        <span className="absolute right-3.5 top-3.5 inline-flex items-center gap-1.5 rounded-md border border-[#D4FF24]/30 bg-[#08090C]/85 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#D4FF24] backdrop-blur-sm">
          <span className="h-1.5 w-1.5 rounded-full bg-[#D4FF24]" />
          Available
        </span>

        {/* Bottom Info */}
        <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-4 sm:p-6">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#A6A8B0]">
              {car.brand} · {car.model}
            </p>
            <h2 className="mt-0.5 truncate text-xl font-extrabold tracking-tight text-white sm:text-3xl">
              {car.name}
            </h2>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            <div className="text-right">
              <p className="text-[10px] font-medium uppercase tracking-widest text-[#A6A8B0]">
                Per Day
              </p>
              <p className="tabular-nums text-xl font-extrabold text-white sm:text-2xl">
                {formatINR(car.dailyRate)}
              </p>
            </div>
            <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-[#FF5A1F] text-white transition-colors duration-200 group-hover:bg-[#FF6E3A]">
              <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-0.5" />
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
      <div className="rounded-2xl border border-dashed border-[#262932] bg-[#15171D] px-6 py-16 text-center">
        <CarFront className="mx-auto h-10 w-10 text-[#A6A8B0]/50" />
        <p className="mt-3 text-base font-semibold text-white">
          No vehicles available right now
        </p>
        <p className="mt-1 text-xs text-[#A6A8B0]">
          All fleet vehicles may currently be booked or under maintenance.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5 sm:space-y-6">
      {cars.map((car, idx) => (
        <ShowcaseRevealCard key={car.id} car={car} index={idx} />
      ))}
    </div>
  );
}
