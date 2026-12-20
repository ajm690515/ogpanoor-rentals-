"use client";

import { useActionState } from "react";
import { AlertCircle, CheckCircle2, Loader2, Plus } from "lucide-react";
import {
  createExpense,
  type ExpenseActionState,
} from "@/lib/actions/expenses";
import {
  EXPENSE_CATEGORIES,
  EXPENSE_CATEGORY_LABELS,
} from "@/lib/validation/expense";
import { getTodayIST } from "@/lib/utils/format";

const initialState: ExpenseActionState = {};

export function ExpenseForm({
  cars,
}: {
  cars: { id: string; name: string; plateNumber: string }[];
}) {
  const [state, formAction, isPending] = useActionState(
    createExpense,
    initialState
  );
  const today = getTodayIST();

  return (
    <form action={formAction} className="space-y-4">
      {state.error && (
        <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          {state.error}
        </div>
      )}
      {state.success && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {state.success}
        </div>
      )}

      <label className="block">
        <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-600">
          Vehicle (or General Business)
        </span>
        <select
          name="carId"
          defaultValue=""
          className="mt-1 h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none focus:border-amber-500"
        >
          <option value="">General Business Expense</option>
          {cars.map((car) => (
            <option key={car.id} value={car.id}>
              {car.name} ({car.plateNumber})
            </option>
          ))}
        </select>
      </label>

      <div className="grid grid-cols-2 gap-3">
        <label className="block">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-600">
            Category *
          </span>
          <select
            name="category"
            defaultValue="fuel"
            className="mt-1 h-10 w-full rounded-xl border border-slate-300 bg-white px-2.5 text-xs text-slate-900 outline-none focus:border-amber-500"
          >
            {EXPENSE_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {EXPENSE_CATEGORY_LABELS[c]}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-600">
            Amount (₹) *
          </span>
          <input
            type="number"
            name="amount"
            min={1}
            step="1"
            required
            placeholder="1500"
            className="mt-1 h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none focus:border-amber-500"
          />
        </label>
      </div>

      <label className="block">
        <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-600">
          Expense Date *
        </span>
        <input
          type="date"
          name="expenseDate"
          defaultValue={today}
          required
          className="mt-1 h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none focus:border-amber-500"
        />
      </label>

      <label className="block">
        <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-600">
          Description *
        </span>
        <input
          type="text"
          name="description"
          required
          maxLength={200}
          placeholder="e.g. 20,000 km oil change"
          className="mt-1 h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none focus:border-amber-500"
        />
      </label>

      <label className="block">
        <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-600">
          Vendor / Workshop (opt)
        </span>
        <input
          type="text"
          name="vendor"
          maxLength={100}
          placeholder="e.g. Kannur Auto Care"
          className="mt-1 h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none focus:border-amber-500"
        />
      </label>

      <label className="block">
        <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-600">
          Bill / Receipt Attachment (opt, max 5 MB)
        </span>
        <input
          type="file"
          name="receiptFile"
          accept="image/jpeg,image/png,image/webp,application/pdf"
          className="mt-1 block w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-900 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white hover:file:bg-slate-800"
        />
      </label>

      <button
        type="submit"
        disabled={isPending}
        className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
      >
        {isPending ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Saving…
          </>
        ) : (
          <>
            <Plus className="h-4 w-4" />
            Log Expense
          </>
        )}
      </button>
    </form>
  );
}
