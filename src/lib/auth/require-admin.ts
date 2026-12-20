import "server-only";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export interface AuthenticatedAdmin {
  id: string;
  email: string | undefined;
  fullName: string;
  role: "owner" | "staff";
}

/**
 * Verifies the current request has a valid Supabase session AND an active
 * admin_profiles row. Redirects to /admin/login on failure.
 */
export async function requireAdmin(): Promise<AuthenticatedAdmin> {
  if (!isSupabaseConfigured()) {
    redirect("/admin/login?error=config");
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect("/admin/login");
  }

  const { data: profile, error: profileError } = await supabase
    .from("admin_profiles")
    .select("id, full_name, role, is_active")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError || !profile || !profile.is_active) {
    redirect("/admin/login?error=unauthorized");
  }

  return {
    id: user.id,
    email: user.email,
    fullName: profile.full_name,
    role: profile.role,
  };
}
