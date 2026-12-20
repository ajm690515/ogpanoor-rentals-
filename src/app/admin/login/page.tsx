import Link from "next/link";
import type { Metadata } from "next";
import { ArrowLeft, CarFront, ShieldCheck } from "lucide-react";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { AdminLoginForm } from "@/components/admin/AdminLoginForm";

export const metadata: Metadata = {
  title: "Admin Login",
  robots: {
    index: false,
    follow: false,
  },
};

type SearchParams = Promise<{ next?: string; error?: string }>;

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const params = await searchParams;
  const configured = isSupabaseConfigured();
  const isAdminOnly = process.env.PORTAL_MODE === "admin";
  const customerUrl = isAdminOnly
    ? (process.env.NEXT_PUBLIC_CUSTOMER_URL || null)
    : "/";

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-950 px-4 py-12 text-slate-100">
      <div className="w-full max-w-md">
        <div className="mb-8 flex flex-col items-center text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500 text-slate-950 shadow-lg">
            <CarFront className="h-6 w-6" />
          </span>
          <h1 className="mt-4 text-xl font-bold tracking-[0.08em] text-white">
            OGPANOOR RENTALS
          </h1>
          <p className="mt-1 text-xs font-medium uppercase tracking-[0.2em] text-amber-400">
            Admin Portal
          </p>
        </div>

        <div className="rounded-3xl border border-slate-800 bg-slate-900/90 p-6 shadow-2xl sm:p-8">
          <div className="flex items-start gap-2.5 rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-3 text-xs text-emerald-200">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
            <p>
              Protected by Supabase Auth (SSR cookies) and PostgreSQL Row Level
              Security. Authorized admin accounts only.
            </p>
          </div>

          <AdminLoginForm
            isConfigured={configured}
            nextPath={params.next}
            urlError={params.error}
          />

          <div className="mt-6 flex items-center justify-between border-t border-slate-800 pt-5 text-xs">
            {customerUrl ? (
              <Link
                href={customerUrl}
                className="inline-flex items-center gap-1.5 text-slate-400 transition hover:text-white"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Customer Website
              </Link>
            ) : (
              <span className="text-slate-500">Dedicated Admin Portal</span>
            )}
            <span className="text-slate-500">Private Staff Access</span>
          </div>
        </div>
      </div>
    </div>
  );
}
