"use client";

import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database.types";

/**
 * Browser Supabase client — uses ONLY the public anon key.
 * All data access is strictly enforced by PostgreSQL Row Level Security.
 */
export function createClient(): SupabaseClient<Database> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    throw new Error(
      "Supabase public environment variables are not configured."
    );
  }

  return createBrowserClient<Database>(
    url,
    anonKey
  ) as unknown as SupabaseClient<Database>;
}
