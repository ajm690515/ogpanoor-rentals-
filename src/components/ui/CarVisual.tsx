import type { Car, CarCategory } from "@/types/domain";
import { cn } from "@/lib/utils/cn";

const TONE_CLASSES: Record<Car["accentTone"], string> = {
  slate: "from-slate-900 via-slate-800 to-slate-700",
  amber: "from-stone-900 via-amber-950 to-stone-800",
  emerald: "from-slate-900 via-emerald-950 to-slate-800",
  indigo: "from-slate-950 via-indigo-950 to-slate-800",
  zinc: "from-zinc-900 via-neutral-800 to-zinc-700",
  stone: "from-stone-800 via-neutral-800 to-stone-700",
};

function VehicleSilhouette({ category }: { category: CarCategory }) {
  if (category === "SUV" || category === "MPV") {
    return (
      <svg
        viewBox="0 0 360 140"
        fill="none"
        className="w-full max-w-[300px] h-auto drop-shadow-[0_18px_20px_rgba(0,0,0,0.45)]"
        aria-hidden="true"
      >
        <ellipse cx="180" cy="116" rx="145" ry="10" fill="rgba(0,0,0,0.35)" />
        <path
          d="M42 88 L46 66 C48 58 55 54 64 53 L106 50 L138 28 C144 24 152 22 160 22 L262 22 C272 22 280 26 286 34 L306 55 L322 61 C328 63 332 69 332 76 L332 88 C332 94 327 98 321 98 L302 98 C302 82 289 70 273 70 C257 70 244 82 244 98 L130 98 C130 82 117 70 101 70 C85 70 72 82 72 98 L52 98 C46 98 42 94 42 88 Z"
          fill="url(#bodyGrad)"
          stroke="rgba(255,255,255,0.22)"
          strokeWidth="1.5"
        />
        <path
          d="M116 51 L142 32 C146 29 152 28 158 28 L206 28 L206 51 Z"
          fill="rgba(15,23,42,0.58)"
          stroke="rgba(255,255,255,0.14)"
          strokeWidth="1"
        />
        <path
          d="M214 28 L260 28 C268 28 274 31 278 36 L292 51 L214 51 Z"
          fill="rgba(15,23,42,0.58)"
          stroke="rgba(255,255,255,0.14)"
          strokeWidth="1"
        />
        <circle cx="101" cy="96" r="21" fill="#0F172A" />
        <circle cx="101" cy="96" r="12" fill="#334155" />
        <circle cx="101" cy="96" r="5" fill="#94A3B8" />
        <circle cx="273" cy="96" r="21" fill="#0F172A" />
        <circle cx="273" cy="96" r="12" fill="#334155" />
        <circle cx="273" cy="96" r="5" fill="#94A3B8" />
        <rect x="46" y="67" width="16" height="6" rx="3" fill="#FBBF24" fillOpacity="0.9" />
        <rect x="316" y="64" width="14" height="6" rx="3" fill="#EF4444" fillOpacity="0.85" />
        <defs>
          <linearGradient id="bodyGrad" x1="42" y1="22" x2="332" y2="98" gradientUnits="userSpaceOnUse">
            <stop stopColor="#E2E8F0" />
            <stop offset="0.55" stopColor="#94A3B8" />
            <stop offset="1" stopColor="#475569" />
          </linearGradient>
        </defs>
      </svg>
    );
  }

  if (category === "Sedan") {
    return (
      <svg
        viewBox="0 0 360 140"
        fill="none"
        className="w-full max-w-[300px] h-auto drop-shadow-[0_18px_20px_rgba(0,0,0,0.45)]"
        aria-hidden="true"
      >
        <ellipse cx="180" cy="116" rx="146" ry="9" fill="rgba(0,0,0,0.35)" />
        <path
          d="M36 90 L40 70 C42 62 50 58 59 57 L108 53 L148 31 C156 27 166 25 176 25 L234 25 C246 25 256 30 264 38 L286 56 L316 61 C324 63 330 69 330 77 L330 90 C330 95 326 98 320 98 L298 98 C298 83 286 71 271 71 C256 71 244 83 244 98 L126 98 C126 83 114 71 99 71 C84 71 72 83 72 98 L46 98 C40 98 36 95 36 90 Z"
          fill="url(#sedanGrad)"
          stroke="rgba(255,255,255,0.22)"
          strokeWidth="1.5"
        />
        <path
          d="M122 53 L154 34 C159 31 166 30 173 30 L198 30 L198 53 Z"
          fill="rgba(15,23,42,0.58)"
        />
        <path
          d="M206 30 L232 30 C242 30 250 34 257 41 L270 53 L206 53 Z"
          fill="rgba(15,23,42,0.58)"
        />
        <circle cx="99" cy="96" r="20" fill="#0F172A" />
        <circle cx="99" cy="96" r="11" fill="#334155" />
        <circle cx="99" cy="96" r="4.5" fill="#94A3B8" />
        <circle cx="271" cy="96" r="20" fill="#0F172A" />
        <circle cx="271" cy="96" r="11" fill="#334155" />
        <circle cx="271" cy="96" r="4.5" fill="#94A3B8" />
        <rect x="42" y="68" width="18" height="5" rx="2.5" fill="#FBBF24" fillOpacity="0.9" />
        <rect x="314" y="66" width="13" height="5" rx="2.5" fill="#EF4444" fillOpacity="0.85" />
        <defs>
          <linearGradient id="sedanGrad" x1="36" y1="25" x2="330" y2="98" gradientUnits="userSpaceOnUse">
            <stop stopColor="#E2E8F0" />
            <stop offset="0.55" stopColor="#94A3B8" />
            <stop offset="1" stopColor="#475569" />
          </linearGradient>
        </defs>
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 360 140"
      fill="none"
      className="w-full max-w-[290px] h-auto drop-shadow-[0_18px_20px_rgba(0,0,0,0.45)]"
      aria-hidden="true"
    >
      <ellipse cx="180" cy="116" rx="134" ry="9" fill="rgba(0,0,0,0.35)" />
      <path
        d="M52 90 L56 68 C58 60 65 56 74 55 L116 52 L148 31 C154 27 162 25 170 25 L242 25 C254 25 264 31 271 41 L296 63 C304 68 308 75 308 83 L308 90 C308 95 304 98 298 98 L282 98 C282 83 270 71 255 71 C240 71 228 83 228 98 L138 98 C138 83 126 71 111 71 C96 71 84 83 84 98 L62 98 C56 98 52 95 52 90 Z"
        fill="url(#hatchGrad)"
        stroke="rgba(255,255,255,0.22)"
        strokeWidth="1.5"
      />
      <path
        d="M128 52 L152 35 C156 32 162 30 168 30 L196 30 L196 52 Z"
        fill="rgba(15,23,42,0.58)"
      />
      <path
        d="M204 30 L238 30 C248 30 256 35 262 43 L272 52 L204 52 Z"
        fill="rgba(15,23,42,0.58)"
      />
      <circle cx="111" cy="96" r="20" fill="#0F172A" />
      <circle cx="111" cy="96" r="11" fill="#334155" />
      <circle cx="111" cy="96" r="4.5" fill="#94A3B8" />
      <circle cx="255" cy="96" r="20" fill="#0F172A" />
      <circle cx="255" cy="96" r="11" fill="#334155" />
      <circle cx="255" cy="96" r="4.5" fill="#94A3B8" />
      <rect x="57" y="68" width="16" height="5" rx="2.5" fill="#FBBF24" fillOpacity="0.9" />
      <rect x="292" y="66" width="13" height="5" rx="2.5" fill="#EF4444" fillOpacity="0.85" />
      <defs>
        <linearGradient id="hatchGrad" x1="52" y1="25" x2="308" y2="98" gradientUnits="userSpaceOnUse">
          <stop stopColor="#E2E8F0" />
          <stop offset="0.55" stopColor="#94A3B8" />
          <stop offset="1" stopColor="#475569" />
        </linearGradient>
      </defs>
    </svg>
  );
}

export function CarVisual({
  car,
  className,
  showPlate = false,
}: {
  car: Pick<Car, "brand" | "category" | "year" | "accentTone" | "plateNumber">;
  className?: string;
  showPlate?: boolean;
}) {
  return (
    <div
      className={cn(
        "relative flex items-center justify-center overflow-hidden bg-gradient-to-br p-6",
        TONE_CLASSES[car.accentTone],
        className
      )}
    >
      {/* Subtle overhead showroom glow */}
      <div className="pointer-events-none absolute -top-12 left-1/2 h-36 w-3/4 -translate-x-1/2 rounded-full bg-amber-400/10 blur-2xl" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent" />

      <div className="relative z-10 flex w-full flex-col items-center justify-center">
        <VehicleSilhouette category={car.category} />
      </div>

      <span className="absolute left-3.5 top-3.5 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-medium tracking-wide text-slate-200 backdrop-blur-sm">
        {car.year} · {car.category}
      </span>

      {showPlate ? (
        <span className="absolute bottom-3 right-3.5 rounded bg-white/95 px-2 py-0.5 font-mono text-[10px] font-semibold tracking-wider text-slate-900 shadow-sm">
          {car.plateNumber}
        </span>
      ) : (
        <span className="absolute bottom-3 right-3.5 text-[10px] font-medium uppercase tracking-widest text-white/40">
          Photo Placeholder
        </span>
      )}
    </div>
  );
}
