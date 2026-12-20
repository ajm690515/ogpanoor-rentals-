"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { adminLoginSchema } from "@/lib/validation/auth";

export interface AuthActionState {
  error?: string;
}

function getSafeAdminRedirect(nextPath: FormDataEntryValue | null): string {
  if (typeof nextPath !== "string") return "/admin";
  if (
    nextPath.startsWith("/admin") &&
    !nextPath.startsWith("//") &&
    !nextPath.includes("\\") &&
    nextPath !== "/admin/login"
  ) {
    return nextPath;
  }
  return "/admin";
}

export async function signInAdmin(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  if (!isSupabaseConfigured()) {
    return {
      error:
        "Supabase environment variables are not configured yet. Follow supabase/SETUP.md first.",
    };
  }

  const parsed = adminLoginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return {
      error:
        parsed.error.issues[0]?.message ?? "Please enter a valid email and password.",
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error || !data.user) {
    return { error: "Invalid email or password." };
  }

  // Confirm the signed-in user is an active admin
  const { data: profile, error: profileError } = await supabase
    .from("admin_profiles")
    .select("id, is_active")
    .eq("id", data.user.id)
    .maybeSingle();

  if (profileError || !profile || !profile.is_active) {
    await supabase.auth.signOut();
    return {
      error: "This account does not have active admin access.",
    };
  }

  redirect(getSafeAdminRedirect(formData.get("next")));
}

export async function signOutAdmin() {
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  redirect("/admin/login");
}
