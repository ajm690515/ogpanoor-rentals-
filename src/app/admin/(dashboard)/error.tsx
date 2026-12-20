"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle } from "lucide-react";

export default function AdminError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Admin portal error:", error);
  }, [error]);

  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center rounded-2xl border border-rose-200 bg-white p-8 text-center shadow-sm">
      <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-rose-100 text-rose-700">
        <AlertTriangle className="h-5 w-5" />
      </span>
      <h1 className="mt-4 text-xl font-bold text-slate-900">
        Admin page failed to load
      </h1>
      <p className="mt-1.5 max-w-md text-sm text-slate-600">
        Check your Supabase connection and migrations, then try again.
      </p>
      <div className="mt-5 flex gap-3">
        <button
          type="button"
          onClick={() => reset()}
          className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
        >
          Retry
        </button>
        <Link
          href="/admin"
          className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          Admin Home
        </Link>
      </div>
    </div>
  );
}
