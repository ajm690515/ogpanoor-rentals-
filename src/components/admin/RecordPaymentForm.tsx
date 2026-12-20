"use client";

import { useActionState, useEffect, useState } from "react";
import { AlertCircle, Banknote, CheckCircle2, Loader2 } from "lucide-react";
import {
  recordCashPayment,
  type PaymentActionState,
} from "@/lib/actions/payments";
import {
  PAYMENT_TYPES,
  PAYMENT_TYPE_LABELS,
  type CashPaymentType,
} from "@/lib/validation/payment";
import { getTodayIST } from "@/lib/utils/format";

const initialState: PaymentActionState = {};

export function RecordPaymentForm({
  bookingId,
  balanceDue,
}: {
  bookingId: string;
  balanceDue: number;
}) {
  const [state, formAction, isPending] = useActionState(
    recordCashPayment,
    initialState
  );
  const [amount, setAmount] = useState(
    balanceDue > 0 ? String(Math.round(balanceDue)) : ""
  );
  const [paymentType, setPaymentType] = useState<CashPaymentType>(
    balanceDue > 0 ? "rental_balance" : "deposit"
  );
  const [idempotencyKey, setIdempotencyKey] = useState("");
  const today = getTodayIST();

  useEffect(() => {
    setIdempotencyKey(crypto.randomUUID());
  }, [state.success]);

  return (
    <form action={formAction} className="space-y-3.5">
      <input type="hidden" name="bookingId" value={bookingId} />
      <input type="hidden" name="idempotencyKey" value={idempotencyKey} />

      {state.error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <p>{state.error}</p>
        </div>
      )}

      {state.success && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          <p>{state.success}</p>
        </div>
      )}

      <label className="block">
        <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-600">
          Entry Type
        </span>
        <select
          name="paymentType"
          value={paymentType}
          onChange={(e) => setPaymentType(e.target.value as CashPaymentType)}
          className="mt-1 h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none focus:border-amber-500"
        >
          {PAYMENT_TYPES.map((t) => (
            <option key={t} value={t}>
              {PAYMENT_TYPE_LABELS[t]}
            </option>
          ))}
        </select>
      </label>

      <label className="block">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-600">
            Amount (₹ INR) *
          </span>
          {balanceDue > 0 && (
            <button
              type="button"
              onClick={() => setAmount(String(Math.round(balanceDue)))}
              className="text-[11px] font-medium text-amber-700 hover:underline"
            >
              Fill balance (₹{balanceDue.toLocaleString("en-IN")})
            </button>
          )}
        </div>
        <input
          type="number"
          name="amount"
          min={1}
          step="1"
          required
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="e.g. 2000"
          className="mt-1 h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none focus:border-amber-500"
        />
      </label>

      <div className="grid grid-cols-2 gap-3">
        <label className="block">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-600">
            Date Received *
          </span>
          <input
            type="date"
            name="paidAt"
            defaultValue={today}
            required
            className="mt-1 h-10 w-full rounded-xl border border-slate-300 bg-white px-2.5 text-xs text-slate-900 outline-none focus:border-amber-500"
          />
        </label>

        <label className="block">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-600">
            Receipt # (opt)
          </span>
          <input
            type="text"
            name="receiptNumber"
            placeholder="REC-001"
            className="mt-1 h-10 w-full rounded-xl border border-slate-300 bg-white px-2.5 font-mono text-xs uppercase text-slate-900 outline-none focus:border-amber-500"
          />
        </label>
      </div>

      <label className="block">
        <input
          type="text"
          name="notes"
          maxLength={300}
          placeholder="Optional note (e.g. Paid at Panoor desk)"
          className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs text-slate-900 outline-none focus:border-amber-500 focus:bg-white"
        />
      </label>

      <button
        type="submit"
        disabled={isPending}
        className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-60"
      >
        {isPending ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Recording…
          </>
        ) : (
          <>
            <Banknote className="h-4 w-4" />
            Record Cash Entry
          </>
        )}
      </button>
    </form>
  );
}
