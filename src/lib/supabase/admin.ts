import "server-only";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database.types";

/**
 * Privileged server-only Supabase client using SUPABASE_SERVICE_ROLE_KEY.
 * - Protected by `import "server-only"` so accidental client imports fail the build.
 * - Bypasses RLS: use ONLY inside strictly validated Server Actions / Route Handlers
 *   (e.g., Phase 4 guest booking request submission & private license upload).
 */
export function createServiceRoleClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceRoleKey) {
    throw new Error(
      "Server-only Supabase service role environment variables are not configured."
    );
  }

  return createSupabaseClient<Database>(url, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
