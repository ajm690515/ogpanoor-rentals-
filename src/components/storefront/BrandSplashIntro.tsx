"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const INTRO_DURATION_MS = 3000;
const SESSION_KEY = "ogpanoor_splash_seen_v4";

const TREAD_ANGLES = Array.from({ length: 24 }, (_, i) => i * 15);

const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);
const easeInOutCubic = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const easeInQuad = (t: number) => t * t;
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

export function BrandSplashIntro() {
  const [phase, setPhase] = useState<"checking" | "visible" | "hidden">(
    "checking"
  );
  const [phaseLabel, setPhaseLabel] = useState("KEY HANDOVER");

  const overlayRef = useRef<HTMLDivElement | null>(null);
  const progressRef = useRef<HTMLDivElement | null>(null);
  const handoverStageRef = useRef<HTMLDivElement | null>(null);
  const handLeftRef = useRef<SVGGElement | null>(null);
  const handRightRef = useRef<SVGGElement | null>(null);
  const keyFobRef = useRef<SVGGElement | null>(null);
  const starburstRef = useRef<SVGGElement | null>(null);
  const tyreStageRef = useRef<HTMLDivElement | null>(null);
  const tyreRollerRef = useRef<HTMLDivElement | null>(null);
  const tyreSpinnerRef = useRef<HTMLDivElement | null>(null);
  const roadLineRef = useRef<HTMLDivElement | null>(null);
  const speedStreaksRef = useRef<SVGSVGElement | null>(null);
  const rafRef = useRef<number | null>(null);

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

    const startTime = performance.now();
    const p1End = 0.45; // 1.35s / 3.0s
    const p2End = 0.716; // 2.15s / 3.0s
    const tyreRadiusPx = window.innerWidth < 640 ? 105 : 126;
    const exitDistancePx = window.innerWidth * 0.5 + tyreRadiusPx + 140;

    let currentLabel = "KEY HANDOVER";

    const tick = (now: number) => {
      const p = clamp01((now - startTime) / INTRO_DURATION_MS);

      if (progressRef.current) {
        progressRef.current.style.width = `${(p * 100).toFixed(2)}%`;
      }

      // PHASE 1: Crisp white key handover (0.0s -> 1.35s)
      if (p <= p1End) {
        if (currentLabel !== "KEY HANDOVER") {
          currentLabel = "KEY HANDOVER";
          setPhaseLabel(currentLabel);
        }
        const localP = p / p1End;
        const moveT = easeOutCubic(clamp01(localP / 0.74));
        const leftOffsetX = -110 * (1 - moveT);
        const rightOffsetX = 110 * (1 - moveT);

        handLeftRef.current?.setAttribute(
          "transform",
          `translate(${leftOffsetX.toFixed(1)}, 0)`
        );
        handRightRef.current?.setAttribute(
          "transform",
          `translate(${rightOffsetX.toFixed(1)}, 0)`
        );

        const keyX = 320 - 32 * (1 - moveT);
        const keyRot = -10 * (1 - moveT);
        keyFobRef.current?.setAttribute(
          "transform",
          `translate(${keyX.toFixed(1)}, 138) rotate(${keyRot.toFixed(1)})`
        );

        if (starburstRef.current) {
          if (localP >= 0.66 && localP <= 0.98) {
            const burstP = (localP - 0.66) / 0.32;
            const scale = Math.sin(burstP * Math.PI) * 1.25;
            const rot = burstP * 45;
            starburstRef.current.setAttribute(
              "transform",
              `translate(320, 138) scale(${scale.toFixed(3)}) rotate(${rot.toFixed(1)})`
            );
            starburstRef.current.setAttribute(
              "opacity",
              Math.sin(burstP * Math.PI).toFixed(2)
            );
          } else {
            starburstRef.current.setAttribute("opacity", "0");
          }
        }
      }

      // PHASE 2: OGPANOOR tyre badge formation (1.35s -> 2.15s)
      if (p > p1End && p <= p2End) {
        if (currentLabel !== "OGPANOOR TYRE BADGE") {
          currentLabel = "OGPANOOR TYRE BADGE";
          setPhaseLabel(currentLabel);
        }
        const localP = (p - p1End) / (p2End - p1End);
        const fadeOut = 1 - easeOutCubic(clamp01(localP / 0.35));

        if (handoverStageRef.current) {
          handoverStageRef.current.style.opacity = fadeOut.toFixed(3);
          handoverStageRef.current.style.transform = `scale(${(
            0.86 +
            0.14 * fadeOut
          ).toFixed(3)})`;
        }

        const tyreIn = easeOutCubic(clamp01(localP / 0.65));
        if (tyreStageRef.current) {
          tyreStageRef.current.style.opacity = tyreIn.toFixed(3);
        }
        if (tyreSpinnerRef.current) {
          const tyreScale = 0.68 + 0.32 * tyreIn;
          const settleRot = -24 * (1 - tyreIn);
          tyreSpinnerRef.current.style.transform = `scale(${tyreScale.toFixed(
            3
          )}) rotate(${settleRot.toFixed(2)}deg)`;
        }

        if (localP > 0.7 && roadLineRef.current) {
          const roadP = (localP - 0.7) / 0.3;
          roadLineRef.current.style.opacity = roadP.toFixed(2);
          roadLineRef.current.style.width = `${(roadP * 55).toFixed(1)}%`;
        }
      }

      // PHASE 3: Tyre spin & roll-away exit (2.15s -> 3.0s)
      if (p > p2End) {
        if (currentLabel !== "ROLLING OUT") {
          currentLabel = "ROLLING OUT";
          setPhaseLabel(currentLabel);
        }
        if (handoverStageRef.current) {
          handoverStageRef.current.style.opacity = "0";
        }
        if (tyreStageRef.current) {
          tyreStageRef.current.style.opacity = "1";
        }

        const localP = (p - p2End) / (1 - p2End);
        if (roadLineRef.current) {
          const roadW = Math.min(100, 55 + localP * 85);
          roadLineRef.current.style.width = `${roadW.toFixed(1)}%`;
          roadLineRef.current.style.opacity = (
            1 - clamp01((localP - 0.65) / 0.35)
          ).toFixed(2);
        }

        const rollP = easeInQuad(localP);
        const translateX = rollP * exitDistancePx;
        const rollDeg = (translateX / tyreRadiusPx) * (180 / Math.PI) + localP * 90;

        if (tyreRollerRef.current) {
          tyreRollerRef.current.style.transform = `translateX(${translateX.toFixed(
            1
          )}px)`;
        }
        if (tyreSpinnerRef.current) {
          tyreSpinnerRef.current.style.transform = `scale(1) rotate(${rollDeg.toFixed(
            1
          )}deg)`;
        }

        if (speedStreaksRef.current) {
          const streakOpacity = Math.sin(clamp01(localP / 0.85) * Math.PI);
          speedStreaksRef.current.style.opacity = streakOpacity.toFixed(2);
        }

        if (localP > 0.62 && overlayRef.current) {
          const exitFade = (localP - 0.62) / 0.38;
          overlayRef.current.style.opacity = (
            1 - easeInOutCubic(exitFade)
          ).toFixed(3);
        }
      }

      if (p < 1) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        finishIntro();
      }
    };

    rafRef.current = requestAnimationFrame(tick);

    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [finishIntro, phase]);

  if (phase !== "visible") return null;

  return (
    <div
      ref={overlayRef}
      role="dialog"
      aria-label="OGPANOOR RENTALS Intro Animation"
      className="fixed inset-0 z-[100] flex select-none items-center justify-center overflow-hidden bg-[#08090C]"
    >
      {/* Top-Left Phase Indicator */}
      <div className="absolute left-5 top-5 z-30 flex items-center gap-2.5 text-[11px] font-medium uppercase tracking-[0.22em] text-white/75 sm:left-8 sm:top-7">
        <span className="h-1.5 w-1.5 rounded-full bg-white" />
        <span>{phaseLabel}</span>
      </div>

      {/* Top-Right Skip Button */}
      <button
        type="button"
        onClick={finishIntro}
        className="absolute right-5 top-4 z-30 min-h-[40px] rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-xs font-medium tracking-wide text-white backdrop-blur-md transition-colors hover:bg-white/20 sm:right-8 sm:top-6"
      >
        Skip
      </button>

      {/* Center Stage */}
      <div className="relative flex h-[340px] w-full max-w-4xl items-center justify-center px-4 sm:h-[420px]">
        {/* Phase 1: Crisp White Key Handover */}
        <div
          ref={handoverStageRef}
          className="absolute inset-0 flex items-center justify-center will-change-transform"
        >
          <svg
            viewBox="0 0 640 280"
            className="og-luminous-white h-auto w-full max-w-[560px]"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            <defs>
              <radialGradient id="ogCenterGlow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.22" />
                <stop offset="60%" stopColor="#FFFFFF" stopOpacity="0.05" />
                <stop offset="100%" stopColor="#08090C" stopOpacity="0" />
              </radialGradient>
            </defs>
            <circle cx="320" cy="140" r="120" fill="url(#ogCenterGlow)" />

            {/* Left Hand */}
            <g
              ref={handLeftRef}
              stroke="#FFFFFF"
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path
                d="M24 104 H126 V186 H24"
                fill="#08090C"
                stroke="#F5F5F0"
                strokeWidth="4.5"
              />
              <line
                x1="110"
                y1="106"
                x2="110"
                y2="184"
                stroke="#FFFFFF"
                strokeWidth="2.5"
                strokeOpacity="0.75"
              />
              <circle cx="96" cy="164" r="4" fill="#FFFFFF" stroke="none" />
              <path
                d="M126 114 C162 108, 198 104, 232 108 C256 111, 278 118, 286 126 C292 132, 284 142, 266 142 L238 140"
                fill="#08090C"
              />
              <path
                d="M206 112 C232 98, 262 96, 282 108 C294 115, 290 128, 274 130 L244 128"
                fill="#08090C"
              />
              <path
                d="M238 140 C268 142, 284 150, 278 160 C273 168, 254 168, 232 164"
                fill="#08090C"
              />
              <path
                d="M232 164 C256 168, 268 176, 260 184 C252 191, 230 188, 206 184 L126 178"
                fill="#08090C"
              />
              <path
                d="M214 110 C236 104, 258 104, 274 111"
                stroke="#FFFFFF"
                strokeWidth="2.5"
                strokeOpacity="0.9"
              />
            </g>

            {/* Right Hand */}
            <g
              ref={handRightRef}
              stroke="#FFFFFF"
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path
                d="M616 108 H514 V190 H616"
                fill="#08090C"
                stroke="#F5F5F0"
                strokeWidth="4.5"
              />
              <line
                x1="530"
                y1="110"
                x2="530"
                y2="188"
                stroke="#FFFFFF"
                strokeWidth="2.5"
                strokeOpacity="0.75"
              />
              <circle cx="544" cy="168" r="4" fill="#FFFFFF" stroke="none" />
              <path
                d="M514 118 C478 112, 442 110, 408 114 C384 117, 362 124, 354 132 C348 138, 356 148, 374 148 L402 146"
                fill="#08090C"
              />
              <path
                d="M434 116 C408 102, 378 100, 358 112 C346 119, 350 132, 366 134 L396 132"
                fill="#08090C"
              />
              <path
                d="M402 146 C372 148, 356 156, 362 166 C367 174, 386 174, 408 170"
                fill="#08090C"
              />
              <path
                d="M408 170 C384 174, 372 182, 380 190 C388 197, 410 194, 434 190 L514 182"
                fill="#08090C"
              />
              <path
                d="M426 114 C404 108, 382 108, 366 115"
                stroke="#FFFFFF"
                strokeWidth="2.5"
                strokeOpacity="0.9"
              />
            </g>

            {/* Car Key Fob */}
            <g ref={keyFobRef} transform="translate(320, 138)">
              <rect
                x="20"
                y="-6.5"
                width="46"
                height="13"
                rx="3"
                fill="#FFFFFF"
                stroke="#FFFFFF"
                strokeWidth="2"
              />
              <line
                x1="30"
                y1="0"
                x2="58"
                y2="0"
                stroke="#08090C"
                strokeWidth="3"
                strokeLinecap="round"
              />
              <rect
                x="-46"
                y="-20"
                width="70"
                height="40"
                rx="14"
                fill="#08090C"
                stroke="#FFFFFF"
                strokeWidth="4.2"
              />
              <circle
                cx="-54"
                cy="0"
                r="8"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="3.5"
              />
              <rect x="-32" y="-10" width="16" height="20" rx="4" fill="#FFFFFF" />
              <rect
                x="-10"
                y="-10"
                width="16"
                height="20"
                rx="4"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="2.8"
              />
              <circle cx="-24" cy="0" r="2.6" fill="#08090C" />
              <circle cx="-2" cy="0" r="2.6" fill="#FFFFFF" />
            </g>

            {/* Sharp Crisp White Starburst */}
            <g
              ref={starburstRef}
              transform="translate(320, 138) scale(0)"
              opacity="0"
              className="og-starburst-glow"
            >
              <path
                d="M0 -54 L6 -10 L54 0 L6 10 L0 54 L-6 10 L-54 0 L-6 -10 Z"
                fill="#FFFFFF"
              />
              <path
                d="M-28 -28 L0 -5 L28 -28 L5 0 L28 28 L0 5 L-28 28 L-5 0 Z"
                fill="#FFFFFF"
                opacity="0.85"
              />
              <circle cx="0" cy="0" r="10" fill="#FFFFFF" />
            </g>
          </svg>
        </div>

        {/* Phase 2 & 3: Tyre-Shaped Circular Logo + Spin & Roll-Away */}
        <div
          ref={tyreStageRef}
          className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-0 will-change-transform"
        >
          <div
            ref={roadLineRef}
            className="absolute bottom-[42px] left-1/2 h-[2.5px] w-0 -translate-x-1/2 rounded-full bg-gradient-to-r from-transparent via-white to-transparent opacity-0 shadow-[0_0_12px_rgba(255,255,255,0.7)] sm:bottom-[58px]"
          />

          <div
            ref={tyreRollerRef}
            className="relative flex items-center justify-center will-change-transform"
          >
            <svg
              ref={speedStreaksRef}
              viewBox="0 0 180 220"
              className="pointer-events-none absolute right-[84%] top-1/2 h-auto w-28 -translate-y-1/2 opacity-0 sm:w-40"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
            >
              <line
                x1="168"
                y1="68"
                x2="72"
                y2="68"
                stroke="#FFFFFF"
                strokeWidth="3"
                strokeLinecap="round"
                strokeOpacity="0.85"
              />
              <line
                x1="176"
                y1="110"
                x2="26"
                y2="110"
                stroke="#FFFFFF"
                strokeWidth="3.5"
                strokeLinecap="round"
              />
              <line
                x1="162"
                y1="152"
                x2="54"
                y2="152"
                stroke="#FFFFFF"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeOpacity="0.75"
              />
              <line
                x1="152"
                y1="184"
                x2="88"
                y2="184"
                stroke="#FFFFFF"
                strokeWidth="2"
                strokeLinecap="round"
                strokeOpacity="0.6"
              />
              <path
                d="M162 42 A105 105 0 0 0 128 84"
                stroke="#FFFFFF"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeOpacity="0.7"
              />
              <path
                d="M158 178 A105 105 0 0 1 124 136"
                stroke="#FFFFFF"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeOpacity="0.7"
              />
            </svg>

            <div
              ref={tyreSpinnerRef}
              className="og-luminous-white h-[210px] w-[210px] will-change-transform sm:h-[252px] sm:w-[252px]"
              style={{ transform: "scale(0.65) rotate(0deg)" }}
            >
              <svg
                viewBox="0 0 320 320"
                className="h-full w-full"
                xmlns="http://www.w3.org/2000/svg"
                aria-label="OGPANOOR RENTALS Tyre Logo"
              >
                <defs>
                  <path
                    id="og-splash-top-arc"
                    d="M 55,160 A 105,105 0 1,1 265,160"
                    fill="none"
                  />
                  <path
                    id="og-splash-bottom-arc"
                    d="M 51,160 A 109,109 0 0,0 269,160"
                    fill="none"
                  />
                </defs>

                <circle cx="160" cy="160" r="142" fill="#08090C" />

                <g fill="#FFFFFF">
                  {TREAD_ANGLES.map((angle) => (
                    <rect
                      key={angle}
                      x="153"
                      y="4"
                      width="14"
                      height="16"
                      rx="3"
                      transform={`rotate(${angle} 160 160)`}
                    />
                  ))}
                </g>

                <circle
                  cx="160"
                  cy="160"
                  r="140"
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth="5"
                />
                <circle
                  cx="160"
                  cy="160"
                  r="130"
                  fill="none"
                  stroke="#F5F5F0"
                  strokeWidth="2"
                  strokeOpacity="0.85"
                />

                <text
                  fill="#FFFFFF"
                  fontSize="25"
                  fontWeight="800"
                  letterSpacing="5.5"
                >
                  <textPath
                    href="#og-splash-top-arc"
                    startOffset="50%"
                    textAnchor="middle"
                  >
                    OGPANOOR
                  </textPath>
                </text>
                <text
                  fill="#F5F5F0"
                  fontSize="20"
                  fontWeight="800"
                  letterSpacing="7"
                >
                  <textPath
                    href="#og-splash-bottom-arc"
                    startOffset="50%"
                    textAnchor="middle"
                  >
                    RENTALS
                  </textPath>
                </text>

                <circle cx="55" cy="160" r="4.5" fill="#FFFFFF" />
                <circle cx="265" cy="160" r="4.5" fill="#FFFFFF" />

                <circle
                  cx="160"
                  cy="160"
                  r="82"
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth="4.5"
                />
                <circle
                  cx="160"
                  cy="160"
                  r="74"
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth="1.5"
                  strokeOpacity="0.6"
                />

                <path
                  d="M 218 134 A 64 64 0 0 1 218 186"
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth="9"
                  strokeLinecap="round"
                  strokeOpacity="0.35"
                />

                <g stroke="#FFFFFF" strokeWidth="5.5" strokeLinecap="round">
                  <line x1="160" y1="84" x2="160" y2="128" />
                  <line x1="226" y1="122" x2="188" y2="144" />
                  <line x1="226" y1="198" x2="188" y2="176" />
                  <line x1="160" y1="236" x2="160" y2="192" />
                  <line x1="94" y1="198" x2="132" y2="176" />
                  <line x1="94" y1="122" x2="132" y2="144" />
                </g>

                <circle
                  cx="160"
                  cy="160"
                  r="32"
                  fill="#08090C"
                  stroke="#FFFFFF"
                  strokeWidth="4"
                />
                <text
                  x="160"
                  y="168"
                  textAnchor="middle"
                  fill="#FFFFFF"
                  fontSize="24"
                  fontWeight="800"
                  letterSpacing="1.5"
                >
                  OG
                </text>
              </svg>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Progress Bar */}
      <div className="absolute inset-x-0 bottom-0 z-30 h-[2.5px] bg-white/10">
        <div ref={progressRef} className="h-full w-0 bg-white" />
      </div>
    </div>
  );
}
