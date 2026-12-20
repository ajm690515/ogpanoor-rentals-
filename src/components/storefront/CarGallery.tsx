"use client";

import { useRef, useState } from "react";
import { CarFront, ChevronLeft, ChevronRight } from "lucide-react";
import type { Car } from "@/types/domain";
import { cn } from "@/lib/utils/cn";

export function CarGallery({ car }: { car: Car }) {
  const images = car.images ?? [];
  const [selectedIndex, setSelectedIndex] = useState(0);
  const touchStartX = useRef<number | null>(null);

  if (images.length === 0) {
    return (
      <div className="flex aspect-[16/10] flex-col items-center justify-center gap-2 rounded-3xl border border-white/10 bg-gradient-to-br from-[#0F172A] via-[#0A0D14] to-[#030407] text-neutral-500">
        <CarFront className="h-14 w-14 text-[#1558C9]/65" />
        <p className="text-xs font-medium text-neutral-400">
          Real vehicle photos awaiting admin upload
        </p>
      </div>
    );
  }

  const activeImage = images[selectedIndex] ?? images[0];

  function prev() {
    setSelectedIndex((i) => (i - 1 + images.length) % images.length);
  }

  function next() {
    setSelectedIndex((i) => (i + 1) % images.length);
  }

  function onTouchStart(e: React.TouchEvent) {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  }

  function onTouchEnd(e: React.TouchEvent) {
    const start = touchStartX.current;
    const end = e.changedTouches[0]?.clientX ?? null;
    touchStartX.current = null;
    if (start !== null && end !== null && images.length > 1) {
      const dx = end - start;
      if (dx > 40) prev();
      else if (dx < -40) next();
    }
  }

  return (
    <div className="space-y-3">
      <div
        className="relative overflow-hidden rounded-3xl border border-white/10 bg-[#05070C] shadow-2xl"
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={activeImage.publicUrl}
          alt={activeImage.altText || car.name}
          className="aspect-[16/10] w-full object-cover"
        />

        {images.length > 1 && (
          <>
            <button
              type="button"
              onClick={prev}
              aria-label="Previous photo"
              className="absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-[#030407]/70 text-white backdrop-blur-sm transition hover:border-[#1558C9] hover:bg-[#1558C9]"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={next}
              aria-label="Next photo"
              className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-[#030407]/70 text-white backdrop-blur-sm transition hover:border-[#1558C9] hover:bg-[#1558C9]"
            >
              <ChevronRight className="h-5 w-5" />
            </button>

            <span className="absolute bottom-3 left-3 rounded-full bg-[#030407]/80 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-sm">
              {selectedIndex + 1} / {images.length}
            </span>
          </>
        )}

        <span className="absolute bottom-3 right-3 rounded-lg border border-white/15 bg-[#030407]/85 px-2.5 py-1 font-mono text-[11px] font-semibold tracking-wider text-[#D4FF24] backdrop-blur-sm">
          {car.plateNumber}
        </span>
      </div>

      {images.length > 1 && (
        <div className="grid grid-cols-4 gap-2 sm:grid-cols-5">
          {images.map((img, index) => (
            <button
              key={img.id}
              type="button"
              onClick={() => setSelectedIndex(index)}
              className={cn(
                "overflow-hidden rounded-xl border-2 bg-[#05070C] transition",
                index === selectedIndex
                  ? "border-[#1558C9] ring-2 ring-[#1558C9]/30"
                  : "border-white/10 opacity-65 hover:opacity-100"
              )}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={img.publicUrl}
                alt={img.altText || `${car.name} photo ${index + 1}`}
                loading="lazy"
                className="aspect-[16/10] w-full object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
