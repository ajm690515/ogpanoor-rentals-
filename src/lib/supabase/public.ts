import "server-only";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database.types";
import { getPublicSupabaseEnv } from "@/lib/supabase/env";

/**
 * Cookie-less public Supabase client using ONLY the anon key.
 * Safe for public storefront Server Components — RLS enforces public read access.
 */
export function createPublicClient() {
  const env = getPublicSupabaseEnv();
  if (!env) return null;

  return createSupabaseClient<Database>(env.url, env.anonKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
