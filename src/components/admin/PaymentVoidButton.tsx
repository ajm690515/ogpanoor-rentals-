"use client";

import { useState } from "react";
import { Ban, Loader2 } from "lucide-react";
import { voidCashPayment } from "@/lib/actions/payments";

export function PaymentVoidButton({
  paymentId,
  bookingId,
}: {
  paymentId: string;
  bookingId: string;
}) {
  const [loading, setLoading] = useState(false);

  async function handleVoid() {
    const confirmed = window.confirm(
      "Void this cash entry? It stays visible for audit history and will no longer count toward the booking payment status."
    );
    if (!confirmed) return;

    setLoading(true);
    const result = await voidCashPayment(paymentId, bookingId);
    if (result.error) {
      window.alert(result.error);
    }
    setLoading(false);
  }

  return (
    <button
      type="button"
      disabled={loading}
      onClick={handleVoid}
      className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 text-[11px] font-medium text-slate-600 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 disabled:opacity-50"
    >
      {loading ? (
        <Loader2 className="h-3 w-3 animate-spin" />
      ) : (
        <Ban className="h-3 w-3" />
      )}
      Void
    </button>
  );
}
