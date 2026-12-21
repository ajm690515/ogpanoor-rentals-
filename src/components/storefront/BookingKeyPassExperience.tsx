"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Banknote,
  Clock,
  Copy,
  KeyRound,
  MessageCircle,
  PhoneCall,
  Printer,
  RotateCcw,
  Volume2,
  VolumeX,
} from "lucide-react";
import { formatDate, formatINR } from "@/lib/utils/format";

export interface DigitalKeyPassData {
  bookingRef: string;
  hasPrivateDetails: boolean;
  customerName?: string;
  vehicleName?: string;
  seatingCapacity?: number;
  rentalType?: "with_driver" | "without_driver";
  pricingModel?: "daily_rate" | "per_km";
  pickupDate?: string;
  returnDate?: string;
  totalDays?: number;
  estimatedKm?: number | null;
  totalAmount?: number;
  advanceRequired?: number;
  bookingStatus?: string;
  whatsappStatus?:
    | "pending"
    | "accepted"
    | "sent"
    | "delivered"
    | "read"
    | "failed"
    | "skipped"
    | null;
}

interface Particle {
  kind: "smoke" | "spark";
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  color?: string;
  alpha: number;
  decay: number;
}

interface SkidTrail {
  x1: number;
  x2: number;
  y: number;
  alpha: number;
  width: number;
}

interface SpeedLine {
  x: number;
  y: number;
  w: number;
  speed: number;
  alpha: number;
}

function getStatusBadgeInfo(status?: string): {
  label: string;
  classes: string;
  pulse: boolean;
} {
  if (status === "confirmed" || status === "active") {
    return {
      label: status === "active" ? "RENTAL ACTIVE" : "BOOKING CONFIRMED",
      classes:
        "border-[#D4FF24] bg-[#D4FF24]/15 text-[#D4FF24] shadow-[0_0_20px_rgba(212,255,36,0.28)]",
      pulse: true,
    };
  }
  if (status === "cancelled" || status === "rejected") {
    return {
      label: status === "rejected" ? "REQUEST DECLINED" : "CANCELLED",
      classes: "border-rose-500/50 bg-rose-500/15 text-rose-300",
      pulse: false,
    };
  }
  if (status === "completed") {
    return {
      label: "TRIP COMPLETED",
      classes: "border-emerald-500/50 bg-emerald-500/15 text-emerald-300",
      pulse: false,
    };
  }
  return {
    label: "REQUEST RECEIVED · PENDING",
    classes:
      "border-[#D4FF24]/80 bg-[#D4FF24]/10 text-[#D4FF24] shadow-[0_0_18px_rgba(212,255,36,0.18)]",
    pulse: true,
  };
}

function getWhatsAppPillInfo(
  status?: DigitalKeyPassData["whatsappStatus"]
): { label: string; classes: string } | null {
  if (!status) return null;
  if (status === "delivered" || status === "read") {
    return {
      label: status === "read" ? "WhatsApp Alert Read" : "WhatsApp Alert Delivered",
      classes: "border-emerald-500/40 bg-emerald-500/10 text-emerald-300",
    };
  }
  if (status === "sent") {
    return {
      label: "WhatsApp Alert Sent",
      classes: "border-emerald-500/35 bg-emerald-500/10 text-emerald-300",
    };
  }
  if (status === "accepted") {
    return {
      label: "WhatsApp Alert Accepted by Meta",
      classes: "border-[#FF5A1F]/40 bg-[#FF5A1F]/10 text-[#FF5A1F]",
    };
  }
  if (status === "failed") {
    return {
      label: "WhatsApp Alert Failed (Request Saved)",
      classes: "border-rose-500/35 bg-rose-500/10 text-rose-300",
    };
  }
  return null;
}

export function BookingKeyPassExperience({
  data,
}: {
  data: DigitalKeyPassData;
}) {
  const [phase, setPhase] = useState<"animating" | "revealed">("animating");
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [cameraShake, setCameraShake] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const carActorRef = useRef<HTMLDivElement | null>(null);
  const letsGoRef = useRef<HTMLDivElement | null>(null);
  const fxRafRef = useRef<number | null>(null);
  const seqRafRef = useRef<number | null>(null);
  const timersRef = useRef<number[]>([]);
  const fxRunningRef = useRef(false);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    const id = window.setTimeout(() => setToastMsg(null), 2600);
    timersRef.current.push(id);
  }, []);

  const stopAllAnimations = useCallback(() => {
    if (fxRafRef.current !== null) cancelAnimationFrame(fxRafRef.current);
    if (seqRafRef.current !== null) cancelAnimationFrame(seqRafRef.current);
    timersRef.current.forEach((t) => clearTimeout(t));
    timersRef.current = [];
    fxRunningRef.current = false;
  }, []);

  const playEngineRev = useCallback(() => {
    if (!soundEnabled) return;
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return;
      const audioCtx = new AudioCtx();
      const now = audioCtx.currentTime;

      const osc1 = audioCtx.createOscillator();
      const osc2 = audioCtx.createOscillator();
      const gain = audioCtx.createGain();

      osc1.type = "sawtooth";
      osc2.type = "triangle";
      osc1.frequency.setValueAtTime(55, now);
      osc1.frequency.exponentialRampToValueAtTime(160, now + 0.45);
      osc1.frequency.exponentialRampToValueAtTime(95, now + 0.65);
      osc1.frequency.exponentialRampToValueAtTime(280, now + 1.35);
      osc1.frequency.exponentialRampToValueAtTime(110, now + 1.85);

      osc2.frequency.setValueAtTime(28, now);
      osc2.frequency.exponentialRampToValueAtTime(140, now + 1.35);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.09, now + 0.12);
      gain.gain.linearRampToValueAtTime(0.12, now + 1.15);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.9);

      osc1.connect(gain);
      osc2.connect(gain);
      gain.connect(audioCtx.destination);
      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + 1.95);
      osc2.stop(now + 1.95);
    } catch {
      // Ignore autoplay blocks gracefully
    }
  }, [soundEnabled]);

  const runLaunchSequence = useCallback(() => {
    stopAllAnimations();

    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      setPhase("revealed");
      return;
    }

    setPhase("animating");
    setCameraShake(false);

    // Wait a frame for overlay refs to mount
    const startId = window.setTimeout(() => {
      const canvas = canvasRef.current;
      const carActor = carActorRef.current;
      const letsGoHero = letsGoRef.current;
      if (!canvas || !carActor || !letsGoHero) {
        setPhase("revealed");
        return;
      }

      const ctx = canvas.getContext("2d");
      if (!ctx) {
        setPhase("revealed");
        return;
      }

      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;

      const particles: Particle[] = [];
      const skidTrails: SkidTrail[] = [];
      const speedLines: SpeedLine[] = Array.from({ length: 24 }, () => ({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        w: 90 + Math.random() * 200,
        speed: 14 + Math.random() * 22,
        alpha: 0.08 + Math.random() * 0.14,
      }));

      const spawnSmokeBurst = (x: number, y: number, count = 20) => {
        for (let i = 0; i < count; i++) {
          particles.push({
            kind: "smoke",
            x: x + (Math.random() - 0.5) * 26,
            y: y + (Math.random() - 0.5) * 16,
            vx: -2.2 - Math.random() * 4.5,
            vy: -0.8 - Math.random() * 2.2,
            r: 12 + Math.random() * 18,
            alpha: 0.42,
            decay: 0.014 + Math.random() * 0.012,
          });
        }
      };

      const spawnExhaustSparks = (x: number, y: number, count = 5) => {
        for (let i = 0; i < count; i++) {
          particles.push({
            kind: "spark",
            x,
            y: y + (Math.random() - 0.5) * 14,
            vx: -5 - Math.random() * 10,
            vy: (Math.random() - 0.5) * 4.5,
            r: 1.8 + Math.random() * 2.4,
            color: Math.random() > 0.45 ? "#FF5A1F" : "#D4FF24",
            alpha: 1,
            decay: 0.032 + Math.random() * 0.02,
          });
        }
      };

      fxRunningRef.current = true;
      const fxLoop = () => {
        if (!fxRunningRef.current) return;
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        for (const line of speedLines) {
          line.x -= line.speed;
          if (line.x + line.w < 0) {
            line.x = canvas.width + Math.random() * 100;
            line.y = Math.random() * canvas.height;
          }
          ctx.fillStyle = `rgba(255, 255, 255, ${line.alpha})`;
          ctx.fillRect(line.x, line.y, line.w, 1.2);
        }

        for (let i = skidTrails.length - 1; i >= 0; i--) {
          const t = skidTrails[i];
          const grad = ctx.createLinearGradient(t.x1, t.y, t.x2, t.y);
          grad.addColorStop(0, "rgba(255, 90, 31, 0)");
          grad.addColorStop(0.6, `rgba(255, 90, 31, ${t.alpha * 0.7})`);
          grad.addColorStop(1, `rgba(212, 255, 36, ${t.alpha})`);
          ctx.strokeStyle = grad;
          ctx.lineWidth = t.width;
          ctx.beginPath();
          ctx.moveTo(t.x1, t.y);
          ctx.lineTo(t.x2, t.y);
          ctx.stroke();

          t.alpha -= 0.016;
          if (t.alpha <= 0) skidTrails.splice(i, 1);
        }

        for (let i = particles.length - 1; i >= 0; i--) {
          const p = particles[i];
          p.x += p.vx;
          p.y += p.vy;
          p.alpha -= p.decay;
          if (p.alpha <= 0) {
            particles.splice(i, 1);
            continue;
          }
          ctx.save();
          ctx.globalAlpha = p.alpha;
          if (p.kind === "smoke") {
            p.r += 0.55;
            ctx.fillStyle = "rgba(180, 185, 205, 0.35)";
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
            ctx.fill();
          } else {
            ctx.fillStyle = p.color ?? "#FF5A1F";
            ctx.shadowColor = p.color ?? "#FF5A1F";
            ctx.shadowBlur = 10;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }

        fxRafRef.current = requestAnimationFrame(fxLoop);
      };
      fxRafRef.current = requestAnimationFrame(fxLoop);

      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const carW = carActor.offsetWidth || 360;
      const startX = -carW - 40;
      const revStopX = Math.max(12, vw * 0.04);
      const endX = vw + carW + 80;

      letsGoHero.style.clipPath = "inset(0 100% 0 0)";
      carActor.classList.add("wheels-spinning");
      carActor.classList.remove("rev-vibrate");
      carActor.style.transform = `translate3d(${startX}px, -50%, 0)`;

      playEngineRev();

      const t0 = performance.now();
      const phase1PullIn = 420;
      const phase1RevHold = 440;
      const phase2Launch = 1020;

      let revTriggered = false;
      let lastTrailX = revStopX;

      const step = (now: number) => {
        const elapsed = now - t0;

        if (elapsed < phase1PullIn) {
          const p = elapsed / phase1PullIn;
          const easeOut = 1 - Math.pow(1 - p, 3);
          const x = startX + (revStopX - startX) * easeOut;
          carActor.style.transform = `translate3d(${x}px, -50%, 0)`;
        } else if (elapsed < phase1PullIn + phase1RevHold) {
          carActor.style.transform = `translate3d(${revStopX}px, -50%, 0)`;
          if (!revTriggered) {
            revTriggered = true;
            carActor.classList.add("rev-vibrate");
            setCameraShake(true);
            spawnSmokeBurst(revStopX + carW * 0.22, vh * 0.5 + 32, 22);
            spawnExhaustSparks(revStopX + 12, vh * 0.5 + 16, 16);
          }
        } else if (elapsed < phase1PullIn + phase1RevHold + phase2Launch) {
          carActor.classList.remove("rev-vibrate");
          const p =
            (elapsed - phase1PullIn - phase1RevHold) / phase2Launch;
          const easeInOut =
            p < 0.35
              ? 2.8 * p * p
              : 1 - Math.pow(-2 * p + 2, 2.4) / 2;
          const x = revStopX + (endX - revStopX) * Math.min(easeInOut, 1);
          carActor.style.transform = `translate3d(${x}px, -50%, 0) skewX(-4deg)`;

          const rect = letsGoHero.getBoundingClientRect();
          const rearBumperX = x + carW * 0.14;
          if (rearBumperX > rect.left && rect.width > 0) {
            const revealedRatio = Math.min(
              1,
              Math.max(0, (rearBumperX - rect.left) / rect.width)
            );
            const clipRightPct = (1 - revealedRatio) * 100;
            letsGoHero.style.clipPath = `inset(0 ${clipRightPct.toFixed(2)}% 0 0)`;
          }

          if (x - lastTrailX > 10) {
            skidTrails.push({
              x1: lastTrailX,
              x2: rearBumperX,
              y: vh * 0.5 + 34,
              alpha: 0.9,
              width: 3.5,
            });
            skidTrails.push({
              x1: lastTrailX,
              x2: rearBumperX,
              y: vh * 0.5 + 44,
              alpha: 0.72,
              width: 2.4,
            });
            spawnExhaustSparks(rearBumperX, vh * 0.5 + 14, 3);
            lastTrailX = rearBumperX;
          }
        } else {
          letsGoHero.style.clipPath = "inset(0 0% 0 0)";
          carActor.classList.remove("wheels-spinning");
          const revealId = window.setTimeout(() => {
            fxRunningRef.current = false;
            setPhase("revealed");
          }, 260);
          timersRef.current.push(revealId);
          return;
        }

        seqRafRef.current = requestAnimationFrame(step);
      };

      seqRafRef.current = requestAnimationFrame(step);
    }, 30);

    timersRef.current.push(startId);
  }, [playEngineRev, stopAllAnimations]);

  useEffect(() => {
    runLaunchSequence();
    return () => stopAllAnimations();
    // Play once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleCopyRef = async () => {
    try {
      await navigator.clipboard.writeText(data.bookingRef);
      showToast(`Copied Booking ID: ${data.bookingRef}`);
    } catch {
      const temp = document.createElement("input");
      temp.value = data.bookingRef;
      document.body.appendChild(temp);
      temp.select();
      try {
        document.execCommand("copy");
      } catch {
        // Ignore
      }
      document.body.removeChild(temp);
      showToast(`Copied Booking ID: ${data.bookingRef}`);
    }
  };

  const statusBadge = getStatusBadgeInfo(data.bookingStatus);
  const waPill = getWhatsAppPillInfo(data.whatsappStatus);

  return (
    <div className="relative min-h-[75vh] bg-[#08090C] px-4 py-10 sm:px-6 sm:py-14">
      {/* Phase 1 & 2: Cinematic "LET'S GO" Car Launch Overlay */}
      {phase === "animating" && (
        <div
          className={`og-no-print fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-[#08090C] ${
            cameraShake ? "camera-shake" : ""
          }`}
        >
          <canvas
            ref={canvasRef}
            className="pointer-events-none fixed inset-0 z-20 h-full w-full"
          />

          <div className="pointer-events-none fixed inset-0 z-10 overflow-hidden">
            <div className="absolute left-1/2 top-1/2 h-56 w-[40rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#FF5A1F]/15 blur-[120px]" />
            <div className="og-horizon-grid absolute inset-x-[-20%] bottom-[-8%] h-[48vh]" />
          </div>

          <button
            type="button"
            onClick={() => {
              stopAllAnimations();
              setPhase("revealed");
            }}
            className="fixed right-5 top-5 z-50 rounded-full border border-[#262932] bg-[#15171D]/90 px-4 py-2 text-xs font-semibold text-white transition hover:border-[#FF5A1F] hover:text-[#FF5A1F]"
          >
            Skip
          </button>

          <div
            ref={letsGoRef}
            className="relative z-10 px-4 text-center"
            style={{ clipPath: "inset(0 100% 0 0)" }}
          >
            <div className="og-lets-go-text text-[4.25rem] uppercase tracking-tighter sm:text-[7rem] md:text-[9.5rem]">
              LET&apos;S GO
            </div>
            <div className="mt-1 font-mono text-[11px] font-bold uppercase tracking-[0.35em] text-[#FF5A1F] sm:text-xs">
              OGPANOOR RENTALS • ENGINE READY
            </div>
          </div>

          <div
            ref={carActorRef}
            className="fixed left-0 top-1/2 z-30 w-[260px] -translate-y-1/2 will-change-transform sm:w-[360px] md:w-[440px]"
            style={{ transform: "translate3d(-480px, -50%, 0)" }}
          >
            <svg
              viewBox="0 0 520 180"
              className="h-auto w-full drop-shadow-[0_18px_22px_rgba(0,0,0,0.95)]"
              fill="none"
              aria-hidden="true"
            >
              <defs>
                <linearGradient
                  id="ogCarBody"
                  x1="30"
                  y1="40"
                  x2="470"
                  y2="140"
                  gradientUnits="userSpaceOnUse"
                >
                  <stop offset="0%" stopColor="#1E2028" />
                  <stop offset="48%" stopColor="#0D0F14" />
                  <stop offset="82%" stopColor="#181B24" />
                  <stop offset="100%" stopColor="#FF5A1F" />
                </linearGradient>
                <linearGradient
                  id="ogBeam"
                  x1="430"
                  y1="102"
                  x2="520"
                  y2="112"
                  gradientUnits="userSpaceOnUse"
                >
                  <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
                  <stop offset="45%" stopColor="#D4FF24" stopOpacity="0.4" />
                  <stop offset="100%" stopColor="#D4FF24" stopOpacity="0" />
                </linearGradient>
                <linearGradient
                  id="ogUnderglow"
                  x1="80"
                  y1="148"
                  x2="410"
                  y2="148"
                  gradientUnits="userSpaceOnUse"
                >
                  <stop offset="0%" stopColor="#FF5A1F" stopOpacity="0.1" />
                  <stop offset="50%" stopColor="#D4FF24" stopOpacity="0.95" />
                  <stop offset="100%" stopColor="#FF5A1F" stopOpacity="0.1" />
                </linearGradient>
              </defs>
              <ellipse cx="250" cy="150" rx="175" ry="9" fill="url(#ogUnderglow)" />
              <polygon points="430,98 520,66 520,146 426,116" fill="url(#ogBeam)" />
              <path d="M52 88 L28 68 L68 72 L80 90 Z" fill="#FF5A1F" />
              <path
                d="M40 122 C38 106, 52 92, 82 88 L146 80 C180 54, 232 45, 290 49 C334 53, 368 70, 404 82 C436 90, 454 102, 460 118 C462 128, 456 138, 438 140 L404 140 C400 112, 350 112, 346 140 L152 140 C148 112, 98 112, 94 140 L58 140 C46 138, 42 132, 40 122 Z"
                fill="url(#ogCarBody)"
                stroke="#3F4252"
                strokeWidth="2"
              />
              <path
                d="M78 112 Q245 106 438 116"
                stroke="#FF5A1F"
                strokeWidth="2.8"
                strokeLinecap="round"
              />
              <path
                d="M156 80 C188 58, 234 52, 286 56 C320 59, 348 70, 372 82 L156 80 Z"
                fill="#08090C"
                stroke="#525565"
                strokeWidth="1.5"
              />
              <path d="M418 100 L450 105 L442 112 L414 107 Z" fill="#FFFFFF" />
              <path d="M44 100 L70 98 L66 105 L42 107 Z" fill="#FF5A1F" />
              <g>
                <circle cx="123" cy="136" r="24" fill="#08090C" stroke="#272A35" strokeWidth="4" />
                <path d="M108 128 A16 16 0 0 1 114 146" stroke="#FF5A1F" strokeWidth="5" strokeLinecap="round" />
                <g className="wheel-spin-group">
                  <circle cx="123" cy="136" r="15" fill="none" stroke="#D4FF24" strokeWidth="2" />
                  <line x1="123" y1="121" x2="123" y2="151" stroke="#A1A1AA" strokeWidth="2" />
                  <line x1="108" y1="136" x2="138" y2="136" stroke="#A1A1AA" strokeWidth="2" />
                </g>
              </g>
              <g>
                <circle cx="375" cy="136" r="24" fill="#08090C" stroke="#272A35" strokeWidth="4" />
                <path d="M360 128 A16 16 0 0 1 366 146" stroke="#FF5A1F" strokeWidth="5" strokeLinecap="round" />
                <g className="wheel-spin-group">
                  <circle cx="375" cy="136" r="15" fill="none" stroke="#D4FF24" strokeWidth="2" />
                  <line x1="375" y1="121" x2="375" y2="151" stroke="#A1A1AA" strokeWidth="2" />
                  <line x1="360" y1="136" x2="390" y2="136" stroke="#A1A1AA" strokeWidth="2" />
                </g>
              </g>
            </svg>
          </div>
        </div>
      )}

      {/* Phase 3: Motorsport Digital Key Pass */}
      <div className="mx-auto max-w-2xl">
        <div className="og-no-print mb-5 text-center">
          <div className="og-lets-go-text text-5xl uppercase tracking-tighter sm:text-6xl">
            LET&apos;S GO
          </div>
          <p className="mt-1 font-mono text-[11px] uppercase tracking-[0.26em] text-[#A6A8B0]">
            Your OGPANOOR RENTALS Booking Pass
          </p>
        </div>

        <div
          id="digital-key-pass"
          className="relative overflow-hidden rounded-3xl border border-[#FF5A1F]/45 bg-[#15171D] shadow-[0_0_50px_rgba(255,90,31,0.16)]"
        >
          <div className="h-1.5 w-full bg-gradient-to-r from-[#FF5A1F] via-[#D4FF24] to-[#FF5A1F]" />
          <div className="og-ticket-notch-left og-no-print" />
          <div className="og-ticket-notch-right og-no-print" />

          <div className="p-6 sm:p-8">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-dashed border-[#262932] pb-5">
              <div>
                <div className="flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-widest">
                  <span className="text-[#FF5A1F]">OGPANOOR RENTALS</span>
                  <span className="text-[#A6A8B0]/50">•</span>
                  <span className="text-[#A6A8B0]">DIGITAL KEY PASS</span>
                </div>
                <h1 className="og-print-ink mt-1 text-2xl font-black tracking-tight text-white sm:text-3xl">
                  {data.vehicleName ?? "Booking Request Received"}
                </h1>
                <p className="mt-1 font-mono text-xs text-[#A6A8B0]">
                  Booking ID:{" "}
                  <span className="og-print-ink font-extrabold tracking-wider text-[#D4FF24]">
                    {data.bookingRef}
                  </span>
                </p>
              </div>

              <div className="flex flex-col items-start gap-2 sm:items-end">
                <span
                  className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 font-mono text-[10px] font-extrabold uppercase tracking-widest ${statusBadge.classes}`}
                >
                  {statusBadge.pulse && (
                    <span className="h-2 w-2 animate-ping rounded-full bg-[#D4FF24]" />
                  )}
                  {statusBadge.label}
                </span>

                {waPill && (
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-mono text-[10px] font-bold ${waPill.classes}`}
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    {waPill.label}
                  </span>
                )}
              </div>
            </div>

            {data.hasPrivateDetails ? (
              <div className="grid grid-cols-1 items-center gap-5 pt-5 sm:grid-cols-12">
                <div className="space-y-3 sm:col-span-8">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-xl border border-[#262932] bg-[#08090C] p-3">
                      <p className="font-mono text-[10px] uppercase tracking-wider text-[#A6A8B0]">
                        Customer Name
                      </p>
                      <p className="og-print-ink mt-0.5 truncate text-sm font-bold text-white">
                        {data.customerName}
                      </p>
                    </div>
                    <div className="rounded-xl border border-[#262932] bg-[#08090C] p-3">
                      <p className="font-mono text-[10px] uppercase tracking-wider text-[#A6A8B0]">
                        Rental Type
                      </p>
                      <p className="og-print-ink mt-0.5 text-sm font-bold text-[#FF5A1F]">
                        {data.rentalType === "with_driver"
                          ? "With Driver"
                          : "Without Driver"}
                      </p>
                    </div>
                    <div className="rounded-xl border border-[#262932] bg-[#08090C] p-3">
                      <p className="font-mono text-[10px] uppercase tracking-wider text-[#A6A8B0]">
                        Pickup Date
                      </p>
                      <p className="og-print-ink mt-0.5 text-sm font-bold text-white">
                        {data.pickupDate ? formatDate(data.pickupDate) : "—"}
                      </p>
                    </div>
                    <div className="rounded-xl border border-[#262932] bg-[#08090C] p-3">
                      <p className="font-mono text-[10px] uppercase tracking-wider text-[#A6A8B0]">
                        Return Date
                      </p>
                      <p className="og-print-ink mt-0.5 text-sm font-bold text-white">
                        {data.returnDate ? formatDate(data.returnDate) : "—"}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between rounded-xl border border-[#D4FF24]/30 bg-[#08090C] p-3.5">
                    <div>
                      <p className="font-mono text-[10px] uppercase tracking-wider text-[#A6A8B0]">
                        Estimated Total (
                        {data.pricingModel === "per_km" && data.estimatedKm
                          ? `${data.estimatedKm} KM`
                          : `${data.totalDays ?? 1} ${(data.totalDays ?? 1) === 1 ? "Day" : "Days"}`}
                        )
                      </p>
                      <p className="text-[11px] text-[#A6A8B0]">
                        {data.rentalType === "with_driver" &&
                        (data.advanceRequired ?? 0) > 0
                          ? `Advance required: ${formatINR(data.advanceRequired ?? 0)} (manual verification)`
                          : "Cash payment only upon confirmation / pickup"}
                      </p>
                    </div>
                    <span className="og-print-ink tabular-nums text-2xl font-black text-[#D4FF24] sm:text-3xl">
                      {formatINR(data.totalAmount ?? 0)}
                    </span>
                  </div>
                </div>

                {/* Reference Key Badge (NOT a fake payment QR) */}
                <div className="flex flex-col items-center justify-center rounded-2xl border border-[#262932] bg-[#08090C] p-4 text-center sm:col-span-4">
                  <div className="flex h-24 w-24 items-center justify-center rounded-2xl border border-[#FF5A1F]/40 bg-[#15171D] text-[#D4FF24]">
                    <KeyRound className="h-11 w-11" strokeWidth={1.75} />
                  </div>
                  <p className="mt-2.5 font-mono text-[10px] font-bold uppercase tracking-widest text-[#D4FF24]">
                    Reference Pass
                  </p>
                  <p className="mt-0.5 font-mono text-[10px] text-[#A6A8B0]">
                    Show ID at pickup
                  </p>
                </div>
              </div>
            ) : (
              <div className="mt-5 rounded-xl border border-[#262932] bg-[#08090C] p-4 text-xs text-[#A6A8B0]">
                Thank you for choosing{" "}
                <strong className="text-white">OGPANOOR RENTALS</strong>. For
                customer privacy, personal booking details are only shown to the
                submitting session. Keep reference{" "}
                <strong className="font-mono text-[#D4FF24]">
                  {data.bookingRef}
                </strong>{" "}
                handy when our desk contacts you.
              </div>
            )}

            <div className="mt-5 space-y-2.5 border-t border-[#262932] pt-4 text-xs text-[#A6A8B0]">
              <div className="flex items-start gap-2.5 rounded-xl border border-[#262932] bg-[#08090C] p-3">
                <Banknote className="mt-0.5 h-4 w-4 shrink-0 text-[#D4FF24]" />
                <p>
                  <strong className="text-white">No automatic charge taken.</strong>{" "}
                  Admin manually reviews availability, verifies any advance
                  transfer, and confirms your booking.
                </p>
              </div>
              <div className="flex items-start gap-2.5 rounded-xl border border-[#262932] bg-[#08090C] p-3">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#FF5A1F]" />
                <p>
                  Dates are permanently locked once confirmed by our admin team.
                </p>
              </div>
              <div className="flex items-start gap-2.5 rounded-xl border border-[#262932] bg-[#08090C] p-3">
                <PhoneCall className="mt-0.5 h-4 w-4 shrink-0 text-[#FF5A1F]" />
                <p>
                  {data.rentalType === "with_driver"
                    ? "Our desk will share driver contact details prior to pickup."
                    : "Please bring your original valid driving license at pickup."}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="og-no-print mt-6 flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={runLaunchSequence}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#D4FF24]/50 bg-[#15171D] px-4 py-2 text-xs font-bold text-[#D4FF24] transition hover:bg-[#1E212B] sm:text-sm"
          >
            <RotateCcw className="h-4 w-4" />
            Replay Car Animation
          </button>
          <button
            type="button"
            onClick={() => setSoundEnabled((prev) => !prev)}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#262932] bg-[#15171D] px-3.5 py-2 font-mono text-xs font-semibold text-[#A6A8B0] transition hover:border-[#FF5A1F] hover:text-white"
          >
            {soundEnabled ? (
              <Volume2 className="h-4 w-4 text-[#D4FF24]" />
            ) : (
              <VolumeX className="h-4 w-4" />
            )}
            SFX: {soundEnabled ? "ON" : "OFF"}
          </button>
          <button
            type="button"
            onClick={handleCopyRef}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#262932] bg-[#15171D] px-4 py-2 text-xs font-bold text-white transition hover:border-[#FF5A1F] sm:text-sm"
          >
            <Copy className="h-4 w-4 text-[#FF5A1F]" />
            Copy Booking ID
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#FF5A1F] px-4 py-2 text-xs font-bold text-white shadow-lg shadow-[#FF5A1F]/25 transition hover:bg-[#FF6E3A] sm:text-sm"
          >
            <Printer className="h-4 w-4" />
            Print / Save Pass
          </button>
          <Link
            href="/cars"
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#262932] bg-[#08090C] px-4 py-2 text-xs font-bold text-[#A6A8B0] transition hover:border-[#FF5A1F] hover:text-white sm:text-sm"
          >
            <ArrowLeft className="h-4 w-4" />
            Book Another Car
          </Link>
        </div>
      </div>

      {/* Toast */}
      {toastMsg && (
        <div className="og-no-print fixed bottom-5 right-5 z-[70] flex items-center gap-2.5 rounded-2xl border border-[#D4FF24]/50 bg-[#15171D] px-4 py-3 text-xs font-semibold text-white shadow-2xl sm:text-sm">
          <span className="h-2 w-2 rounded-full bg-[#D4FF24]" />
          <span>{toastMsg}</span>
        </div>
      )}
    </div>
  );
}
