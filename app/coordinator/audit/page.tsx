import { Card } from "@/components/ui/Card";
import { Button, Empty, Input, Table, Td } from "@/components/ui/Form";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/auth";
import { formatDateTime, type PageProps } from "@/lib/flash";

export const dynamic = "force-dynamic";

export default async function AuditPage({ searchParams }: PageProps) {
  await requireStaff();
  const q = searchParams?.q?.trim() ?? "";
  let query = db().from("audit_log").select("*").order("created_at", { ascending: false }).limit(300);
  if (q) query = query.or(`action.ilike.%${q.replace(/[%,()]/g, "")}%,actor_email.ilike.%${q.replace(/[%,()]/g, "")}%`);
  const { data } = await query;

  return (
    <Card title="Audit log">
      <p className="mb-3 text-xs text-muted-light">Every key action, with who did it and when. Entries cannot be edited or deleted.</p>
      <form method="get" className="mb-3 flex gap-2">
        <Input name="q" defaultValue={q} placeholder="Filter by action or email, e.g. submission or login" className="max-w-sm" />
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
              <Td className="font-medium text-ink">{row.action as string}</Td>
              <Td className="text-xs text-muted">
                {row.entity as string} {row.entity_id ? `· ${(row.entity_id as string).slice(0, 8)}` : ""}
              </Td>
              <Td className="max-w-[320px] truncate text-xs text-muted">{row.details ? JSON.stringify(row.details) : ""}</Td>
            </tr>
          ))}
        </Table>
      )}
    </Card>
  );
}
