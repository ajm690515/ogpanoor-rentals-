"use client";

import { useState } from "react";
import { AlertCircle, Loader2, Trash2 } from "lucide-react";
import { deleteCar } from "@/lib/actions/cars";

export function DeleteCarButton({
  carId,
  carName,
}: {
  carId: string;
  carName: string;
}) {
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleDelete() {
    const confirmed = window.confirm(
      `Delete "${carName}" permanently? Vehicles with booking history cannot be deleted (use Retired status instead).`
    );
    if (!confirmed) return;

    setError(null);
    setLoading(true);
    const result = await deleteCar(carId);
    if (result?.error) {
      setError(result.error);
      setLoading(false);
    }
  }

  return (
    <div className="space-y-2.5">
      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <p>{error}</p>
        </div>
      )}
      <button
        type="button"
        disabled={loading}
        onClick={handleDelete}
        className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-3.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-50 disabled:opacity-60"
      >
        {loading ? (
          <>
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            Deleting…
          </>
        ) : (
          <>
            <Trash2 className="h-3.5 w-3.5" />
            Delete Vehicle
          </>
        )}
      </button>
    </div>
  );
}
