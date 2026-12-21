"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight } from "lucide-react";

export function AutomotiveHeroStage({
  availableCount,
}: {
  availableCount: number;
}) {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (e.pointerType !== "mouse") return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -py * 8, ry: px * 10 });
  }

  return (
    <section className="relative overflow-hidden border-b border-[#262932] bg-[#08090C] pb-10 pt-8 sm:pb-14 sm:pt-12">
      {/* Perspective Animated Road Grid & Speed Lines */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="road-grid-bg absolute inset-x-[-20%] bottom-[-14%] h-[48vh]" />
        <div className="speed-line top-[24%] w-44" style={{ animationDelay: "0s" }} />
        <div className="speed-line top-[42%] w-64" style={{ animationDelay: "0.7s" }} />
        <div className="speed-line top-[62%] w-36" style={{ animationDelay: "1.4s" }} />
      </div>

      <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-center gap-8 lg:grid-cols-12">
          {/* Copy */}
          <div className="text-center lg:col-span-6 lg:text-left">
            <div className="hero-stagger inline-flex items-center gap-2 rounded-md border border-[#D4FF24]/30 bg-[#15171D] px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.2em] text-[#D4FF24]">
              <span className="h-2 w-2 rounded-full bg-[#D4FF24]" />
              {availableCount} {availableCount === 1 ? "Car" : "Cars"} Ready Now
            </div>

            <h1 className="hero-stagger delay-100 mt-4 text-4xl font-extrabold leading-[1.06] tracking-tight text-white sm:text-5xl lg:text-6xl">
              Own The Road.
              <br />
              <span className="text-[#FF5A1F]">Drive With Confidence.</span>
            </h1>

            <p className="hero-stagger delay-200 mx-auto mt-4 max-w-lg text-sm leading-relaxed text-[#A6A8B0] sm:text-base lg:mx-0">
              Privately maintained 5-seater and 7-seater rentals in Panoor,
              Kerala. Live availability calendars, With Driver or Self Drive
              options, and simple cash settlement.
            </p>

            <div className="hero-stagger delay-300 mt-6 flex flex-wrap items-center justify-center gap-3 lg:justify-start">
              <a
                href="#fleet-showcase"
                className="inline-flex min-h-[46px] items-center gap-2 rounded-lg bg-[#FF5A1F] px-6 text-sm font-bold text-white transition-colors hover:bg-[#FF6E3A]"
              >
                Explore Fleet
                <ArrowRight className="h-4 w-4" />
              </a>
              <Link
                href="/cars"
                className="inline-flex min-h-[46px] items-center rounded-lg border border-[#262932] bg-[#15171D] px-6 text-sm font-semibold text-white transition-colors hover:border-[#FF5A1F]"
              >
                Check Dates
              </Link>
            </div>
          </div>

          {/* Animated SVG Sports Car Stage (subtle parallax tilt on desktop) */}
          <div className="hero-stagger delay-200 lg:col-span-6">
            <div
              onPointerMove={handlePointerMove}
              onPointerLeave={() => setTilt({ rx: 0, ry: 0 })}
              className="relative mx-auto max-w-xl py-2"
              style={{ perspective: "900px" }}
            >
              <svg
                viewBox="0 0 720 265"
                className="h-auto w-full transition-transform duration-150 ease-out"
                style={{
                  transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
                }}
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient
                    id="ogpBodyGrad"
                    x1="80"
                    y1="60"
                    x2="640"
                    y2="210"
                    gradientUnits="userSpaceOnUse"
                  >
                    <stop offset="0%" stopColor="#262932" />
                    <stop offset="45%" stopColor="#0E1015" />
                    <stop offset="80%" stopColor="#15171D" />
                    <stop offset="100%" stopColor="#FF5A1F" />
                  </linearGradient>
                  <linearGradient
                    id="ogpGlassGrad"
                    x1="210"
                    y1="75"
                    x2="430"
                    y2="135"
                    gradientUnits="userSpaceOnUse"
                  >
                    <stop offset="0%" stopColor="#FF5A1F" stopOpacity="0.28" />
                    <stop offset="52%" stopColor="#15171D" stopOpacity="0.96" />
                    <stop offset="100%" stopColor="#08090C" />
                  </linearGradient>
                  <linearGradient
                    id="ogpBeam"
                    x1="620"
                    y1="150"
                    x2="720"
                    y2="165"
                    gradientUnits="userSpaceOnUse"
                  >
                    <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.75" />
                    <stop offset="45%" stopColor="#FF5A1F" stopOpacity="0.35" />
                    <stop offset="100%" stopColor="#FF5A1F" stopOpacity="0" />
                  </linearGradient>
                </defs>

                {/* Headlight Beam */}
                <polygon
                  points="622,146 718,124 718,194 620,162"
                  fill="url(#ogpBeam)"
                  className="headlight-glow"
                />

                {/* Ground Shadow */}
                <ellipse
                  cx="360"
                  cy="226"
                  rx="282"
                  ry="12"
                  fill="#000000"
                  opacity="0.8"
                />

                {/* Rear Spoiler */}
                <path d="M92 126 L62 104 L108 106 L124 128 Z" fill="#FF5A1F" />

                {/* Main Chassis */}
                <path
                  d="M78 175 C72 152, 88 134, 128 128 L215 118 C258 84, 325 72, 405 78 C465 82, 510 108, 558 122 C608 130, 646 144, 654 166 C658 178, 650 194, 628 198 L580 198 C576 164, 514 164, 510 198 L228 198 C224 164, 162 164, 158 198 L104 198 C86 196, 80 186, 78 175 Z"
                  fill="url(#ogpBodyGrad)"
                  stroke="#3A3E4A"
                  strokeWidth="2"
                />

                {/* Racing Orange Body Trim */}
                <path
                  d="M118 164 Q360 156 626 168"
                  stroke="#FF5A1F"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
                <path
                  d="M235 190 L502 190"
                  stroke="#FF5A1F"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                />

                {/* Cockpit Glass */}
                <path
                  d="M228 118 C268 88, 328 80, 398 85 C445 88, 482 106, 512 122 L228 118 Z"
                  fill="url(#ogpGlassGrad)"
                  stroke="#3A3E4A"
                  strokeWidth="1.5"
                />
                <line
                  x1="358"
                  y1="84"
                  x2="342"
                  y2="119"
                  stroke="#262932"
                  strokeWidth="3"
                />

                {/* Side Intake */}
                <path
                  d="M295 148 L398 136 L385 166 L295 162 Z"
                  fill="#08090C"
                  stroke="#FF5A1F"
                  strokeWidth="1.2"
                  opacity="0.9"
                />

                {/* Headlight & Taillight */}
                <path
                  d="M604 144 L642 150 L632 160 L598 153 Z"
                  fill="#FFFFFF"
                  className="headlight-glow"
                />
                <path
                  d="M84 142 L114 139 L110 148 L82 150 Z"
                  fill="#FF5A1F"
                  className="headlight-glow"
                />

                {/* Rear Wheel */}
                <g>
                  <circle
                    cx="193"
                    cy="192"
                    r="36"
                    fill="#08090C"
                    stroke="#262932"
                    strokeWidth="5"
                  />
                  <g className="wheel-spin">
                    <circle
                      cx="193"
                      cy="192"
                      r="24"
                      fill="#15171D"
                      stroke="#FF5A1F"
                      strokeWidth="2.5"
                    />
                    <line
                      x1="193"
                      y1="168"
                      x2="193"
                      y2="216"
                      stroke="#A6A8B0"
                      strokeWidth="2.5"
                    />
                    <line
                      x1="169"
                      y1="192"
                      x2="217"
                      y2="192"
                      stroke="#A6A8B0"
                      strokeWidth="2.5"
                    />
                    <line
                      x1="176"
                      y1="175"
                      x2="210"
                      y2="209"
                      stroke="#A6A8B0"
                      strokeWidth="2"
                    />
                    <line
                      x1="210"
                      y1="175"
                      x2="176"
                      y2="209"
                      stroke="#A6A8B0"
                      strokeWidth="2"
                    />
                  </g>
                  <circle cx="193" cy="192" r="6" fill="#FF5A1F" />
                </g>

                {/* Front Wheel */}
                <g>
                  <circle
                    cx="545"
                    cy="192"
                    r="36"
                    fill="#08090C"
                    stroke="#262932"
                    strokeWidth="5"
                  />
                  <g className="wheel-spin">
                    <circle
                      cx="545"
                      cy="192"
                      r="24"
                      fill="#15171D"
                      stroke="#FF5A1F"
                      strokeWidth="2.5"
                    />
                    <line
                      x1="545"
                      y1="168"
                      x2="545"
                      y2="216"
                      stroke="#A6A8B0"
                      strokeWidth="2.5"
                    />
                    <line
                      x1="521"
                      y1="192"
                      x2="569"
                      y2="192"
                      stroke="#A6A8B0"
                      strokeWidth="2.5"
                    />
                    <line
                      x1="528"
                      y1="175"
                      x2="562"
                      y2="209"
                      stroke="#A6A8B0"
                      strokeWidth="2"
                    />
                    <line
                      x1="562"
                      y1="175"
                      x2="528"
                      y2="209"
                      stroke="#A6A8B0"
                      strokeWidth="2"
                    />
                  </g>
                  <circle cx="545" cy="192" r="6" fill="#FF5A1F" />
                </g>
              </svg>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
