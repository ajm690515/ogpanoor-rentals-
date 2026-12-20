"use client";

import { useActionState } from "react";
import { AlertCircle, CheckCircle2, Loader2, Save } from "lucide-react";
import {
  updateCustomerDetails,
  type CustomerActionState,
} from "@/lib/actions/customers";
import type { AdminCustomerDetail } from "@/lib/queries/customers";

const initialState: CustomerActionState = {};

export function CustomerForm({ customer }: { customer: AdminCustomerDetail }) {
  const action = updateCustomerDetails.bind(null, customer.id);
  const [state, formAction, isPending] = useActionState(action, initialState);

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

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block sm:col-span-2">
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">
            Full Name *
          </span>
          <input
            type="text"
            name="fullName"
            defaultValue={customer.fullName}
            required
            className="mt-1.5 h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none focus:border-amber-500"
          />
        </label>

        <label className="block">
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">
            Phone (Primary Identifier)
          </span>
          <input
            type="text"
            value={customer.phone}
            disabled
            className="mt-1.5 h-10 w-full cursor-not-allowed rounded-xl border border-slate-200 bg-slate-100 px-3 font-mono text-xs text-slate-600"
          />
        </label>

        <label className="block">
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">
            Email
          </span>
          <input
            type="email"
            name="email"
            defaultValue={customer.email ?? ""}
            className="mt-1.5 h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none focus:border-amber-500"
          />
        </label>

        <label className="block sm:col-span-2">
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">
            Driving License Number
          </span>
          <input
            type="text"
            name="licenseNumber"
            defaultValue={customer.licenseNumber ?? ""}
            className="mt-1.5 h-10 w-full rounded-xl border border-slate-300 bg-white px-3 font-mono text-xs uppercase text-slate-900 outline-none focus:border-amber-500"
          />
        </label>

        <label className="block sm:col-span-2">
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">
            Address
          </span>
          <textarea
            name="address"
            rows={2}
            defaultValue={customer.address ?? ""}
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white p-3 text-sm text-slate-900 outline-none focus:border-amber-500"
          />
        </label>

        <label className="block sm:col-span-2">
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">
            Internal Notes
          </span>
          <textarea
            name="notes"
            rows={3}
            defaultValue={customer.notes ?? ""}
            placeholder="Verification status, repeat customer notes, etc."
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white p-3 text-sm text-slate-900 outline-none focus:border-amber-500"
          />
        </label>
      </div>

      <button
        type="submit"
        disabled={isPending}
        className="inline-flex h-10 items-center gap-2 rounded-xl bg-slate-900 px-5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
      >
        {isPending ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Save className="h-4 w-4" />
        )}
        Save Customer
      </button>
    </form>
  );
}
