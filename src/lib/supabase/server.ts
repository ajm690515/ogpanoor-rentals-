import "server-only";
import { cookies } from "next/headers";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database.types";
import { getPublicSupabaseEnv } from "@/lib/supabase/env";
import { withPersistentCookieOptions } from "@/lib/supabase/cookie-options";

/**
 * Server-side Supabase client tied to the current request cookies.
 * Uses the anon key so RLS always applies to the authenticated user's session.
 */
export async function createClient(): Promise<SupabaseClient<Database>> {
  const env = getPublicSupabaseEnv();
  if (!env) {
    throw new Error(
      "Supabase public environment variables are not configured. See supabase/SETUP.md."
    );
  }

  const cookieStore = await cookies();

  return createServerClient<Database>(env.url, env.anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(
        cookiesToSet: {
          name: string;
          value: string;
          options: CookieOptions;
        }[]
      ) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(
              name,
              value,
              withPersistentCookieOptions(value, options)
            )
          );
        } catch {
          // Called from a Server Component where mutating cookies is disallowed.
          // Middleware refreshes sessions automatically.
        }
      },
    },
  }) as unknown as SupabaseClient<Database>;
}
