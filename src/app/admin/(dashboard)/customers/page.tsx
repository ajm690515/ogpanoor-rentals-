import Link from "next/link";
import type { Metadata } from "next";
import { FileCheck2, Search, Users } from "lucide-react";
import { getAdminCustomers } from "@/lib/queries/customers";
import { formatINR } from "@/lib/utils/format";

export const metadata: Metadata = {
  title: "Customers",
};

type SearchParams = Promise<{ q?: string }>;

export default async function AdminCustomersPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const params = await searchParams;
  const search = params.q ?? "";
  const customers = await getAdminCustomers(search);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Customers
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Guest booking directory, license verification status, and rental
            history.
          </p>
        </div>

        <form action="/admin/customers" className="flex items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              name="q"
              defaultValue={search}
              placeholder="Search name, phone, email…"
              className="h-10 w-64 rounded-xl border border-slate-300 bg-white pl-9 pr-3 text-sm text-slate-900 outline-none focus:border-amber-500"
            />
          </div>
          <button
            type="submit"
            className="h-10 rounded-xl bg-slate-900 px-4 text-xs font-semibold text-white hover:bg-slate-800"
          >
            Search
          </button>
        </form>
      </div>

      {customers.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
          <Users className="h-10 w-10 text-slate-300" />
          <h2 className="mt-3 text-base font-semibold text-slate-900">
            No customers found
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Customers are automatically added when they submit a booking
            request.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-6 py-3">Customer</th>
                  <th className="px-6 py-3">Phone</th>
                  <th className="px-6 py-3">License</th>
                  <th className="px-4 py-3 text-center">Bookings</th>
                  <th className="px-4 py-3 text-right">Cash Paid</th>
                  <th className="px-4 py-3 text-right">Outstanding</th>
                  <th className="px-6 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {customers.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/70">
                    <td className="px-6 py-3.5">
                      <p className="font-semibold text-slate-900">
                        {c.fullName}
                      </p>
                      <p className="text-xs text-slate-500">
                        {c.email || "No email"}
                      </p>
                    </td>
                    <td className="px-6 py-3.5 font-mono text-xs text-slate-700">
                      {c.phone}
                    </td>
                    <td className="px-6 py-3.5 text-xs">
                      {c.hasLicenseDoc ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 font-medium text-emerald-700 ring-1 ring-inset ring-emerald-200">
                          <FileCheck2 className="h-3 w-3" />
                          Uploaded
                        </span>
                      ) : c.licenseNumber ? (
                        <span className="font-mono text-slate-600">
                          {c.licenseNumber}
                        </span>
                      ) : (
                        <span className="text-slate-400">Not uploaded</span>
                      )}
                    </td>
                    <td className="tabular-nums px-4 py-3.5 text-center font-semibold text-slate-900">
                      {c.bookingCount}
                    </td>
                    <td className="tabular-nums px-4 py-3.5 text-right text-xs font-semibold text-emerald-700">
                      {formatINR(c.totalCashPaid)}
                    </td>
                    <td
                      className={`tabular-nums px-4 py-3.5 text-right text-xs font-bold ${
                        c.outstandingBalance > 0
                          ? "text-amber-700"
                          : "text-slate-400"
                      }`}
                    >
                      {formatINR(c.outstandingBalance)}
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      <Link
                        href={`/admin/customers/${c.id}`}
                        className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:text-slate-900"
                      >
                        View Profile
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
