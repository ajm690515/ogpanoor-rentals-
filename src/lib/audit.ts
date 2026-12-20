import "server-only";
import type { Json } from "@/types/database.types";
import { createClient } from "@/lib/supabase/server";

/**
 * Writes an immutable audit log entry for important admin actions.
 * Non-fatal: logging errors never break business operations.
 */
export async function logAdminAction(params: {
  adminId: string;
  action: string;
  entityType: string;
  entityId: string;
  details?: Record<string, Json | undefined>;
}): Promise<void> {
  try {
    const supabase = await createClient();
    await supabase.from("admin_audit_logs").insert({
      admin_id: params.adminId,
      action: params.action,
      entity_type: params.entityType,
      entity_id: params.entityId,
      details: (params.details ?? {}) as Json,
    });
  } catch {
    // Non-fatal
  }
}
