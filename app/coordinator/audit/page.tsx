import { Card } from "@/components/ui/Card";
import { Button, Empty, Input, Table, Td } from "@/components/ui/Form";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/auth";
import { formatDateTime, type PageProps } from "@/lib/flash";

export const dynamic = "force-dynamic";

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

export default async function AuditPage(props: PageProps) {
  const searchParams = await props.searchParams;
  await requireStaff();
  const q = searchParams?.q?.trim() ?? "";
  let query = db().from("audit_log").select("*").order("created_at", { ascending: false }).limit(300);
  if (q) query = query.or(`action.ilike.%${q.replace(/[%,()]/g, "")}%,actor_email.ilike.%${q.replace(/[%,()]/g, "")}%`);
  const { data } = await query;

  return (
    <Card title="Audit log">
      <p className="mb-3 text-xs text-muted-light">Every key action, with who did it and when. Entries cannot be edited or deleted.</p>
      <form method="get" className="mb-3 flex gap-2">
        <Input aria-label="Filter audit log" name="q" defaultValue={q} placeholder="Filter by action or email, e.g. submission or login" className="max-w-sm" />
        <Button variant="secondary">Filter</Button>
      </form>
      {(data ?? []).length === 0 ? (
        <Empty>No entries.</Empty>
      ) : (
        <Table head={["When", "Who", "Action", "Record", "Details"]}>
          {(data ?? []).map((row) => (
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
                  <span className="inline-block max-w-[220px] sm:max-w-[260px] truncate align-bottom" title={detailsText(row.details)}>
                    {detailsText(row.details)}
                  </span>
                ) : (
                  "—"
                )}
              </Td>
            </tr>
          ))}
        </Table>
      )}
    </Card>
  );
}
