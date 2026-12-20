import type { Metadata } from "next";
import { AlertTriangle, CheckCircle2, Wrench } from "lucide-react";
import { getMaintenanceOverview } from "@/lib/queries/maintenance";
import { formatDate, formatINR } from "@/lib/utils/format";
import { CarComplianceForm } from "@/components/admin/CarComplianceForm";
import { MaintenanceRecordForm } from "@/components/admin/MaintenanceRecordForm";
import { DeleteMaintenanceButton } from "@/components/admin/DeleteMaintenanceButton";

export const metadata: Metadata = {
  title: "Maintenance & Document Reminders",
};

export default async function AdminMaintenancePage() {
  const { cars, records, reminders, totalServiceCost } =
    await getMaintenanceOverview();
  const activeCars = cars.filter((c) => c.status !== "retired");

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Maintenance &amp; Document Reminders
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Track odometer readings, service history, and expiry dates for
            insurance, road tax, fitness, and pollution certificates.
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-right shadow-sm">
          <p className="text-[11px] uppercase tracking-wide text-slate-400">
            Logged Service Spend
          </p>
          <p className="tabular-nums text-base font-bold text-slate-900">
            {formatINR(totalServiceCost)}
          </p>
        </div>
      </div>

      {/* Upcoming & Overdue Reminders */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center gap-2">
          {reminders.length > 0 ? (
            <AlertTriangle className="h-4 w-4 text-amber-600" />
          ) : (
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          )}
          <h2 className="text-base font-semibold text-slate-900">
            Upcoming &amp; Overdue Reminders (next 30 days)
          </h2>
        </div>

        {reminders.length === 0 ? (
          <p className="mt-3 text-xs text-slate-500">
            No overdue or upcoming reminders within 30 days. Add document expiry
            dates below to enable automatic tracking.
          </p>
        ) : (
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {reminders.map((r) => (
              <div
                key={`${r.carId}-${r.label}`}
                className={`rounded-xl border p-3.5 text-xs ${
                  r.isOverdue
                    ? "border-rose-200 bg-rose-50 text-rose-900"
                    : "border-amber-200 bg-amber-50 text-amber-900"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold">{r.label}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                      r.isOverdue
                        ? "bg-rose-200 text-rose-900"
                        : "bg-amber-200 text-amber-900"
                    }`}
                  >
                    {r.isOverdue ? "Overdue" : "Due Soon"}
                  </span>
                </div>
                <p className="mt-1 font-medium">
                  {r.carName}{" "}
                  <span className="font-mono text-[11px] opacity-75">
                    ({r.plateNumber})
                  </span>
                </p>
                <p className="mt-0.5 text-[11px] opacity-80">
                  Due: {formatDate(r.dueDate)}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Service History + Add Entry */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-4">
          <h2 className="mb-4 flex items-center gap-2 text-base font-semibold text-slate-900">
            <Wrench className="h-4 w-4 text-amber-600" />
            Log Service Entry
          </h2>
          <MaintenanceRecordForm
            cars={activeCars.map((c) => ({
              id: c.id,
              name: c.name,
              plateNumber: c.plateNumber,
            }))}
          />
        </div>

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm lg:col-span-8">
          <div className="border-b border-slate-100 px-6 py-4">
            <h2 className="text-base font-semibold text-slate-900">
              Service History ({records.length})
            </h2>
          </div>

          {records.length === 0 ? (
            <div className="p-10 text-center text-xs text-slate-500">
              No maintenance records logged yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Date</th>
                    <th className="px-5 py-3">Vehicle</th>
                    <th className="px-5 py-3">Service</th>
                    <th className="px-5 py-3 text-right">Odometer</th>
                    <th className="px-5 py-3 text-right">Cost</th>
                    <th className="px-5 py-3 text-right">Del</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {records.map((rec) => (
                    <tr key={rec.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3 text-xs text-slate-600">
                        {formatDate(rec.serviceDate)}
                      </td>
                      <td className="px-5 py-3">
                        <p className="text-xs font-semibold text-slate-900">
                          {rec.carName}
                        </p>
                        <p className="font-mono text-[10px] text-slate-500">
                          {rec.plateNumber}
                        </p>
                      </td>
                      <td className="px-5 py-3">
                        <p className="text-xs font-medium text-slate-900">
                          {rec.serviceType}
                        </p>
                        {(rec.workshop || rec.notes) && (
                          <p className="text-[11px] text-slate-500">
                            {[rec.workshop, rec.notes]
                              .filter(Boolean)
                              .join(" · ")}
                          </p>
                        )}
                      </td>
                      <td className="tabular-nums px-5 py-3 text-right text-xs text-slate-600">
                        {rec.odometer !== null
                          ? `${rec.odometer.toLocaleString("en-IN")} km`
                          : "—"}
                      </td>
                      <td className="tabular-nums px-5 py-3 text-right text-xs font-semibold text-slate-900">
                        {formatINR(rec.cost)}
                      </td>
                      <td className="px-5 py-3 text-right">
                        <DeleteMaintenanceButton recordId={rec.id} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      {/* Per-Car Compliance & Expiry Editors */}
      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            Vehicle Document Expiries &amp; Odometer
          </h2>
          <p className="text-xs text-slate-500">
            Any date due within 30 days or past due automatically appears on the
            Admin Dashboard reminders strip.
          </p>
        </div>

        <div className="space-y-4">
          {cars.map((car) => (
            <CarComplianceForm key={car.id} car={car} />
          ))}
        </div>
      </section>
    </div>
  );
}
