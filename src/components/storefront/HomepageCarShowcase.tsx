"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import type { Car } from "@/types/domain";
import { formatINR } from "@/lib/utils/format";
import { CarVisual } from "@/components/ui/CarVisual";
import { CarStatusBadge } from "@/components/ui/StatusBadge";

const SCROLL_SPEED_PX_PER_SEC = 42;
const INTERACTION_RESUME_DELAY_MS = 2800;

export function HomepageCarShowcase({ cars }: { cars: Car[] }) {
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);

  const [isUserPaused, setIsUserPaused] = useState(false);
  const [isInteracting, setIsInteracting] = useState(false);
  const [isPointerDown, setIsPointerDown] = useState(false);
  const resumeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dragStartRef = useRef<{ x: number; scrollLeft: number; moved: boolean } | null>(null);
  const suppressClickRef = useRef(false);

  const shouldLoop = cars.length >= 2;
  const displayCars = shouldLoop ? [...cars, ...cars] : cars;

  // Respect prefers-reduced-motion
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (mq.matches) setIsUserPaused(true);
    const onChange = (e: MediaQueryListEvent) => setIsUserPaused(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  // Clear pending timer on unmount
  useEffect(() => {
    return () => {
      if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current);
    };
  }, []);

  function pauseTemporarily() {
    setIsInteracting(true);
    if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current);
    resumeTimerRef.current = setTimeout(() => {
      setIsInteracting(false);
    }, INTERACTION_RESUME_DELAY_MS);
  }

  // Smooth continuous auto-scroll loop
  useEffect(() => {
    if (!shouldLoop || isUserPaused || isInteracting || isPointerDown) return;

    let rafId = 0;
    let lastTime = performance.now();

    const step = (now: number) => {
      const el = scrollerRef.current;
      const track = trackRef.current;
      if (el && track) {
        const dt = Math.min((now - lastTime) / 1000, 0.05);
        lastTime = now;

        const halfWidth = track.scrollWidth / 2;
        if (halfWidth > 0) {
          el.scrollLeft += SCROLL_SPEED_PX_PER_SEC * dt;
          if (el.scrollLeft >= halfWidth) {
            el.scrollLeft -= halfWidth;
          }
        }
      }
      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [shouldLoop, isUserPaused, isInteracting, isPointerDown]);

  function scrollByCard(direction: -1 | 1) {
    const el = scrollerRef.current;
    const track = trackRef.current;
    if (!el) return;

    pauseTemporarily();

    const cardWidth = 340;
    if (shouldLoop && track) {
      const halfWidth = track.scrollWidth / 2;
      if (direction === -1 && el.scrollLeft < cardWidth) {
        el.scrollLeft += halfWidth;
      } else if (direction === 1 && el.scrollLeft > halfWidth) {
        el.scrollLeft -= halfWidth;
      }
    }

    el.scrollBy({
      left: direction * cardWidth,
      behavior: "smooth",
    });
  }

  function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    // Only handle mouse drag here; touch uses native smooth swipe
    if (e.pointerType !== "mouse") return;
    const el = scrollerRef.current;
    if (!el) return;
    setIsPointerDown(true);
    dragStartRef.current = {
      x: e.clientX,
      scrollLeft: el.scrollLeft,
      moved: false,
    };
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (e.pointerType !== "mouse" || !dragStartRef.current) return;
    const el = scrollerRef.current;
    if (!el) return;
    const dx = e.clientX - dragStartRef.current.x;
    if (Math.abs(dx) > 6) {
      dragStartRef.current.moved = true;
    }
    el.scrollLeft = dragStartRef.current.scrollLeft - dx;
  }

  function handlePointerUp(e: React.PointerEvent<HTMLDivElement>) {
    if (e.pointerType !== "mouse") return;
    if (dragStartRef.current?.moved) {
      suppressClickRef.current = true;
      setTimeout(() => {
        suppressClickRef.current = false;
      }, 80);
    }
    dragStartRef.current = null;
    setIsPointerDown(false);
    pauseTemporarily();
  }

  if (cars.length === 0) {
    return (
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-dashed border-white/15 bg-neutral-900/50 px-6 py-14 text-center text-sm text-neutral-400">
          Our fleet showcase is being updated. Published vehicles added by the
          administrator will appear here automatically.
        </div>
      </div>
    );
  }

  return (
    <div
      className="relative"
      onMouseEnter={() => {
        if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current);
        setIsInteracting(true);
      }}
      onMouseLeave={() => {
        dragStartRef.current = null;
        setIsPointerDown(false);
        setIsInteracting(false);
      }}
      onFocusCapture={() => setIsInteracting(true)}
      onBlurCapture={() => setIsInteracting(false)}
    >
      {/* Controls bar */}
      <div className="mx-auto mb-6 flex max-w-7xl flex-col justify-between gap-4 px-4 sm:flex-row sm:items-end sm:px-6 lg:px-8">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-400">
            Featured Fleet Showcase
          </p>
          <h2 className="mt-1 text-3xl font-bold tracking-tight text-white">
            Explore our cars in motion
          </h2>
          <p className="mt-1 text-xs text-neutral-400">
            Hover, swipe, or use arrows to browse · Tap any car for KM pricing
            &amp; availability calendar
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {shouldLoop && (
            <button
              type="button"
              onClick={() => setIsUserPaused((p) => !p)}
              className="inline-flex h-10 items-center gap-1.5 rounded-full border border-white/15 bg-neutral-900 px-3.5 text-xs font-semibold text-neutral-200 transition hover:border-amber-400/50 hover:text-white"
              aria-label={isUserPaused ? "Resume auto-scroll" : "Pause auto-scroll"}
            >
              {isUserPaused ? (
                <>
                  <Play className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                  Play
                </>
              ) : (
                <>
                  <Pause className="h-3.5 w-3.5 text-amber-400" />
                  Pause
                </>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={() => scrollByCard(-1)}
            aria-label="Scroll cars left"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-neutral-900 text-white transition hover:border-amber-400 hover:text-amber-300"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>

          <button
            type="button"
            onClick={() => scrollByCard(1)}
            aria-label="Scroll cars right"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-neutral-900 text-white transition hover:border-amber-400 hover:text-amber-300"
          >
            <ChevronRight className="h-5 w-5" />
          </button>

          <Link
            href="/cars"
            className="ml-1 inline-flex h-10 items-center gap-1.5 rounded-full bg-amber-400 px-4 text-xs font-semibold text-neutral-950 transition hover:bg-amber-300"
          >
            View All ({cars.length})
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* Edge gradient fade masks on desktop */}
      <div className="relative">
        <div className="pointer-events-none absolute inset-y-0 left-0 z-10 hidden w-20 bg-gradient-to-r from-black to-transparent md:block" />
        <div className="pointer-events-none absolute inset-y-0 right-0 z-10 hidden w-20 bg-gradient-to-l from-black to-transparent md:block" />

        <div
          ref={scrollerRef}
          onTouchStart={() => {
            if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current);
            setIsInteracting(true);
          }}
          onTouchEnd={pauseTemporarily}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="no-scrollbar overflow-x-auto px-4 pb-4 pt-1 select-none sm:px-6 lg:px-8 cursor-grab active:cursor-grabbing"
          style={{ WebkitOverflowScrolling: "touch" }}
        >
          <div ref={trackRef} className="flex w-max gap-5 pr-5">
            {displayCars.map((car, index) => {
              const isDuplicate = shouldLoop && index >= cars.length;
              return (
                <Link
                  key={`${car.id}-${index}`}
                  href={`/cars/${car.slug}`}
                  aria-hidden={isDuplicate ? true : undefined}
                  tabIndex={isDuplicate ? -1 : undefined}
                  onClick={(e) => {
                    if (suppressClickRef.current) {
                      e.preventDefault();
                    }
                  }}
                  draggable={false}
                  className="group flex w-[82vw] max-w-[320px] shrink-0 flex-col overflow-hidden rounded-2xl border border-white/10 bg-neutral-900 shadow-xl transition-all duration-300 hover:-translate-y-1 hover:border-amber-400/60 sm:w-[320px] lg:w-[340px]"
                >
                  <div className="relative aspect-[16/10] overflow-hidden bg-neutral-950">
                    {car.primaryImageUrl ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={car.primaryImageUrl}
                        alt={car.name}
                        draggable={false}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <CarVisual
                        car={car}
                        className="h-full w-full p-5 transition-transform duration-500 group-hover:scale-105"
                      />
                    )}
                    <div className="absolute right-3 top-3">
                      <CarStatusBadge status={car.status} />
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col p-5">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-400">
                      {car.model} · {car.seats} Seater
                    </p>
                    <h3 className="mt-0.5 truncate text-lg font-bold tracking-tight text-white transition-colors group-hover:text-amber-300">
                      {car.name}
                    </h3>

                    <div className="mt-4 flex items-end justify-between border-t border-white/10 pt-3.5">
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
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-400 px-3 py-1.5 text-xs font-semibold text-neutral-950 transition group-hover:bg-amber-300">
                        Details
                        <ArrowRight className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
