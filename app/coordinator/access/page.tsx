import { Card } from "@/components/ui/Card";
import { Button, Empty, Field, Flash, Input, Table, Td } from "@/components/ui/Form";
import { requireStaff } from "@/lib/auth";
import { db, getProfilesByUserIds, listPrograms } from "@/lib/db";
import { listTerms } from "@/lib/practicum";
import type { PageProps } from "@/lib/flash";
import { formatDateTime } from "@/lib/time";
import { decideAccessRequest, resolveCorrection } from "@/app/coordinator/actions";

export const dynamic = "force-dynamic";

/** Coordinator: students asking for access (not on the list), and "Something is wrong" reports. */
export default async function AccessRequestsPage(props: PageProps) {
  const searchParams = await props.searchParams;
  const me = await requireStaff();
  const isAdmin = me.role === "admin";
  let requestQuery = db().from("access_request").select("*").eq("status", "pending").order("created_at");
  if (!isAdmin) requestQuery = requestQuery.eq("program_id", me.program_id ?? "");
  const [{ data: requests }, { data: corrections }, programs, terms] = await Promise.all([
    requestQuery,
    db().from("correction_request").select("*").eq("status", "open").order("created_at"),
    listPrograms(),
    listTerms(),
  ]);
  const students = await getProfilesByUserIds((corrections ?? []).map((c) => c.user_id));
  const studentById = new Map(students.filter((s) => isAdmin || s.program_id === me.program_id).map((s) => [s.id, s]));
  const mine = (corrections ?? []).filter((c) => studentById.has(c.user_id));
  const programCode = new Map(programs.map((p) => [p.id, p.code]));
  const termName = new Map(terms.map((t) => [t.id, t.name]));

  return (
    <>
      <Flash searchParams={searchParams} />
      <Card title={`Access requests (${requests?.length ?? 0})`}>
        <p className="mb-3 text-sm text-muted">
          Students who signed in with their MCL Microsoft account but are not on this term&apos;s list. The name and email come from Microsoft; the student typed the rest. Check them before
          approving.
        </p>
        {!requests?.length ? (
          <Empty>No requests waiting.</Empty>
        ) : (
          <Table head={["Sent", "Name and email", "Student number", "Program", "Term", "Note", "Decision"]}>
            {requests.map((r) => (
              <tr key={r.request_id}>
                <Td>{formatDateTime(r.created_at)}</Td>
                <Td>
                  <span className="font-medium text-ink">{r.name}</span>
                  <span className="block text-xs text-muted">{r.email}</span>
                </Td>
                <Td>{r.student_number}</Td>
                <Td>{programCode.get(r.program_id) ?? "—"}</Td>
                <Td>{termName.get(r.term_id) ?? "—"}</Td>
                <Td>{r.note ?? "—"}</Td>
                <Td>
                  <div className="flex flex-col gap-2">
                    <form action={decideAccessRequest}>
                      <input type="hidden" name="id" value={r.request_id} />
                      <input type="hidden" name="decision" value="approve" />
                      <Button pendingText="Approving…" confirm={`Approve ${r.name}? They are added to the list and can open the practicum pages.`}>
                        Approve
                      </Button>
                    </form>
                    <details>
                      <summary className="cursor-pointer text-xs font-semibold text-brand">Reject</summary>
                      <form action={decideAccessRequest} className="mt-2 space-y-2">
                        <input type="hidden" name="id" value={r.request_id} />
                        <input type="hidden" name="decision" value="reject" />
                        <Field label="Reason (the student sees it)">
                          <Input name="reason" required minLength={3} maxLength={500} />
                        </Field>
                        <Button variant="danger" pendingText="Rejecting…">
                          Reject
                        </Button>
                      </form>
                    </details>
                  </div>
                </Td>
              </tr>
            ))}
          </Table>
        )}
      </Card>

      <Card title={`Corrections reported by students (${mine.length})`}>
        <p className="mb-3 text-sm text-muted">Students can&apos;t edit their official details. Fix them on the Accounts page or in the next list upload, then mark the report handled.</p>
        {!mine.length ? (
          <Empty>No open reports.</Empty>
        ) : (
          <Table head={["Sent", "Student", "What is wrong", ""]}>
            {mine.map((c) => {
              const s = studentById.get(c.user_id);
              return (
                <tr key={c.request_id}>
                  <Td>{formatDateTime(c.created_at)}</Td>
                  <Td>
                    <span className="font-medium text-ink">{s?.full_name}</span>
                    <span className="block text-xs text-muted">
                      {s?.student_no} · {s?.email}
                    </span>
                  </Td>
                  <Td>{c.message}</Td>
                  <Td>
                    <form action={resolveCorrection}>
                      <input type="hidden" name="id" value={c.request_id} />
                      <Button variant="secondary" pendingText="Saving…">
                        Mark handled
                      </Button>
                    </form>
                  </Td>
                </tr>
              );
            })}
          </Table>
        )}
      </Card>
    </>
  );
}
