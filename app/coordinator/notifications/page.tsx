import { Card } from "@/components/ui/Card";
import { Button, Empty, Field, Flash, Input, Select, Table, Td, Textarea } from "@/components/ui/Form";
import { KeepDraft } from "@/components/ui/KeepDraft";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/auth";
import { formatDateTime, type PageProps } from "@/lib/flash";
import { broadcast } from "@/app/coordinator/actions";

export const dynamic = "force-dynamic";

const TARGETS = {
  students: "All my students",
  unplaced: "Students without a company",
  unfinished: "Placed students short on hours",
  faculty: "All practicum advisers",
  hte: "All company supervisors",
  everyone: "Everyone",
};
// A coordinator reaches their own program only (owner decision 2026-11-16), so the labels say so.
const COORDINATOR_LABELS: Partial<Record<keyof typeof TARGETS, string>> = {
  faculty: "Practicum advisers in my program",
  hte: "Company supervisors of my interns",
  everyone: "Everyone in my program",
};

export default async function CoordinatorNotificationsPage(props: PageProps) {
  const searchParams = await props.searchParams;
  const me = await requireStaff();
  const label = (k: keyof typeof TARGETS) => (me.role === "coordinator" ? COORDINATOR_LABELS[k] ?? TARGETS[k] : TARGETS[k]);
  const { data } = await db()
    .from("audit_log")
    .select("*")
    .eq("action", "notification.broadcast")
    .eq("actor_id", me.id)
    .order("created_at", { ascending: false })
    .limit(20);

  return (
    <>
      <Flash searchParams={searchParams} />
      <Card title="Send an announcement">
        <form action={broadcast} className="grid gap-3 md:grid-cols-2">
          <KeepDraft id="announcement" />
          <Field label="Send to">
            <Select name="target" defaultValue="students">
              {(Object.keys(TARGETS) as (keyof typeof TARGETS)[]).map((k) => (
                <option key={k} value={k}>
                  {label(k)}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Title">
            <Input name="title" required maxLength={150} placeholder="e.g. Practicum orientation on Friday" />
          </Field>
          <div className="md:col-span-2">
            <Field label="Details">
              <Textarea name="body" rows={4} maxLength={2000} />
            </Field>
          </div>
          <div>
            <Button pendingText="Sending…" confirm="Send this announcement now? Everyone in the selected audience will see it.">
              Send
            </Button>
          </div>
        </form>
      </Card>
      <Card title="Sent announcements">
        {(data ?? []).length === 0 ? (
          <Empty>None yet.</Empty>
        ) : (
          <Table head={["Sent", "Title", "To", "Recipients"]}>
            {(data ?? []).map((row) => {
              const d = (row.details ?? {}) as { title?: string; target?: keyof typeof TARGETS; recipients?: number };
              return (
                <tr key={row.log_id as number}>
                  <Td>{formatDateTime(row.created_at as string)}</Td>
                  <Td>{d.title}</Td>
                  <Td>{d.target && d.target in TARGETS ? label(d.target) : ""}</Td>
                  <Td>{d.recipients}</Td>
                </tr>
              );
            })}
          </Table>
        )}
      </Card>
    </>
  );
}
