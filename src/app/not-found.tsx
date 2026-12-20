import Link from "next/link";
import { CarFront } from "lucide-react";

export default function NotFound() {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-4 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-900 text-amber-400">
        <CarFront className="h-7 w-7" />
      </span>
      <h1 className="mt-5 text-3xl font-bold tracking-tight text-slate-900">
        Page not found
      </h1>
      <p className="mt-2 max-w-md text-sm text-slate-600">
        The vehicle or page you were looking for could not be found.
      </p>
      <div className="mt-6 flex gap-3">
        <Link
          href="/cars"
          className="rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
        >
          Browse Fleet
        </Link>
        <Link
          href="/"
          className="rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
        >
          Go Home
        </Link>
      </div>
    </div>
  );
}
