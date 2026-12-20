"use client";

import { useState, useTransition } from "react";
import { Loader2, Trash2 } from "lucide-react";
import { deleteMaintenanceRecord } from "@/lib/actions/maintenance";

export function DeleteMaintenanceButton({ recordId }: { recordId: string }) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="inline-flex flex-col items-end">
      <button
        type="button"
        disabled={isPending}
        onClick={() => {
          if (!confirm("Delete this service history record?")) return;
          setError(null);
          startTransition(async () => {
            const res = await deleteMaintenanceRecord(recordId);
            if (res.error) setError(res.error);
          });
        }}
        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
        title="Delete record"
      >
        {isPending ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Trash2 className="h-4 w-4" />
        )}
      </button>
      {error && <span className="text-[10px] text-rose-600">{error}</span>}
    </div>
  );
}
