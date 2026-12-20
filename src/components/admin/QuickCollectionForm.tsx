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
import { formatINR, getTodayIST } from "@/lib/utils/format";

export interface CollectionBookingOption {
  id: string;
  bookingRef: string;
  customerName: string;
  carName: string;
  totalAmount: number;
  balanceDue: number;
}

const initialState: PaymentActionState = {};

export function QuickCollectionForm({
  bookings,
}: {
  bookings: CollectionBookingOption[];
}) {
  const [state, formAction, isPending] = useActionState(
    recordCashPayment,
    initialState
  );
  const [selectedId, setSelectedId] = useState(bookings[0]?.id ?? "");
  const [paymentType, setPaymentType] = useState<CashPaymentType>("advance");
  const [amount, setAmount] = useState("");
  const [idempotencyKey, setIdempotencyKey] = useState("");

  useEffect(() => {
    setIdempotencyKey(crypto.randomUUID());
  }, [state.success]);

  const selected = bookings.find((b) => b.id === selectedId);
  const today = getTodayIST();

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="idempotencyKey" value={idempotencyKey} />

      {state.error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <p>{state.error}</p>
        </div>
      )}

      {state.success && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <p>{state.success}</p>
        </div>
      )}

      {bookings.length === 0 ? (
        <p className="rounded-xl bg-slate-50 p-4 text-xs text-slate-500">
          Create a booking first to record cash collections against it.
        </p>
      ) : (
        <>
          <label className="block">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-600">
              Select Booking *
            </span>
            <select
              name="bookingId"
              value={selectedId}
              onChange={(e) => {
                setSelectedId(e.target.value);
                setAmount("");
              }}
              className="mt-1 h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-xs text-slate-900 outline-none focus:border-amber-500"
            >
              {bookings.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.bookingRef} — {b.customerName} ({b.carName}) · Due{" "}
                  {formatINR(b.balanceDue)}
                </option>
              ))}
            </select>
          </label>

          {selected && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">
              <p className="font-semibold text-slate-900">
                {selected.customerName} · {selected.carName}
              </p>
              <p className="mt-0.5">
                Total: <strong>{formatINR(selected.totalAmount)}</strong> ·
                Balance Due:{" "}
                <strong className="text-amber-700">
                  {formatINR(selected.balanceDue)}
                </strong>
              </p>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-600">
                Entry Type
              </span>
              <select
                name="paymentType"
                value={paymentType}
                onChange={(e) =>
                  setPaymentType(e.target.value as CashPaymentType)
                }
                className="mt-1 h-10 w-full rounded-xl border border-slate-300 bg-white px-2.5 text-xs text-slate-900 outline-none focus:border-amber-500"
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
                  Amount (₹) *
                </span>
                {selected && selected.balanceDue > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      setAmount(String(Math.round(selected.balanceDue)))
                    }
                    className="text-[10px] font-semibold text-amber-700 hover:underline"
                  >
                    Fill due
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
                placeholder="2000"
                className="mt-1 h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none focus:border-amber-500"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-600">
                Payment Date *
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

          <input
            type="text"
            name="notes"
            maxLength={300}
            placeholder="Optional payment note"
            className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs text-slate-900 outline-none focus:border-amber-500 focus:bg-white"
          />

          <button
            type="submit"
            disabled={isPending}
            className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
          >
            {isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Banknote className="h-4 w-4" />
            )}
            Record Cash Received
          </button>
        </>
      )}
    </form>
  );
}
