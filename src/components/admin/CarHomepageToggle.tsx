"use client";

import { useState } from "react";
import { Loader2, Sparkles } from "lucide-react";
import { toggleCarHomepage } from "@/lib/actions/cars";

export function CarHomepageToggle({
  carId,
  showOnHomepage,
}: {
  carId: string;
  showOnHomepage: boolean;
}) {
  const [loading, setLoading] = useState(false);

  async function handleToggle() {
    setLoading(true);
    await toggleCarHomepage(carId, !showOnHomepage);
    setLoading(false);
  }

  return (
    <button
      type="button"
      onClick={handleToggle}
      disabled={loading}
      className={
        showOnHomepage
          ? "inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-800 ring-1 ring-inset ring-amber-200 hover:bg-amber-100 disabled:opacity-50"
          : "inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-500 ring-1 ring-inset ring-slate-200 hover:bg-slate-200 disabled:opacity-50"
      }
    >
      {loading ? (
        <Loader2 className="h-3 w-3 animate-spin" />
      ) : (
        <Sparkles className="h-3 w-3" />
      )}
      {showOnHomepage ? "Featured" : "Off"}
    </button>
  );
}
