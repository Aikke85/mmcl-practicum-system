import Link from "next/link";
import { BUTTON, BUTTON_BASE } from "@/components/ui/button-styles";
import { Card } from "@/components/ui/Card";
import { Pill } from "@/components/ui/Pill";
import { Button, Empty, Flash, Table, Td } from "@/components/ui/Form";
import { Notifications } from "@/components/practicum/Notifications";
import { db, getCompany, mapJournal, mapTimeRecord } from "@/lib/db";
import { attendanceCounts } from "@/components/practicum/Attendance";
import { requireRole } from "@/lib/auth";
import { getCurrentTerm } from "@/lib/practicum";
import { listPlacements } from "@/lib/lists";
import type { PageProps } from "@/lib/flash";
import { confirmAcceptance } from "@/app/hte/actions";

export const dynamic = "force-dynamic";

export default async function HteHome(props: PageProps) {
  const searchParams = await props.searchParams;
  const me = await requireRole("hte");
  const term = await getCurrentTerm();
  const rows = term && me.rep_id ? await listPlacements(term.id, { repId: me.rep_id }) : [];
  const ids = rows.map((r) => r.id);
  const [{ data: evals }, { data: dtr }, { data: journals }] = ids.length
    ? await Promise.all([
        db().from("performance_evaluation").select("placement_id").in("placement_id", ids),
        db().from("dtr").select("*").in("placement_id", ids),
        db().from("daily_journal").select("*").in("placement_id", ids),
      ])
    : [{ data: [] }, { data: [] }, { data: [] }];
  const evaluated = new Set((evals ?? []).map((e) => e.placement_id as string));
  const records = (dtr ?? []).map(mapTimeRecord);
  const journalRows = (journals ?? []).map(mapJournal);
  const toReview = (id: string) =>
    records.filter((r) => r.placement_id === id && r.status === "pending").length +
    // Same rule as the trainee page: a week the adviser already closed is not waiting for anyone.
    journalRows.filter((j) => j.placement_id === id && j.rep_status === "pending" && j.status !== "acknowledged").length;
  const flags = (id: string) => attendanceCounts(records.filter((r) => r.placement_id === id));
  const totalPending = ids.reduce((sum, id) => sum + toReview(id), 0);
  const company = await getCompany(me.company_id);

  return (
    <>
      <Flash searchParams={searchParams} />
      <div className="grid gap-5 lg:grid-cols-3">
        <Card title={`My trainees${company ? ` · ${company.name}` : ""}`} className="lg:col-span-2">
          {rows.length === 0 ? (
            <Empty>No trainees are assigned to you this term.</Empty>
          ) : (
            <>
            {totalPending > 0 && (
              <p className="mb-3 rounded-lg border border-warn/20 bg-warn-soft px-4 py-2.5 text-sm text-warn">
                {totalPending} item{totalPending > 1 ? "s are" : " is"} waiting for your review (time records and journals).
              </p>
            )}
            <Table head={["Trainee", "Program", "Hours", "To review", "Late / absent", "Acceptance", "Evaluation", ""]}>
              {rows.map((r) => (
                <tr key={r.id}>
                  <Td className="font-medium text-ink">{r.student.full_name}</Td>
                  <Td>{r.program?.code ?? "—"}</Td>
                  <Td>
                    {r.hours.toFixed(1)}
                    {r.required_hours ? ` / ${r.required_hours}` : ""}
                  </Td>
                  <Td>{toReview(r.id) ? <Pill tone="amber">{toReview(r.id)}</Pill> : "—"}</Td>
                  <Td>
                    {flags(r.id).late} / {flags(r.id).absent}
                  </Td>
                  <Td>
                    {r.acceptance_confirmed_at ? (
                      <Pill tone="green">Confirmed</Pill>
                    ) : (
                      <form action={confirmAcceptance}>
                        <input type="hidden" name="placement_id" value={r.id} />
                        <Button variant="secondary" confirm="Confirm that your company accepted this trainee? The school will be notified.">Confirm acceptance</Button>
                      </form>
                    )}
                  </Td>
                  <Td>{evaluated.has(r.id) ? <span className="text-xs font-semibold text-success">Submitted</span> : <span className="text-xs text-muted">Not yet</span>}</Td>
                  <Td>
                    <Link href={`/hte/trainees/${r.id}`} className={`${BUTTON_BASE} ${BUTTON.secondary} whitespace-nowrap`} aria-label={`Open ${r.student.full_name}`}>
                      Open
                    </Link>
                  </Td>
                </tr>
              ))}
            </Table>
          </>
          )}
        </Card>
        <Notifications userId={me.id} back="/hte" />
      </div>
    </>
  );
}
