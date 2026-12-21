"use client";

import { useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Play,
  XCircle,
  CheckCheck,
  Ban,
} from "lucide-react";
import type { BookingStatus } from "@/types/domain";
import { updateBookingStatus } from "@/lib/actions/admin-bookings";

const ACTION_CONFIG: Record<
  BookingStatus,
  { next: BookingStatus; label: string; style: string; icon: "check" | "reject" | "cancel" | "play" | "complete" }[]
> = {
  pending: [
    {
      next: "confirmed",
      label: "Confirm Booking",
      style: "bg-emerald-600 text-white hover:bg-emerald-700",
      icon: "check",
    },
    {
      next: "rejected",
      label: "Reject Request",
      style: "border border-rose-200 bg-white text-rose-700 hover:bg-rose-50",
      icon: "reject",
    },
    {
      next: "cancelled",
      label: "Cancel",
      style: "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50",
      icon: "cancel",
    },
  ],
  awaiting_payment: [
    {
      next: "confirmed",
      label: "Confirm Manually",
      style: "bg-emerald-600 text-white hover:bg-emerald-700",
      icon: "check",
    },
    {
      next: "cancelled",
      label: "Cancel Hold & Release Dates",
      style: "border border-rose-200 bg-white text-rose-700 hover:bg-rose-50",
      icon: "cancel",
    },
  ],
  confirmed: [
    {
      next: "active",
      label: "Mark Picked Up (Active)",
      style: "bg-indigo-600 text-white hover:bg-indigo-700",
      icon: "play",
    },
    {
      next: "completed",
      label: "Mark Completed",
      style: "bg-slate-900 text-white hover:bg-slate-800",
      icon: "complete",
    },
    {
      next: "cancelled",
      label: "Cancel Booking",
      style: "border border-rose-200 bg-white text-rose-700 hover:bg-rose-50",
      icon: "cancel",
    },
  ],
  active: [
    {
      next: "completed",
      label: "Mark Returned (Completed)",
      style: "bg-emerald-600 text-white hover:bg-emerald-700",
      icon: "complete",
    },
  ],
  completed: [],
  rejected: [],
  cancelled: [],
  expired: [],
};

function ActionIcon({ icon }: { icon: string }) {
  switch (icon) {
    case "check":
      return <CheckCircle2 className="h-4 w-4" />;
    case "reject":
      return <XCircle className="h-4 w-4" />;
    case "play":
      return <Play className="h-4 w-4" />;
    case "complete":
      return <CheckCheck className="h-4 w-4" />;
    default:
      return <Ban className="h-4 w-4" />;
  }
}

export function BookingStatusControls({
  bookingId,
  currentStatus,
}: {
  bookingId: string;
  currentStatus: BookingStatus;
}) {
  const [busyStatus, setBusyStatus] = useState<BookingStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const actions = ACTION_CONFIG[currentStatus] ?? [];

  async function handleTransition(next: BookingStatus) {
    setError(null);
    setSuccess(null);
    setBusyStatus(next);
    const result = await updateBookingStatus(bookingId, next);
    if (result.error) {
      setError(result.error);
    } else if (result.success) {
      setSuccess(result.success);
    }
    setBusyStatus(null);
  }

  return (
    <div className="space-y-3">
      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <p>{error}</p>
        </div>
      )}

      {success && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          <p>{success}</p>
        </div>
      )}

      {actions.length === 0 ? (
        <p className="text-xs text-slate-500">
          This booking is in a final state (<strong>{currentStatus}</strong>).
          No further booking status changes are available.
        </p>
      ) : (
        <div className="flex flex-wrap gap-2.5">
          {actions.map((item) => (
            <button
              key={item.next}
              type="button"
              disabled={busyStatus !== null}
              onClick={() => handleTransition(item.next)}
              className={`inline-flex h-10 items-center gap-2 rounded-xl px-4 text-xs font-semibold transition disabled:opacity-60 ${item.style}`}
            >
              {busyStatus === item.next ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ActionIcon icon={item.icon} />
              )}
              {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
