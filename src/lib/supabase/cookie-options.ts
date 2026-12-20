import type { CookieOptions } from "@supabase/ssr";

/** 30 days in seconds — survives browser restarts while Supabase rotates refresh tokens */
export const ADMIN_SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30;

/**
 * Applies secure, persistent cookie defaults WITHOUT overriding deletions
 * (when Supabase signs out, it sets maxAge: 0 or empty value).
 */
export function withPersistentCookieOptions(
  value: string,
  options?: CookieOptions
): CookieOptions {
  const isDeletion =
    value === "" || options?.maxAge === 0 || (options?.maxAge !== undefined && options.maxAge < 0);

  return {
    ...options,
    path: options?.path ?? "/",
    sameSite: options?.sameSite ?? "lax",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    ...(isDeletion ? { maxAge: 0 } : { maxAge: ADMIN_SESSION_MAX_AGE_SECONDS }),
  };
}
