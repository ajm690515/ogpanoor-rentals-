"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const INTRO_DURATION_MS = 3000;
const SESSION_KEY = "ogpanoor_splash_seen_v5";

const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);
const easeInOutCubic = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

export function BrandSplashIntro() {
  const [phase, setPhase] = useState<"checking" | "visible" | "hidden">(
    "checking"
  );
  const [phaseLabel, setPhaseLabel] = useState("SMART KEY READY");
  const [dotColor, setDotColor] = useState("#FF5A1F");
  const [showAudioHint, setShowAudioHint] = useState(false);

  const overlayRef = useRef<HTMLDivElement | null>(null);
  const progressRef = useRef<HTMLDivElement | null>(null);
  const fobStageRef = useRef<HTMLDivElement | null>(null);
  const fobLedRef = useRef<SVGCircleElement | null>(null);
  const fobUnlockBtnRef = useRef<SVGGElement | null>(null);
  const fobUnlockBgRef = useRef<SVGRectElement | null>(null);

  const rfBeamRef = useRef<SVGLineElement | null>(null);
  const rfArc1Ref = useRef<SVGPathElement | null>(null);
  const rfArc2Ref = useRef<SVGPathElement | null>(null);
  const rfArc3Ref = useRef<SVGPathElement | null>(null);
  const rfArc4Ref = useRef<SVGPathElement | null>(null);
  const rfDot1Ref = useRef<SVGCircleElement | null>(null);
  const rfDot2Ref = useRef<SVGCircleElement | null>(null);
  const rfDot3Ref = useRef<SVGCircleElement | null>(null);

  const carHeadlightsRef = useRef<SVGGElement | null>(null);
  const carHazardsRef = useRef<SVGGElement | null>(null);
  const floorGlowWhiteRef = useRef<HTMLDivElement | null>(null);
  const floorGlowAmberRef = useRef<HTMLDivElement | null>(null);

  const unlockHudRef = useRef<HTMLDivElement | null>(null);
  const hudShackleRef = useRef<SVGPathElement | null>(null);
  const brandLockupRef = useRef<HTMLDivElement | null>(null);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);

  const ensureAudioContext = useCallback(() => {
    try {
      if (!audioCtxRef.current) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext })
            .webkitAudioContext;
        if (AudioCtx) audioCtxRef.current = new AudioCtx();
      }
      if (audioCtxRef.current && audioCtxRef.current.state === "suspended") {
        audioCtxRef.current.resume().catch(() => {});
      }
    } catch {
      // Ignore audio errors safely
    }
    return audioCtxRef.current;
  }, []);

  const playCarUnlockSfx = useCallback(() => {
    const ctx = ensureAudioContext();
    if (!ctx || ctx.state !== "running") {
      setShowAudioHint(true);
      return;
    }
    setShowAudioHint(false);

    const now = ctx.currentTime;
    const triggerChirp = (startTime: number, freq: number, peak: number) => {
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc1.type = "triangle";
      osc1.frequency.setValueAtTime(freq, startTime);
      osc1.frequency.exponentialRampToValueAtTime(freq * 1.04, startTime + 0.05);

      osc2.type = "sine";
      osc2.frequency.setValueAtTime(freq * 1.5, startTime);

      filter.type = "bandpass";
      filter.frequency.setValueAtTime(2850, startTime);
      filter.Q.setValueAtTime(3.0, startTime);

      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.linearRampToValueAtTime(peak, startTime + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.058);

      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      osc1.start(startTime);
      osc2.start(startTime);
      osc1.stop(startTime + 0.066);
      osc2.stop(startTime + 0.066);
    };

    // Subtle mechanical door-lock relay clunk
    const clunkOsc = ctx.createOscillator();
    const clunkGain = ctx.createGain();
    clunkOsc.type = "sine";
    clunkOsc.frequency.setValueAtTime(155, now + 0.005);
    clunkOsc.frequency.exponentialRampToValueAtTime(46, now + 0.055);
    clunkGain.gain.setValueAtTime(0.0001, now + 0.005);
    clunkGain.gain.linearRampToValueAtTime(0.14, now + 0.01);
    clunkGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);
    clunkOsc.connect(clunkGain);
    clunkGain.connect(ctx.destination);
    clunkOsc.start(now + 0.005);
    clunkOsc.stop(now + 0.07);

    // Double chirp synced with car double-blink
    triggerChirp(now, 2720, 0.2);
    triggerChirp(now + 0.145, 2960, 0.18);
  }, [ensureAudioContext]);

  const finishIntro = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    document.body.style.overflow = "";
    setPhase("hidden");
  }, []);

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

      sessionStorage.setItem(SESSION_KEY, "1");
      setPhase("visible");
      document.body.style.overflow = "hidden";
    } catch {
      setPhase("hidden");
    }

    return () => {
      document.body.style.overflow = "";
    };
  }, []);

  useEffect(() => {
    if (phase !== "visible") return;

    const unlockAudioOnTap = () => {
      ensureAudioContext();
      setShowAudioHint(false);
    };
    window.addEventListener("pointerdown", unlockAudioOnTap, { once: true });

    const rfArcs = [
      rfArc1Ref.current,
      rfArc2Ref.current,
      rfArc3Ref.current,
      rfArc4Ref.current,
    ];
    const rfDots = [rfDot1Ref.current, rfDot2Ref.current, rfDot3Ref.current];

    const startTime = performance.now();
    const p1End = 0.233; // 0.70s — Fob glide-in
    const p2End = 0.45; // 1.35s — Button press & RF wave
    const p3End = 0.75; // 2.25s — Double-blink, unlock SFX & brand lockup

    let currentLabel = "SMART KEY READY";
    let unlockSfxFired = false;

    const tick = (now: number) => {
      const p = clamp01((now - startTime) / INTRO_DURATION_MS);

      if (progressRef.current) {
        progressRef.current.style.width = `${(p * 100).toFixed(2)}%`;
      }

      // Phase 1: Smart key fob glides in
      if (p <= p1End) {
        if (currentLabel !== "SMART KEY READY") {
          currentLabel = "SMART KEY READY";
          setPhaseLabel(currentLabel);
          setDotColor("#FF5A1F");
        }
        const t = easeOutCubic(p / p1End);
        if (fobStageRef.current) {
          fobStageRef.current.style.opacity = clamp01(t * 1.4).toFixed(3);
          fobStageRef.current.style.transform = `translateY(${(
            (1 - t) *
            76
          ).toFixed(1)}px) scale(${(0.92 + 0.08 * t).toFixed(3)})`;
        }
      }

      // Phase 2: Unlock button press & RF waves travel upward
      if (p > p1End && p <= p2End) {
        if (currentLabel !== "TRANSMITTING RF SIGNAL") {
          currentLabel = "TRANSMITTING RF SIGNAL";
          setPhaseLabel(currentLabel);
          setDotColor("#D4FF24");
        }
        if (fobStageRef.current) {
          fobStageRef.current.style.opacity = "1";
          fobStageRef.current.style.transform = "translateY(0px) scale(1)";
        }

        const localP = (p - p1End) / (p2End - p1End);
        const pressCurve =
          localP < 0.35 ? Math.sin((localP / 0.35) * Math.PI) : 0;

        fobUnlockBtnRef.current?.setAttribute(
          "transform",
          `translate(0, ${(pressCurve * 2.5).toFixed(2)})`
        );
        fobUnlockBgRef.current?.setAttribute(
          "stroke",
          pressCurve > 0.2 ? "#D4FF24" : "#64748B"
        );
        fobLedRef.current?.setAttribute(
          "fill",
          localP < 0.75 ? "#D4FF24" : "#334155"
        );
        rfBeamRef.current?.setAttribute(
          "stroke-opacity",
          (Math.sin(localP * Math.PI) * 0.35).toFixed(2)
        );

        rfArcs.forEach((arc, i) => {
          if (!arc) return;
          const delay = i * 0.14;
          const ap = clamp01((localP - delay) / (1 - delay));
          const travelY = -ap * 96;
          const scale = 0.75 + ap * 0.52;
          const opacity =
            ap > 0 && ap < 1 ? Math.sin(ap * Math.PI) * 0.95 : 0;
          arc.setAttribute(
            "transform",
            `translate(0, ${travelY.toFixed(1)}) translate(130, 105) scale(${scale.toFixed(
              3
            )}) translate(-130, -105)`
          );
          arc.setAttribute("opacity", opacity.toFixed(3));
        });

        rfDots.forEach((dot, i) => {
          if (!dot) return;
          const dp = clamp01((localP - i * 0.1) / 0.85);
          const dy = -dp * 102;
          const op = dp > 0 && dp < 1 ? Math.sin(dp * Math.PI) : 0;
          dot.setAttribute("transform", `translate(0, ${dy.toFixed(1)})`);
          dot.setAttribute("opacity", op.toFixed(2));
        });
      }

      // Phase 3: Car double-blink, unlock SFX, HUD & brand lockup
      if (p > p2End && p <= p3End) {
        if (currentLabel !== "VEHICLE UNLOCKED") {
          currentLabel = "VEHICLE UNLOCKED";
          setPhaseLabel(currentLabel);
          setDotColor("#D4FF24");
        }

        rfBeamRef.current?.setAttribute("stroke-opacity", "0");
        rfArcs.forEach((a) => a?.setAttribute("opacity", "0"));
        rfDots.forEach((d) => d?.setAttribute("opacity", "0"));
        fobUnlockBtnRef.current?.setAttribute("transform", "translate(0, 0)");
        fobUnlockBgRef.current?.setAttribute("stroke", "#64748B");
        fobLedRef.current?.setAttribute("fill", "#334155");

        const localP = (p - p2End) / (p3End - p2End);

        if (!unlockSfxFired) {
          unlockSfxFired = true;
          playCarUnlockSfx();
        }

        let hazardIntensity = 0;
        if (localP < 0.18) {
          hazardIntensity = Math.sin((localP / 0.18) * Math.PI);
        } else if (localP >= 0.28 && localP < 0.52) {
          hazardIntensity = Math.sin(((localP - 0.28) / 0.24) * Math.PI);
        }

        const headlightIntensity =
          localP >= 0.42
            ? Math.max(hazardIntensity, 0.82)
            : hazardIntensity;

        carHazardsRef.current?.setAttribute(
          "opacity",
          hazardIntensity.toFixed(3)
        );
        carHeadlightsRef.current?.setAttribute(
          "opacity",
          headlightIntensity.toFixed(3)
        );
        if (floorGlowAmberRef.current) {
          floorGlowAmberRef.current.style.opacity = (
            hazardIntensity * 0.95
          ).toFixed(3);
        }
        if (floorGlowWhiteRef.current) {
          floorGlowWhiteRef.current.style.opacity = (
            headlightIntensity * 0.75
          ).toFixed(3);
        }

        const hudT = easeOutCubic(clamp01((localP - 0.08) / 0.28));
        if (unlockHudRef.current) {
          unlockHudRef.current.style.opacity = hudT.toFixed(3);
          unlockHudRef.current.style.transform = `translateY(${(
            (1 - hudT) *
            8
          ).toFixed(1)}px)`;
        }
        hudShackleRef.current?.setAttribute(
          "transform",
          `translate(0, ${(-hudT * 2.2).toFixed(2)})`
        );

        const brandT = easeOutCubic(clamp01((localP - 0.28) / 0.36));
        if (brandLockupRef.current) {
          brandLockupRef.current.style.opacity = brandT.toFixed(3);
          brandLockupRef.current.style.transform = `translateY(${(
            (1 - brandT) *
            10
          ).toFixed(1)}px)`;
        }
      }

      // Phase 4: Seamless lift & depth reveal
      if (p > p3End && overlayRef.current) {
        const exitT = easeInOutCubic((p - p3End) / (1 - p3End));
        overlayRef.current.style.opacity = (1 - exitT).toFixed(3);
        overlayRef.current.style.transform = `scale(${(
          1 +
          exitT * 0.045
        ).toFixed(4)}) translateY(${(-exitT * 24).toFixed(1)}px)`;
      }

      if (p < 1) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        finishIntro();
      }
    };

    rafRef.current = requestAnimationFrame(tick);

    return () => {
      window.removeEventListener("pointerdown", unlockAudioOnTap);
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [ensureAudioContext, finishIntro, phase, playCarUnlockSfx]);

  if (phase !== "visible") return null;

  return (
    <div
      ref={overlayRef}
      role="dialog"
      aria-label="OGPANOOR RENTALS Smart Key Car Unlock Intro"
      className="fixed inset-0 z-[100] flex select-none flex-col items-center justify-center overflow-hidden bg-[#08090C]"
    >
      {/* Atmospheric Midnight Garage Background */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 68% 48% at 50% 18%, rgba(255,255,255,0.065) 0%, transparent 70%), radial-gradient(ellipse 85% 65% at 50% 42%, #12151E 0%, #08090C 74%), #08090C",
        }}
      />

      {/* Reflective Showroom Floor */}
      <div className="og-showroom-floor pointer-events-none absolute inset-x-0 bottom-0 h-[46%]">
        <div
          ref={floorGlowWhiteRef}
          className="absolute left-1/2 top-0 h-32 w-[360px] -translate-x-1/2 rounded-full opacity-0 blur-[36px] sm:w-[620px]"
          style={{
            background:
              "radial-gradient(ellipse at center, rgba(248,250,252,0.55) 0%, rgba(226,232,240,0.18) 45%, transparent 75%)",
          }}
        />
        <div
          ref={floorGlowAmberRef}
          className="absolute left-1/2 top-1 h-36 w-[420px] -translate-x-1/2 rounded-full opacity-0 blur-[40px] sm:w-[680px]"
          style={{
            background:
              "radial-gradient(ellipse at center, rgba(255,90,31,0.68) 0%, rgba(255,138,76,0.22) 48%, transparent 76%)",
          }}
        />
      </div>

      {/* Top-Left Status */}
      <div className="absolute left-5 top-5 z-30 flex items-center gap-2.5 font-mono text-[11px] font-semibold uppercase tracking-[0.24em] text-white/70 sm:left-8 sm:top-7">
        <span
          className="h-1.5 w-1.5 rounded-full"
          style={{ backgroundColor: dotColor, boxShadow: `0 0 10px ${dotColor}` }}
        />
        <span>{phaseLabel}</span>
      </div>

      {/* Top-Right Skip Pill */}
      <button
        type="button"
        onClick={finishIntro}
        className="absolute right-5 top-4 z-30 min-h-[40px] rounded-full border border-white/15 bg-white/[0.06] px-4 py-1.5 text-xs font-medium tracking-wide text-white/90 backdrop-blur-md transition hover:bg-white/[0.14] sm:right-8 sm:top-6"
      >
        Skip Intro
      </button>

      {/* Optional Autoplay Audio Hint */}
      {showAudioHint && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            ensureAudioContext();
            setShowAudioHint(false);
            playCarUnlockSfx();
          }}
          className="absolute bottom-7 left-1/2 z-30 flex -translate-x-1/2 items-center gap-2 rounded-full border border-white/15 bg-[#101218]/90 px-4 py-1.5 text-[11px] font-medium tracking-wide text-white/90 backdrop-blur-md"
        >
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#D4FF24]" />
          Tap to enable Unlock SFX
        </button>
      )}

      {/* Center Stage */}
      <div className="relative z-20 flex h-[540px] w-full max-w-4xl flex-col items-center justify-center px-4 sm:h-[600px]">
        {/* UNLOCKED HUD & Brand Lockup */}
        <div className="pointer-events-none absolute inset-x-0 top-4 z-30 flex flex-col items-center justify-center sm:top-6">
          <div
            ref={unlockHudRef}
            className="inline-flex translate-y-2 items-center gap-2 rounded-full border border-white/15 bg-[#101218]/80 px-3.5 py-1.5 opacity-0 backdrop-blur-md"
          >
            <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="none" aria-hidden="true">
              <path
                ref={hudShackleRef}
                d="M6.5 9V6.5C6.5 4.57 8.07 3 10 3C11.93 3 13.5 4.57 13.5 6.5V9"
                stroke="#D4FF24"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
              <rect x="4.5" y="9" width="11" height="8" rx="2.2" fill="#D4FF24" />
              <circle cx="10" cy="13" r="1.2" fill="#08090C" />
            </svg>
            <span className="font-mono text-[11px] font-bold tracking-[0.22em] text-[#D4FF24]">
              UNLOCKED
            </span>
          </div>

          <div ref={brandLockupRef} className="mt-3 translate-y-2 text-center opacity-0">
            <h2 className="text-2xl font-extrabold tracking-[0.18em] text-white sm:text-3xl">
              OGPANOOR <span className="text-[#FF5A1F]">RENTALS</span>
            </h2>
            <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.34em] text-[#A6A8B0] sm:text-[11px]">
              KEYS READY • KERALA
            </p>
          </div>
        </div>

        {/* Parked Luxury Car Silhouette */}
        <div className="relative -mt-10 w-full max-w-[540px] sm:-mt-8 sm:max-w-[620px]">
          <svg
            viewBox="0 0 640 245"
            className="h-auto w-full"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="ogUnlockBody" x1="50%" y1="0%" x2="50%" y2="100%">
                <stop offset="0%" stopColor="#222733" />
                <stop offset="38%" stopColor="#11141C" />
                <stop offset="100%" stopColor="#07080B" />
              </linearGradient>
              <linearGradient id="ogUnlockGlass" x1="50%" y1="0%" x2="50%" y2="100%">
                <stop offset="0%" stopColor="#334155" stopOpacity="0.72" />
                <stop offset="55%" stopColor="#0F131D" stopOpacity="0.95" />
                <stop offset="100%" stopColor="#08090C" />
              </linearGradient>
              <linearGradient id="ogUnlockRim" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.06" />
                <stop offset="25%" stopColor="#E2E8F0" stopOpacity="0.45" />
                <stop offset="50%" stopColor="#FFFFFF" stopOpacity="0.75" />
                <stop offset="75%" stopColor="#E2E8F0" stopOpacity="0.45" />
                <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.06" />
              </linearGradient>
              <radialGradient id="ogHeadCone" cx="50%" cy="10%" r="85%">
                <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.75" />
                <stop offset="40%" stopColor="#E2E8F0" stopOpacity="0.22" />
                <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
              </radialGradient>
              <radialGradient id="ogAmberCone" cx="50%" cy="20%" r="80%">
                <stop offset="0%" stopColor="#FF5A1F" stopOpacity="0.85" />
                <stop offset="45%" stopColor="#FF8A4C" stopOpacity="0.28" />
                <stop offset="100%" stopColor="#FF5A1F" stopOpacity="0" />
              </radialGradient>
            </defs>

            <ellipse cx="320" cy="206" rx="242" ry="18" fill="#000000" fillOpacity="0.88" />
            <rect x="114" y="162" width="54" height="44" rx="10" fill="#060709" stroke="#1E2430" strokeWidth="1.5" />
            <rect x="472" y="162" width="54" height="44" rx="10" fill="#060709" stroke="#1E2430" strokeWidth="1.5" />
            <path d="M168 96 L136 92 C130 91 127 96 130 101 L142 108 L166 108 Z" fill="#131722" stroke="#334155" strokeWidth="1.2" />
            <path d="M472 96 L504 92 C510 91 513 96 510 101 L498 108 L474 108 Z" fill="#131722" stroke="#334155" strokeWidth="1.2" />
            <path d="M180 102 L212 58 C222 47 242 42 320 42 C398 42 418 47 428 58 L460 102 Z" fill="url(#ogUnlockBody)" stroke="url(#ogUnlockRim)" strokeWidth="1.6" />
            <path d="M196 100 L222 64 C230 55 248 52 320 52 C392 52 410 55 418 64 L444 100 Z" fill="url(#ogUnlockGlass)" />
            <path d="M114 148 C114 126, 134 110, 174 102 L466 102 C506 110, 526 126, 526 148 L532 178 C532 189, 522 195, 506 196 L134 196 C118 195, 108 189, 108 178 Z" fill="url(#ogUnlockBody)" stroke="#262D3D" strokeWidth="1.6" />
            <path d="M186 104 C205 118, 224 132, 240 144" stroke="#E2E8F0" strokeOpacity="0.22" strokeWidth="1.6" strokeLinecap="round" />
            <path d="M454 104 C435 118, 416 132, 400 144" stroke="#E2E8F0" strokeOpacity="0.22" strokeWidth="1.6" strokeLinecap="round" />
            <path d="M148 118 C210 110, 430 110, 492 118" stroke="url(#ogUnlockRim)" strokeWidth="1.4" strokeLinecap="round" />
            <path d="M242 146 L398 146 L388 174 L252 174 Z" fill="#07080B" stroke="#2D3546" strokeWidth="1.4" />
            <line x1="254" y1="155" x2="386" y2="155" stroke="#1E2432" strokeWidth="1.5" />
            <line x1="256" y1="164" x2="384" y2="164" stroke="#1E2432" strokeWidth="1.5" />
            <path d="M142 184 L498 184" stroke="#334155" strokeOpacity="0.55" strokeWidth="2" strokeLinecap="round" />
            <circle cx="320" cy="133" r="6" fill="#0D1017" stroke="#94A3B8" strokeWidth="1.2" />
            <circle cx="320" cy="133" r="2.2" fill="#FF5A1F" />
            <path d="M132 138 L224 146 L216 158 L138 154 Z" fill="#0A0C10" stroke="#2B3242" strokeWidth="1.2" />
            <path d="M508 138 L416 146 L424 158 L502 154 Z" fill="#0A0C10" stroke="#2B3242" strokeWidth="1.2" />
            <path d="M138 143 L214 149 L204 155" stroke="#94A3B8" strokeOpacity="0.28" strokeWidth="2" strokeLinecap="round" />
            <path d="M502 143 L426 149 L436 155" stroke="#94A3B8" strokeOpacity="0.28" strokeWidth="2" strokeLinecap="round" />

            {/* Active Headlights & Volumetric Cones */}
            <g ref={carHeadlightsRef} opacity="0">
              <polygon points="140,148 214,152 248,238 52,238" fill="url(#ogHeadCone)" />
              <polygon points="500,148 426,152 392,238 588,238" fill="url(#ogHeadCone)" />
              <g className="og-drl-glow">
                <path d="M138 142 L216 149 L202 156 L144 152" stroke="#FFFFFF" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
                <circle cx="174" cy="148" r="5" fill="#FFFFFF" />
                <path d="M502 142 L424 149 L438 156 L496 152" stroke="#FFFFFF" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
                <circle cx="466" cy="148" r="5" fill="#FFFFFF" />
              </g>
            </g>

            {/* Double-Blink Racing Orange Hazard Indicators */}
            <g ref={carHazardsRef} opacity="0">
              <ellipse cx="144" cy="150" rx="52" ry="30" fill="url(#ogAmberCone)" />
              <ellipse cx="496" cy="150" rx="52" ry="30" fill="url(#ogAmberCone)" />
              <g className="og-hazard-glow">
                <path d="M134 140 L166 144 L162 152 L136 149 Z" fill="#FF5A1F" />
                <path d="M506 140 L474 144 L478 152 L504 149 Z" fill="#FF5A1F" />
                <line x1="133" y1="98" x2="147" y2="100" stroke="#FF5A1F" strokeWidth="3.2" strokeLinecap="round" />
                <line x1="507" y1="98" x2="493" y2="100" stroke="#FF5A1F" strokeWidth="3.2" strokeLinecap="round" />
              </g>
            </g>
          </svg>
        </div>

        {/* RF Frequency Waves */}
        <div className="pointer-events-none relative -my-4 flex h-28 w-full max-w-[320px] items-center justify-center">
          <svg viewBox="0 0 260 120" className="h-full w-full overflow-visible" fill="none" aria-hidden="true">
            <line ref={rfBeamRef} x1="130" y1="112" x2="130" y2="8" stroke="#D4FF24" strokeOpacity="0" strokeWidth="1.5" strokeDasharray="4 6" />
            <path ref={rfArc1Ref} d="M 100 105 A 42 42 0 0 1 160 105" stroke="#D4FF24" strokeWidth="3" strokeLinecap="round" opacity="0" />
            <path ref={rfArc2Ref} d="M 88 105 A 58 58 0 0 1 172 105" stroke="#FF5A1F" strokeWidth="2.6" strokeLinecap="round" opacity="0" />
            <path ref={rfArc3Ref} d="M 74 105 A 74 74 0 0 1 186 105" stroke="#D4FF24" strokeWidth="2.2" strokeLinecap="round" opacity="0" />
            <path ref={rfArc4Ref} d="M 60 105 A 92 92 0 0 1 200 105" stroke="#FF8A4C" strokeWidth="1.8" strokeLinecap="round" opacity="0" />
            <circle ref={rfDot1Ref} cx="118" cy="108" r="2.2" fill="#D4FF24" opacity="0" />
            <circle ref={rfDot2Ref} cx="142" cy="108" r="2.2" fill="#FF5A1F" opacity="0" />
            <circle ref={rfDot3Ref} cx="130" cy="108" r="2.6" fill="#FFFFFF" opacity="0" />
          </svg>
        </div>

        {/* 3D-Shaded Smart Key Fob */}
        <div
          ref={fobStageRef}
          className="og-fob-shadow relative w-[112px] opacity-0 will-change-transform sm:w-[126px]"
          style={{ transform: "translateY(76px) scale(0.92)" }}
        >
          <svg viewBox="0 0 140 210" className="h-auto w-full" fill="none" aria-hidden="true">
            <defs>
              <linearGradient id="ogFobChrome" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#F8FAFC" />
                <stop offset="35%" stopColor="#94A3B8" />
                <stop offset="70%" stopColor="#475569" />
                <stop offset="100%" stopColor="#CBD5E1" />
              </linearGradient>
              <linearGradient id="ogFobBody" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#2D3442" />
                <stop offset="50%" stopColor="#151922" />
                <stop offset="100%" stopColor="#0B0D12" />
              </linearGradient>
            </defs>
            <path d="M54 14 C54 8 86 8 86 14 L92 24 L48 24 Z" fill="url(#ogFobChrome)" />
            <rect x="18" y="18" width="104" height="168" rx="34" fill="url(#ogFobBody)" stroke="url(#ogFobChrome)" strokeWidth="3.2" />
            <rect x="27" y="27" width="86" height="150" rx="26" fill="#151922" stroke="#FFFFFF" strokeOpacity="0.12" strokeWidth="1.2" />
            <circle ref={fobLedRef} cx="70" cy="41" r="3.4" fill="#334155" />
            <rect x="40" y="53" width="60" height="28" rx="10" fill="#181D27" stroke="#334155" strokeWidth="1.2" />
            <rect x="65.5" y="66.5" width="9" height="7" rx="1.5" fill="#94A3B8" />
            <path d="M67.5 66.5V64C67.5 62.6 72.5 62.6 72.5 64V66.5" stroke="#94A3B8" strokeWidth="1.4" strokeLinecap="round" />
            <g ref={fobUnlockBtnRef}>
              <rect ref={fobUnlockBgRef} x="38" y="88" width="64" height="32" rx="11" fill="#212836" stroke="#64748B" strokeWidth="1.5" />
              <rect x="65" y="103" width="10" height="7.8" rx="1.6" fill="#F8FAFC" />
              <path d="M67 103V100.2C67 98.4 72.5 98.4 72.5 100.2" stroke="#F8FAFC" strokeWidth="1.6" strokeLinecap="round" />
            </g>
            <rect x="40" y="127" width="60" height="24" rx="9" fill="#181D27" stroke="#334155" strokeWidth="1.2" />
            <path d="M60 141 L64 136 L75 136 L80 141 Z" stroke="#94A3B8" strokeWidth="1.3" strokeLinejoin="round" />
            <text x="70" y="169" textAnchor="middle" fill="#FF5A1F" fontSize="11.5" fontWeight="800" letterSpacing="2.2">
              OG
            </text>
            <path d="M56 186 L56 196 C56 202 84 202 84 196 L84 186" stroke="url(#ogFobChrome)" strokeWidth="3.5" strokeLinecap="round" />
          </svg>
        </div>
      </div>

      {/* Bottom 2px Gradient Progress Line */}
      <div className="absolute inset-x-0 bottom-0 z-30 h-[2px] bg-white/10">
        <div
          ref={progressRef}
          className="h-full w-0 bg-gradient-to-r from-[#FF5A1F] via-[#FF8A4C] to-[#D4FF24]"
        />
      </div>
    </div>
  );
}
