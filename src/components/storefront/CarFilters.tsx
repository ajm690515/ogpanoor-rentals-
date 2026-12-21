"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { RotateCcw } from "lucide-react";

const SEATS_OPTIONS = [
  { value: "All", label: "All Seating" },
  { value: "5", label: "5 Seater" },
  { value: "7", label: "7 Seater" },
];
const TRANSMISSIONS = ["All", "Automatic", "Manual"];
const FUELS = ["All", "Petrol", "Diesel"];

export function CarFilters() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const currentSeats = searchParams.get("seats") ?? "All";
  const currentTransmission = searchParams.get("transmission") ?? "All";
  const currentFuel = searchParams.get("fuel") ?? "All";
  const pickup = searchParams.get("pickup") ?? "";
  const returnDate = searchParams.get("return") ?? "";

  function updateParam(key: string, value: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (!value || value === "All") {
      params.delete(key);
    } else {
      params.set(key, value);
    }
    const qs = params.toString();
    router.push(qs ? `/cars?${qs}` : "/cars");
  }

  function resetAll() {
    router.push("/cars");
  }

  return (
    <div className="rounded-xl border border-[#262932] bg-[#15171D] p-4 sm:p-5">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <label className="flex flex-col gap-1.5">
          <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#A6A8B0]">
            Pickup
          </span>
          <input
            type="date"
            value={pickup}
            onChange={(e) => updateParam("pickup", e.target.value)}
            className="h-11 rounded-lg border border-[#262932] bg-[#08090C] px-3 text-sm text-white outline-none focus:border-[#FF5A1F]"
          />
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#A6A8B0]">
            Return
          </span>
          <input
            type="date"
            value={returnDate}
            onChange={(e) => updateParam("return", e.target.value)}
            className="h-11 rounded-lg border border-[#262932] bg-[#08090C] px-3 text-sm text-white outline-none focus:border-[#FF5A1F]"
          />
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#A6A8B0]">
            Seating
          </span>
          <select
            value={currentSeats}
            onChange={(e) => updateParam("seats", e.target.value)}
            className="h-11 rounded-lg border border-[#262932] bg-[#08090C] px-3 text-sm text-white outline-none focus:border-[#FF5A1F]"
          >
            {SEATS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#A6A8B0]">
            Transmission
          </span>
          <select
            value={currentTransmission}
            onChange={(e) => updateParam("transmission", e.target.value)}
            className="h-11 rounded-lg border border-[#262932] bg-[#08090C] px-3 text-sm text-white outline-none focus:border-[#FF5A1F]"
          >
            {TRANSMISSIONS.map((t) => (
              <option key={t} value={t}>
                {t === "All" ? "Any Transmission" : t}
              </option>
            ))}
          </select>
        </label>

        <div className="flex items-end gap-2">
          <label className="flex flex-1 flex-col gap-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#A6A8B0]">
              Fuel
            </span>
            <select
              value={currentFuel}
              onChange={(e) => updateParam("fuel", e.target.value)}
              className="h-11 rounded-lg border border-[#262932] bg-[#08090C] px-3 text-sm text-white outline-none focus:border-[#FF5A1F]"
            >
              {FUELS.map((f) => (
                <option key={f} value={f}>
                  {f === "All" ? "Any Fuel" : f}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            onClick={resetAll}
            title="Reset filters"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-[#262932] bg-[#08090C] text-[#A6A8B0] transition hover:border-[#FF5A1F] hover:text-white"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
