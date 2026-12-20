"use client";

import { useEffect, useState } from "react";
import { CarFront, X } from "lucide-react";
import { cn } from "@/lib/utils/cn";

const SPLASH_DURATION_MS = 2800; // Under 5 seconds
const SPLASH_FADE_MS = 600;
const SESSION_KEY = "ogpanoor_splash_seen_v2";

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
        "fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#030407] px-6 text-white transition-all duration-500 ease-out",
        phase === "fading"
          ? "pointer-events-none scale-105 opacity-0"
          : "opacity-100"
      )}
    >
      {/* Subtle Primary Blue ambient glow */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_42%,rgba(21,88,201,0.32),transparent_58%)]" />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_52%_40%,rgba(212,255,36,0.08),transparent_36%)]" />

      {/* Skip Button */}
      {phase === "visible" && (
        <button
          type="button"
          onClick={handleSkip}
          className="absolute right-4 top-4 inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-white/15 bg-[#0A0D14]/80 px-4 text-xs font-semibold tracking-wide text-neutral-200 backdrop-blur-md transition hover:border-[#1558C9] hover:text-white sm:right-6 sm:top-6"
        >
          Skip
          <X className="h-3.5 w-3.5" />
        </button>
      )}

      {/* Centered Logo Lockup */}
      <div className="relative flex flex-col items-center text-center">
        <div className="animate-splash-emblem relative flex h-24 w-24 items-center justify-center overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#1558C9] via-[#1249A8] to-[#0A2B66] text-[#D4FF24] shadow-[0_0_70px_rgba(21,88,201,0.55)] ring-1 ring-white/20 sm:h-28 sm:w-28">
          <CarFront className="relative z-10 h-12 w-12 sm:h-14 sm:w-14" />
          <span className="animate-splash-sheen pointer-events-none absolute inset-y-0 left-0 w-10 bg-white/30 blur-sm" />
        </div>

        <h1 className="animate-splash-wordmark mt-7 text-3xl font-extrabold uppercase tracking-[0.22em] text-white sm:text-5xl">
          OGPANOOR
        </h1>

        <p className="animate-splash-subtitle mt-2 text-xs font-semibold uppercase tracking-[0.52em] text-[#D4FF24] sm:text-sm">
          RENTALS
        </p>

        {/* Blue → Lime Sporty Progress Line */}
        <div className="mt-8 h-0.5 w-44 overflow-hidden rounded-full bg-white/10 sm:w-56">
          <div className="animate-splash-progress h-full w-full rounded-full bg-gradient-to-r from-[#1558C9] via-[#3A7DF0] to-[#D4FF24]" />
        </div>
      </div>
    </div>
  );
}
