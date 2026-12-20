"use client";

import { useState } from "react";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { toggleCarPublished } from "@/lib/actions/cars";

export function CarPublishToggle({
  carId,
  isPublished,
}: {
  carId: string;
  isPublished: boolean;
}) {
  const [loading, setLoading] = useState(false);

  async function handleToggle() {
    setLoading(true);
    await toggleCarPublished(carId, !isPublished);
    setLoading(false);
  }

  return (
    <button
      type="button"
      onClick={handleToggle}
      disabled={loading}
      className={
        isPublished
          ? "inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 ring-1 ring-inset ring-emerald-200 hover:bg-emerald-100 disabled:opacity-50"
          : "inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600 ring-1 ring-inset ring-slate-200 hover:bg-slate-200 disabled:opacity-50"
      }
    >
      {loading ? (
        <Loader2 className="h-3 w-3 animate-spin" />
      ) : isPublished ? (
        <Eye className="h-3 w-3" />
      ) : (
        <EyeOff className="h-3 w-3" />
      )}
      {isPublished ? "Published" : "Hidden"}
    </button>
  );
}
