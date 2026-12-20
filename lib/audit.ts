import { createAdminClient } from "@/utils/supabase/admin";
import { sealAuditValues } from "@/lib/sealed";
import type { Profile } from "@/lib/types";

/**
 * Appends an audit log entry. The table rejects updates and deletes.
 * `sealed`: values such as grades, stored encrypted and opened only on the Audit log page (SEC-1).
 */
export async function audit(
  actor: Pick<Profile, "id" | "email"> | null,
  action: string,
  entity?: string,
  entityId?: string | null,
  details?: Record<string, unknown>,
  sealed?: Record<string, unknown>,
) {
  await createAdminClient()
    .from("audit_log")
    .insert({
      actor_id: actor?.id ?? null,
      actor_email: actor?.email ?? null,
      action,
      entity: entity ?? null,
      entity_id: entityId ?? null,
      details: sealed ? { ...details, sealed: sealAuditValues(action, entityId, sealed) } : (details ?? null),
    });
}

/** In-app notifications. Takes users.user_id values. */
export async function notify(userIds: (string | null | undefined)[], title: string, body?: string, link?: string) {
  const rows = Array.from(new Set(userIds.filter((id): id is string => Boolean(id)))).map((user_id) => ({
    user_id,
    title,
    body: body ?? null,
    link: link ?? null,
  }));
  if (rows.length) await createAdminClient().from("notification").insert(rows);
}

/** Stores an announcement for the given users (users.user_id) and notifies them. */
export async function announce(author: Pick<Profile, "id">, title: string, body: string | null, audience: string, userIds: string[], link?: string) {
  const recipients = Array.from(new Set(userIds.filter(Boolean)));
  const { error } = await createAdminClient().from("announcement").insert({ author_id: author.id, title, body, audience, recipients });
  if (error) return error.message;
  await notify(recipients, title, body ?? undefined, link);
  return null;
}
