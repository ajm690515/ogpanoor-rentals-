"use client";

import { useState, useTransition } from "react";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";
import { verifyBookingAdvancePayment } from "@/lib/actions/admin-bookings";
import type { AdvanceVerificationStatus } from "@/types/domain";
import { formatINR } from "@/lib/utils/format";

export function AdvanceVerificationControls({
  bookingId,
  currentStatus,
  advanceAmount,
}: {
  bookingId: string;
  currentStatus: AdvanceVerificationStatus;
  advanceAmount: number;
}) {
  const [isPending, startTransition] = useTransition();
  const [recordInLedger, setRecordInLedger] = useState(advanceAmount > 0);
  const [message, setMessage] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);

  function handleDecision(decision: "verified" | "rejected") {
    setMessage(null);
    startTransition(async () => {
      const res = await verifyBookingAdvancePayment(
        bookingId,
        decision,
        decision === "verified" ? recordInLedger : false
      );
      if (res.error) {
        setMessage({ type: "error", text: res.error });
      } else if (res.success) {
        setMessage({ type: "success", text: res.success });
      }
    });
  }

  return (
    <div className="space-y-3 border-t border-slate-100 pt-4">
      {message && (
        <div
          className={`rounded-xl border px-3 py-2 text-xs font-medium ${
            message.type === "error"
              ? "border-rose-200 bg-rose-50 text-rose-800"
              : "border-emerald-200 bg-emerald-50 text-emerald-800"
          }`}
        >
          {message.text}
        </div>
      )}

      {advanceAmount > 0 && currentStatus !== "verified" && (
        <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-700">
          <input
            type="checkbox"
            checked={recordInLedger}
            onChange={(e) => setRecordInLedger(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
          />
          Also record {formatINR(advanceAmount)} advance in payment ledger when
          verifying
        </label>
      )}

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={isPending || currentStatus === "verified"}
          onClick={() => handleDecision("verified")}
          className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-emerald-600 px-4 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
        >
          {isPending ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <CheckCircle2 className="h-3.5 w-3.5" />
          )}
          {currentStatus === "verified"
            ? "Advance Verified"
            : "Verify Advance Payment"}
        </button>

        <button
          type="button"
          disabled={isPending || currentStatus === "rejected"}
          onClick={() => handleDecision("rejected")}
          className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-4 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
        >
          <XCircle className="h-3.5 w-3.5" />
          Reject Proof
        </button>
      </div>
    </div>
  );
}
