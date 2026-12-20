import type { Metadata } from "next";
import { ExternalLink, FileText, Receipt } from "lucide-react";
import { getAdminCars } from "@/lib/queries/cars";
import {
  getAdminExpenses,
  getExpensePeriodTotals,
} from "@/lib/queries/expenses";
import {
  EXPENSE_CATEGORIES,
  EXPENSE_CATEGORY_LABELS,
} from "@/lib/validation/expense";
import { formatDate, formatINR } from "@/lib/utils/format";
import { ExpenseForm } from "@/components/admin/ExpenseForm";
import { DeleteExpenseButton } from "@/components/admin/DeleteExpenseButton";

export const metadata: Metadata = {
  title: "Expenses",
};

type SearchParams = Promise<{ car?: string; category?: string }>;

export default async function AdminExpensesPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const params = await searchParams;
  const carFilter = params.car ?? "all";
  const categoryFilter = params.category ?? "all";

  const [cars, expenses, totals] = await Promise.all([
    getAdminCars(),
    getAdminExpenses({ carId: carFilter, category: categoryFilter }),
    getExpensePeriodTotals(),
  ]);

  const totalShown = expenses.reduce((sum, e) => sum + e.amount, 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Expenses
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Log fuel, servicing, insurance, road tax, fitness certificates, staff
          costs, and private bill attachments.
        </p>
      </div>

      {/* Period Summary KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Today&apos;s Expenses
          </p>
          <p className="tabular-nums mt-2 text-2xl font-bold text-rose-700">
            {formatINR(totals.dailyTotal)}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            This Month
          </p>
          <p className="tabular-nums mt-2 text-2xl font-bold text-rose-700">
            {formatINR(totals.monthlyTotal)}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            This Year
          </p>
          <p className="tabular-nums mt-2 text-2xl font-bold text-slate-900">
            {formatINR(totals.yearlyTotal)}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-950 p-5 text-white shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wide text-amber-400">
            Net Operating Result
          </p>
          <p className="tabular-nums mt-2 text-2xl font-bold text-white">
            {formatINR(totals.netOperatingResult)}
          </p>
          <p className="mt-1 text-[10px] text-slate-400">
            Cash revenue − recorded expenses (excludes depreciation &amp; tax
            accruals; distinct from accounting profit).
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-4">
          <h2 className="mb-4 text-base font-semibold text-slate-900">
            Log New Expense
          </h2>
          <ExpenseForm
            cars={cars.map((c) => ({
              id: c.id,
              name: c.name,
              plateNumber: c.plateNumber,
            }))}
          />
        </div>

        <div className="space-y-4 lg:col-span-8">
          <div className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center">
            <form
              action="/admin/expenses"
              className="flex flex-wrap items-center gap-2"
            >
              <select
                name="car"
                defaultValue={carFilter}
                className="h-9 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs text-slate-800 outline-none focus:border-amber-500"
              >
                <option value="all">All Vehicles + General</option>
                <option value="general">General Business Only</option>
                {cars.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>

              <select
                name="category"
                defaultValue={categoryFilter}
                className="h-9 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs text-slate-800 outline-none focus:border-amber-500"
              >
                <option value="all">All Categories</option>
                {EXPENSE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {EXPENSE_CATEGORY_LABELS[cat]}
                  </option>
                ))}
              </select>

              <button
                type="submit"
                className="h-9 rounded-lg bg-slate-900 px-3 text-xs font-semibold text-white hover:bg-slate-800"
              >
                Filter
              </button>
            </form>

            <div className="text-right">
              <p className="text-[11px] uppercase tracking-wide text-slate-400">
                Total Shown
              </p>
              <p className="tabular-nums text-base font-bold text-rose-700">
                {formatINR(totalShown)}
              </p>
            </div>
          </div>

          {expenses.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
              <Receipt className="h-10 w-10 text-slate-300" />
              <h2 className="mt-3 text-base font-semibold text-slate-900">
                No expenses logged
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Add a vehicle or business expense using the form.
              </p>
            </div>
          ) : (
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[680px] text-left text-sm">
                  <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="px-5 py-3">Date</th>
                      <th className="px-5 py-3">Description</th>
                      <th className="px-5 py-3">Vehicle</th>
                      <th className="px-5 py-3">Category</th>
                      <th className="px-5 py-3 text-center">Bill</th>
                      <th className="px-5 py-3 text-right">Amount</th>
                      <th className="px-5 py-3 text-right">Del</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {expenses.map((e) => (
                      <tr key={e.id} className="hover:bg-slate-50/70">
                        <td className="px-5 py-3 text-xs text-slate-600">
                          {formatDate(e.expenseDate)}
                        </td>
                        <td className="px-5 py-3">
                          <p className="font-medium text-slate-900">
                            {e.description}
                          </p>
                          {e.vendor && (
                            <p className="text-[11px] text-slate-500">
                              {e.vendor}
                            </p>
                          )}
                        </td>
                        <td className="px-5 py-3 text-xs text-slate-600">
                          {e.carName ?? (
                            <span className="italic text-slate-400">
                              General
                            </span>
                          )}
                        </td>
                        <td className="px-5 py-3 text-xs text-slate-700">
                          {EXPENSE_CATEGORY_LABELS[e.category]}
                        </td>
                        <td className="px-5 py-3 text-center">
                          {e.receiptSignedUrl ? (
                            <a
                              href={e.receiptSignedUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 text-[11px] font-medium text-amber-700 hover:bg-amber-50"
                              title="Open private receipt (5m signed link)"
                            >
                              <FileText className="h-3 w-3" />
                              View
                              <ExternalLink className="h-2.5 w-2.5" />
                            </a>
                          ) : (
                            <span className="text-xs text-slate-300">—</span>
                          )}
                        </td>
                        <td className="tabular-nums px-5 py-3 text-right font-semibold text-rose-700">
                          {formatINR(e.amount)}
                        </td>
                        <td className="px-5 py-3 text-right">
                          <DeleteExpenseButton expenseId={e.id} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
