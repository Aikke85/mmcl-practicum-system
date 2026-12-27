import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { Button, Empty, Input, Table, Td } from "@/components/ui/Form";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/auth";
import { getCurrentTerm } from "@/lib/practicum";
import { openAuditDetails } from "@/lib/sealed";
import { formatDateTime, type PageProps } from "@/lib/flash";
import type { Profile } from "@/lib/types";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 50;

// "endorsement.issue" -> "Endorsement issue". The raw code stays in the tooltip and the filter.
function actionLabel(action: string) {
  const text = action.replace(/[._]/g, " ").trim();
  return text.charAt(0).toUpperCase() + text.slice(1);
}

// "key: value · key: value", leaving out empty values so the table never shows a raw "null".
function detailsText(details: unknown): string {
  if (!details || typeof details !== "object") return details ? String(details) : "";
  return Object.entries(details as Record<string, unknown>)
    .filter(([, v]) => v !== null && v !== undefined && v !== "")
    .map(([k, v]) => `${k.replace(/_/g, " ")}: ${typeof v === "object" ? JSON.stringify(v) : String(v)}`)
    .join(" · ");
}

/**
 * Whose actions a staff member may read: an admin reads everything; a coordinator reads the
 * actions of people in their own program (its students, advisers and coordinators, and the
 * supervisors of its interns this term), not other programs, the admin or the OSPGE (B11).
 */
async function actorScope(me: Profile): Promise<string[] | null> {
  if (me.role === "admin") return null;
  if (!me.program_id) return [me.id];
  const [{ data: s }, { data: f }, { data: c }, term] = await Promise.all([
    db().from("student").select("user_id, student_id").eq("program_id", me.program_id),
    db().from("faculty_adviser").select("user_id").eq("program_id", me.program_id),
    db().from("practicum_coordinator").select("user_id").eq("program_id", me.program_id),
    getCurrentTerm(),
  ]);
  const ids = new Set<string>([me.id, ...[...(s ?? []), ...(f ?? []), ...(c ?? [])].map((r) => r.user_id as string)]);
  const studentIds = (s ?? []).map((r) => r.student_id as string);
  if (term && studentIds.length) {
    const { data: pl } = await db().from("placement").select("rep_id").eq("term_id", term.id).in("student_id", studentIds).not("rep_id", "is", null);
    const repIds = Array.from(new Set((pl ?? []).map((r) => r.rep_id as string)));
    if (repIds.length) {
      const { data: reps } = await db().from("hte_representative").select("user_id").in("rep_id", repIds);
      for (const r of reps ?? []) ids.add(r.user_id as string);
    }
  }
  return Array.from(ids);
}

export default async function AuditPage(props: PageProps) {
  const searchParams = await props.searchParams;
  const me = await requireStaff();
  const q = searchParams?.q?.trim() ?? "";
  const logins = searchParams?.logins === "1";
  const page = Math.max(1, Number.parseInt(searchParams?.page ?? "1", 10) || 1);
  const scope = await actorScope(me);

  let query = db()
    .from("audit_log")
    .select("*", { count: "exact" })
    .order("created_at", { ascending: false })
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  if (scope) query = query.in("actor_id", scope);
  if (!logins) query = query.neq("action", "auth.login");
  if (q) query = query.or(`action.ilike.%${q.replace(/[%,()]/g, "")}%,actor_email.ilike.%${q.replace(/[%,()]/g, "")}%`);
  const { data, count } = await query;
  const entries = (data ?? []).map((row) => ({ ...row, details: openAuditDetails(row.action as string, row.entity_id as string | null, row.details) }) as typeof row);
  const pages = Math.max(1, Math.ceil((count ?? 0) / PAGE_SIZE));
  const link = (n: number) => `/coordinator/audit?${new URLSearchParams({ ...(q ? { q } : {}), ...(logins ? { logins: "1" } : {}), page: String(n) })}`;

  return (
    <Card title="Audit log">
      <p className="mb-3 text-xs text-muted">
        Every key action, with who did it and when. Entries cannot be edited or deleted.
        {scope ? " You see the actions of people in your program." : ""}
      </p>
      <form method="get" className="mb-3 flex flex-wrap items-center gap-2">
        <Input aria-label="Filter audit log" name="q" defaultValue={q} placeholder="Filter by action or email, e.g. submission" className="max-w-sm" />
        <label className="flex min-h-10 items-center gap-2 text-sm text-ink">
          <input type="checkbox" name="logins" value="1" defaultChecked={logins} className="h-4 w-4" /> Include sign-ins
        </label>
        <Button variant="secondary">Filter</Button>
      </form>
      {(data ?? []).length === 0 ? (
        <Empty>
          {q || logins ? (
            <>
              No entries match this filter.{" "}
              <Link href="/coordinator/audit" className="font-medium text-action hover:underline">
                Clear filters
              </Link>
            </>
          ) : (
            "No entries."
          )}
        </Empty>
      ) : (
        <>
          <Table label="Audit log entries" head={["When", "Who", "Action", "Record", "Details"]}>
            {entries.map((row) => (
              <tr key={row.log_id as number}>
                <Td className="whitespace-nowrap">{formatDateTime(row.created_at as string)}</Td>
                <Td>{(row.actor_email as string) ?? "system"}</Td>
                <Td className="font-medium text-ink">
                  <span title={row.action as string}>{actionLabel(row.action as string)}</span>
                </Td>
                <Td className="text-xs text-muted">
                  {row.entity as string} {row.entity_id ? `· ${(row.entity_id as string).slice(0, 8)}` : ""}
                </Td>
                <Td className="text-xs text-muted">
                  {detailsText(row.details) ? (
                    // td ignores max-width in an auto-layout table, so the truncation lives on an inner span.
                    // On a phone (cards) the line wraps instead of being cut (CF1, 2026-12-14).
                    <span className="block break-words sm:inline-block sm:max-w-[260px] sm:truncate sm:align-bottom" title={detailsText(row.details)}>
                      {detailsText(row.details)}
                    </span>
                  ) : (
                    "—"
                  )}
                </Td>
              </tr>
            ))}
          </Table>
          <nav aria-label="Audit log pages" className="mt-4 flex flex-wrap items-center justify-between gap-2 text-sm">
            <span className="text-muted">
              {count ?? 0} entries · page {Math.min(page, pages)} of {pages}
            </span>
            <span className="flex gap-2">
              {page > 1 && (
                <Link href={link(page - 1)} className="inline-flex min-h-10 items-center rounded-md border border-border bg-white px-3 font-semibold text-ink hover:bg-surface">
                  Newer
                </Link>
              )}
              {page < pages && (
                <Link href={link(page + 1)} className="inline-flex min-h-10 items-center rounded-md border border-border bg-white px-3 font-semibold text-ink hover:bg-surface">
                  Older
                </Link>
              )}
            </span>
          </nav>
        </>
      )}
    </Card>
  );
}
