import Link from "next/link";
import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import { CarForm } from "@/components/admin/CarForm";

export const metadata: Metadata = {
  title: "Add Vehicle",
};

export default function NewCarPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <Link
          href="/admin/cars"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to fleet
        </Link>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
          Add New Vehicle
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Save vehicle details first, then upload photos on the edit screen.
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <CarForm />
      </div>
    </div>
  );
}
