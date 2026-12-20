"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { CalendarDays, Search } from "lucide-react";
import { addDays, getTodayIST } from "@/lib/utils/format";

export function QuickSearchForm() {
  const router = useRouter();
  const today = getTodayIST();
  const [pickup, setPickup] = useState(addDays(today, 1));
  const [returnDate, setReturnDate] = useState(addDays(today, 3));
  const [seats, setSeats] = useState("All");
  const [error, setError] = useState("");

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!pickup || !returnDate || returnDate <= pickup) {
      setError("Return date must be after the pickup date.");
      return;
    }
    setError("");
    const params = new URLSearchParams({ pickup, return: returnDate });
    if (seats !== "All") params.set("seats", seats);
    router.push(`/cars?${params.toString()}`);
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-white/15 bg-neutral-900/90 p-4 shadow-2xl backdrop-blur-md sm:p-5"
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <label className="flex flex-col gap-1.5">
          <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-widest text-amber-400">
            <CalendarDays className="h-3.5 w-3.5" />
            Pickup Date
          </span>
          <input
            type="date"
            min={today}
            value={pickup}
            onChange={(e) => {
              const next = e.target.value;
              setPickup(next);
              if (returnDate <= next) {
                setReturnDate(addDays(next, 1));
              }
            }}
            className="h-11 rounded-xl border border-white/15 bg-neutral-950 px-3 text-sm font-medium text-white outline-none transition focus:border-amber-400 focus:ring-2 focus:ring-amber-400/20"
            required
          />
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-widest text-amber-400">
            <CalendarDays className="h-3.5 w-3.5" />
            Return Date
          </span>
          <input
            type="date"
            min={addDays(pickup, 1)}
            value={returnDate}
            onChange={(e) => setReturnDate(e.target.value)}
            className="h-11 rounded-xl border border-white/15 bg-neutral-950 px-3 text-sm font-medium text-white outline-none transition focus:border-amber-400 focus:ring-2 focus:ring-amber-400/20"
            required
          />
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="text-[11px] font-semibold uppercase tracking-widest text-amber-400">
            Seating Capacity
          </span>
          <select
            value={seats}
            onChange={(e) => setSeats(e.target.value)}
            className="h-11 rounded-xl border border-white/15 bg-neutral-950 px-3 text-sm font-medium text-white outline-none transition focus:border-amber-400 focus:ring-2 focus:ring-amber-400/20"
          >
            <option value="All">All Cars (5 &amp; 7 Seater)</option>
            <option value="5">5 Seater Cars</option>
            <option value="7">7 Seater Cars</option>
          </select>
        </label>

        <div className="flex flex-col justify-end">
          <button
            type="submit"
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 px-5 text-sm font-bold text-neutral-950 shadow-lg shadow-amber-500/20 transition hover:from-amber-300 hover:to-amber-400"
          >
            <Search className="h-4 w-4" />
            Check Availability
          </button>
        </div>
      </div>

      {error && (
        <p className="mt-3 text-xs font-medium text-rose-400">{error}</p>
      )}
    </form>
  );
}
