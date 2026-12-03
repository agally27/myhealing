import "server-only";
import type { Json } from "@/types/database";
import { createSupabaseAdminClient } from "@/server/db/admin";

type AuditEntry = {
  actorId: string | null;
  action: string;
  entity?: string;
  entityId?: string;
  metadata?: Record<string, Json>;
};

/** Append-only audit trail for sensitive operations. Never throws. */
export async function writeAuditLog(entry: AuditEntry) {
  try {
    const { error } = await createSupabaseAdminClient()
      .from("audit_log")
      .insert({
        actor_id: entry.actorId,
        action: entry.action,
        entity: entry.entity ?? null,
        entity_id: entry.entityId ?? null,
        metadata: entry.metadata ?? {},
      });
    if (error) console.error("[audit] failed to write entry", entry.action, error.message);
  } catch (err) {
    console.error("[audit] unexpected failure", entry.action, err);
  }
}
