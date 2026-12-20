"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Fuel,
  Settings2,
  Users,
} from "lucide-react";
import type { Car } from "@/types/domain";
import { formatINR } from "@/lib/utils/format";
import { CarVisual } from "@/components/ui/CarVisual";
import { cn } from "@/lib/utils/cn";

export function HeroCarCarousel({ cars }: { cars: Car[] }) {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);

  const count = cars.length;

  useEffect(() => {
    if (count <= 1 || paused) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (mq.matches) return;

    const timer = setInterval(() => {
      setActive((prev) => (prev + 1) % count);
    }, 4500);
    return () => clearInterval(timer);
  }, [count, paused]);

  if (count === 0) {
    return (
      <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-neutral-900/70 p-10 text-center">
        <p className="text-sm text-neutral-400">
          Our fleet showcase is being updated. Check back soon.
        </p>
      </div>
    );
  }

  const current = cars[active % count];

  function prev() {
    setActive((i) => (i - 1 + count) % count);
  }

  function next() {
    setActive((i) => (i + 1) % count);
  }

  function onTouchStart(e: React.TouchEvent) {
    touchStartX.current = e.touches[0]?.clientX ?? null;
    setPaused(true);
  }

  function onTouchEnd(e: React.TouchEvent) {
    const start = touchStartX.current;
    const end = e.changedTouches[0]?.clientX ?? null;
    touchStartX.current = null;
    if (start !== null && end !== null) {
      const dx = end - start;
      if (dx > 45) prev();
      else if (dx < -45) next();
    }
    setTimeout(() => setPaused(false), 3000);
  }

  return (
    <div
      className="relative"
      style={{ perspective: "1200px" }}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
    >
      {/* Subtle champagne gold ambient glow */}
      <div className="pointer-events-none absolute -inset-4 rounded-[2rem] bg-gradient-to-tr from-amber-500/20 via-transparent to-amber-300/10 blur-3xl" />

      <div
        className="relative overflow-hidden rounded-3xl border border-white/15 bg-neutral-900 shadow-2xl transition-transform duration-500 hover:[transform:rotateY(-2deg)_rotateX(1deg)]"
        style={{ transformStyle: "preserve-3d" }}
      >
        <Link href={`/cars/${current.slug}`} className="group block">
          <div className="relative aspect-[16/10] w-full overflow-hidden bg-neutral-950">
            {current.primaryImageUrl ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                key={current.id}
                src={current.primaryImageUrl}
                alt={current.name}
                className="h-full w-full object-cover transition-all duration-700 group-hover:scale-105"
              />
            ) : (
              <CarVisual
                car={current}
                className="h-full w-full p-8 transition-transform duration-700 group-hover:scale-105"
              />
            )}

            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />

            <div className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full border border-amber-400/40 bg-black/60 px-3 py-1 text-[11px] font-semibold tracking-wide text-amber-300 backdrop-blur-md">
              {current.seats} Seater · {current.category}
            </div>

            <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-amber-400">
                {current.model}
              </p>
              <div className="mt-1 flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
                    {current.name}
                  </h2>
                  <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-neutral-300">
                    <span className="inline-flex items-center gap-1">
                      <Users className="h-3.5 w-3.5 text-amber-400" />
                      {current.seats} Seats
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Settings2 className="h-3.5 w-3.5 text-amber-400" />
                      {current.transmission}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Fuel className="h-3.5 w-3.5 text-amber-400" />
                      {current.fuelType}
                    </span>
                  </div>
                </div>

                <div className="text-right">
                  <p className="text-[10px] font-semibold uppercase tracking-widest text-neutral-400">
                    From
                  </p>
                  <p className="tabular-nums text-2xl font-bold text-amber-300">
                    {formatINR(current.dailyRate)}
                    <span className="text-xs font-medium text-neutral-300">
                      {" "}
                      /day
                    </span>
                  </p>
                </div>
              </div>
            </div>
          </div>
        </Link>

        {/* Footer controls */}
        <div className="flex items-center justify-between border-t border-white/10 bg-neutral-950/90 px-4 py-3">
          <div className="flex items-center gap-1.5">
            {cars.map((car, idx) => (
              <button
                key={car.id}
                type="button"
                onClick={() => setActive(idx)}
                aria-label={`View ${car.name}`}
                className={cn(
                  "h-1.5 rounded-full transition-all",
                  idx === active % count
                    ? "w-7 bg-amber-400"
                    : "w-2 bg-white/25 hover:bg-white/50"
                )}
              />
            ))}
          </div>

          <div className="flex items-center gap-2">
            {count > 1 && (
              <>
                <button
                  type="button"
                  onClick={prev}
                  aria-label="Previous car"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/5 text-white transition hover:border-amber-400/60 hover:text-amber-300"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={next}
                  aria-label="Next car"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/5 text-white transition hover:border-amber-400/60 hover:text-amber-300"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </>
            )}
            <Link
              href={`/cars/${current.slug}`}
              className="ml-1 inline-flex items-center gap-1 rounded-full bg-amber-400 px-3.5 py-1.5 text-xs font-semibold text-neutral-950 transition hover:bg-amber-300"
            >
              View Car
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
