"use client";

import { useActionState } from "react";
import { AlertCircle, Loader2, Lock } from "lucide-react";
import { signInAdmin, type AuthActionState } from "@/lib/actions/auth";

const initialState: AuthActionState = {};

export function AdminLoginForm({
  isConfigured,
  nextPath,
  urlError,
}: {
  isConfigured: boolean;
  nextPath?: string;
  urlError?: string;
}) {
  const [state, formAction, isPending] = useActionState(
    signInAdmin,
    initialState
  );

  const bannerError =
    state.error ??
    (urlError === "unauthorized"
      ? "This account is not authorized as an active admin."
      : urlError === "config" || !isConfigured
        ? "Supabase keys are missing. Copy .env.example to .env.local and follow supabase/SETUP.md."
        : undefined);

  return (
    <form action={formAction} className="mt-6 space-y-4">
      <input type="hidden" name="next" value={nextPath ?? "/admin"} />

      {bannerError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
          <p>{bannerError}</p>
        </div>
      )}

      <label className="block">
        <span className="text-xs font-medium text-slate-300">Admin Email</span>
        <input
          type="email"
          name="email"
          autoComplete="email"
          placeholder="admin@ogpanoorrentals.com"
          required
          disabled={!isConfigured || isPending}
          className="mt-1.5 h-11 w-full rounded-xl border border-slate-700 bg-slate-950/70 px-3.5 text-sm text-white placeholder-slate-500 outline-none transition focus:border-amber-400 focus:ring-2 focus:ring-amber-400/20 disabled:cursor-not-allowed disabled:opacity-60"
        />
      </label>

      <label className="block">
        <span className="text-xs font-medium text-slate-300">Password</span>
        <input
          type="password"
          name="password"
          autoComplete="current-password"
          placeholder="••••••••••••"
          required
          minLength={6}
          disabled={!isConfigured || isPending}
          className="mt-1.5 h-11 w-full rounded-xl border border-slate-700 bg-slate-950/70 px-3.5 text-sm text-white placeholder-slate-500 outline-none transition focus:border-amber-400 focus:ring-2 focus:ring-amber-400/20 disabled:cursor-not-allowed disabled:opacity-60"
        />
      </label>

      <button
        type="submit"
        disabled={!isConfigured || isPending}
        className="mt-2 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 text-sm font-semibold text-slate-950 shadow-sm transition hover:bg-amber-400 disabled:cursor-not-allowed disabled:bg-amber-500/40"
      >
        {isPending ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Signing in…
          </>
        ) : (
          <>
            <Lock className="h-4 w-4" />
            Sign In
          </>
        )}
      </button>
    </form>
  );
}
