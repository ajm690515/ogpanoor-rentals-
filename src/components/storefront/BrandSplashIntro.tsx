"use client";

import { useEffect, useState } from "react";
import { CarFront, X } from "lucide-react";
import { cn } from "@/lib/utils/cn";

const SPLASH_DURATION_MS = 2600;
const SPLASH_FADE_MS = 550;
const SESSION_KEY = "ogpanoor_splash_seen_v3";

export function BrandSplashIntro() {
  const [phase, setPhase] = useState<"checking" | "visible" | "fading" | "hidden">(
    "checking"
  );

  useEffect(() => {
    try {
      const reduced = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;
      const seen = sessionStorage.getItem(SESSION_KEY) === "1";

      if (reduced || seen) {
        setPhase("hidden");
        return;
      }

      setPhase("visible");
      sessionStorage.setItem(SESSION_KEY, "1");

      const fadeTimer = setTimeout(() => {
        setPhase("fading");
      }, SPLASH_DURATION_MS);

      const hideTimer = setTimeout(() => {
        setPhase("hidden");
      }, SPLASH_DURATION_MS + SPLASH_FADE_MS);

      return () => {
        clearTimeout(fadeTimer);
        clearTimeout(hideTimer);
      };
    } catch {
      setPhase("hidden");
    }
  }, []);

  function handleSkip() {
    setPhase("fading");
    setTimeout(() => setPhase("hidden"), 250);
  }

  if (phase === "hidden") return null;

  return (
    <div
      role="status"
      aria-label="Loading OGPANOOR RENTALS"
      className={cn(
        "fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#08090C] px-6 text-white transition-all duration-500 ease-out",
        phase === "fading"
          ? "pointer-events-none scale-[1.03] opacity-0"
          : "opacity-100"
      )}
    >
      {/* Subtle automotive top edge line */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-[#FF5A1F]" />

      {/* Skip Button */}
      {phase === "visible" && (
        <button
          type="button"
          onClick={handleSkip}
          className="absolute right-4 top-4 inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[#262932] bg-[#15171D] px-4 text-xs font-semibold tracking-wide text-[#A6A8B0] transition hover:border-[#FF5A1F] hover:text-white sm:right-6 sm:top-6"
        >
          Skip
          <X className="h-3.5 w-3.5" />
        </button>
      )}

      {/* Minimalist Automotive Emblem */}
      <div className="relative flex flex-col items-center text-center">
        <div className="animate-splash-emblem relative flex h-24 w-24 items-center justify-center overflow-hidden rounded-3xl bg-[#FF5A1F] text-white sm:h-28 sm:w-28">
          <CarFront className="relative z-10 h-12 w-12 sm:h-14 sm:w-14" />
          <span className="animate-splash-sheen pointer-events-none absolute inset-y-0 left-0 w-10 bg-white/25 blur-sm" />
        </div>

        <h1 className="animate-splash-wordmark mt-7 text-3xl font-extrabold uppercase tracking-[0.22em] text-white sm:text-5xl">
          OGPANOOR
        </h1>

        <p className="animate-splash-subtitle mt-2 text-xs font-semibold uppercase tracking-[0.52em] text-[#FF5A1F] sm:text-sm">
          RENTALS
        </p>

        {/* Crisp Progress Line */}
        <div className="mt-8 h-[2px] w-44 overflow-hidden bg-[#262932] sm:w-56">
          <div className="animate-splash-progress h-full w-full bg-[#FF5A1F]" />
        </div>
      </div>
    </div>
  );
}
