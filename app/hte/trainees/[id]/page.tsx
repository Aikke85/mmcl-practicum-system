import { notFound } from "next/navigation";
import { Card } from "@/components/ui/Card";
import { Pill } from "@/components/ui/Pill";
import { Button, Empty, Field, Flash, Input, Select } from "@/components/ui/Form";
import { HoursProgress } from "@/components/practicum/Tracker";
import { RatingForm } from "@/components/practicum/RatingForm";
import { AttendanceSummary, ReviewPill } from "@/components/practicum/Attendance";
import { listCriteria } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { loadPlacementBundle } from "@/lib/practicum";
import { ATTENDANCE_LABEL } from "@/lib/constants";
import { formatDate, type PageProps } from "@/lib/flash";
import { recordAttendance, reviewTimeRecord, submitPerformanceEvaluation, verifyJournal, verifyTimeRecords } from "@/app/hte/actions";

export const dynamic = "force-dynamic";

export default async function TraineePage(props: PageProps & { params: Promise<{ id: string }> }) {
  const [params, searchParams] = await Promise.all([props.params, props.searchParams]);
  const me = await requireRole("hte");
  const b = await loadPlacementBundle(params.id);
  if (!b || !me.rep_id || b.placement.supervisor_id !== me.rep_id) notFound();
  const criteria = await listCriteria("performance", true);
  const existing = b.evaluations.find((e) => e.kind === "performance") ?? null;
  const pending = b.timeRecords.filter((r) => r.status === "pending");

  return (
    <>
      <Flash searchParams={searchParams} />
      <Card title={b.student.full_name}>
        <p className="mb-4 text-sm text-muted">
          {b.program?.name ?? ""}
          {b.placement.position ? ` · ${b.placement.position}` : ""} · Adviser: {b.adviser?.full_name ?? "not assigned"}
        </p>
        <HoursProgress hours={b.hours} required={b.placement.required_hours} pending={b.pendingHours} />
      </Card>

      <Card title="Attendance summary">
        <AttendanceSummary records={b.timeRecords} />
        <form action={recordAttendance} className="mt-4 grid gap-3 sm:grid-cols-4 sm:items-end">
          <input type="hidden" name="placement_id" value={b.placement.id} />
          <Field label="Date">
            <Input type="date" name="date" required />
          </Field>
          <Field label="Mark as">
            <Select name="attendance" defaultValue="late">
              <option value="late">Late</option>
              <option value="absent">Absent</option>
            </Select>
          </Field>
          <Field label="Note (optional)">
            <Input name="note" maxLength={300} />
          </Field>
          <div>
            <Button variant="secondary">Record</Button>
          </div>
        </form>
        <p className="mt-2 text-[11px] text-muted-light">An absence on a day with no time record is saved as a 0-hour day.</p>
      </Card>

      <Card title="Daily time record">
        {b.timeRecords.length === 0 ? (
          <Empty>No time records yet.</Empty>
        ) : (
          <>
            {pending.length > 0 && (
              <form action={verifyTimeRecords} className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-surface px-3 py-2">
                <input type="hidden" name="placement_id" value={b.placement.id} />
                {pending.map((r) => (
                  <input key={r.id} type="hidden" name="dtr_id" value={r.id} />
                ))}
                <span className="text-xs text-muted">
                  {pending.length} day{pending.length > 1 ? "s" : ""} waiting for your review. Approved days can no longer be changed by the trainee.
                </span>
                <Button variant="success">Approve all pending</Button>
              </form>
            )}
            <ul className="divide-y divide-border text-sm">
              {b.timeRecords.map((r) => (
                <li key={r.id} id={`dtr-${r.id}`} className="scroll-mt-20 py-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span>
                      {formatDate(r.date)} · {r.time_in?.slice(0, 5) ?? "—"} to {r.time_out?.slice(0, 5) ?? "—"} · {r.hours.toFixed(2)} h
                    </span>
                    <div className="flex gap-2">
                      {r.attendance && r.attendance !== "present" && (
                        <Pill tone={r.attendance === "absent" ? "red" : "amber"}>{ATTENDANCE_LABEL[r.attendance]}</Pill>
                      )}
                      <ReviewPill status={r.status} />
                    </div>
                  </div>
                  {r.review_reason && <p className="mt-1 text-xs text-muted">Reason: {r.review_reason}</p>}
                  {r.attendance_note && <p className="mt-1 text-xs text-muted">Attendance note: {r.attendance_note}</p>}
                  <form action={reviewTimeRecord} className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-center">
                    <input type="hidden" name="placement_id" value={b.placement.id} />
                    <input type="hidden" name="dtr_id" value={r.id} />
                    {r.status === "pending" ? (
                      <>
                        <Select aria-label="Attendance" name="attendance" defaultValue={r.attendance ?? "present"} className="sm:max-w-[130px]">
                          <option value="present">Present</option>
                          <option value="late">Late</option>
                        </Select>
                        <Input aria-label="Reason (required to reject)" name="reason" placeholder="Reason (required to reject)" maxLength={300} required />
                        <div className="flex gap-2">
                          {/* Approving needs no reason, so it skips the browser's required check. */}
                          <Button name="decision" value="approved" variant="success" formNoValidate>
                            Approve
                          </Button>
                          <Button name="decision" value="rejected" variant="danger">
                            Reject
                          </Button>
                        </div>
                      </>
                    ) : (
                      <Button name="decision" value="pending" variant="secondary">
                        Undo decision
                      </Button>
                    )}
                  </form>
                </li>
              ))}
            </ul>
          </>
        )}
      </Card>

      <Card title="Weekly journals">
        {b.journals.length === 0 ? (
          <Empty>No journals yet.</Empty>
        ) : (
          <ul className="space-y-3">
            {b.journals.map((j) => (
              <li key={j.id} id={`journal-${j.id}`} className="scroll-mt-20 rounded-xl border border-border p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-ink">Week of {formatDate(j.week_date)}</p>
                  <ReviewPill status={j.rep_status} />
                </div>
                <p className="mt-2 whitespace-pre-wrap text-xs text-muted">{j.content}</p>
                {j.rep_reason && <p className="mt-2 text-xs text-ink">Your reason: {j.rep_reason}</p>}
                <form action={verifyJournal} className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
                  <input type="hidden" name="placement_id" value={b.placement.id} />
                  <input type="hidden" name="journal_id" value={j.id} />
                  {j.status === "acknowledged" ? (
                    <p className="text-xs text-muted">Acknowledged by the adviser. This week is closed.</p>
                  ) : j.rep_status === "pending" ? (
                    <>
                      <Input aria-label="Reason (required to reject)" name="reason" placeholder="Reason (required to reject)" maxLength={500} required />
                      <div className="flex gap-2">
                        <Button name="decision" value="approved" variant="success" formNoValidate>
                          Approve
                        </Button>
                        <Button name="decision" value="rejected" variant="danger">
                          Reject
                        </Button>
                      </div>
                    </>
                  ) : (
                    <Button name="undo" value="1" variant="secondary">
                      Undo decision
                    </Button>
                  )}
                </form>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card title="Performance evaluation">
        <p className="mb-3 text-xs text-muted-light">
          Rate the trainee&apos;s performance for the whole training period (1 = poor, 5 = excellent). It goes straight to the adviser and coordinator.
        </p>
        {criteria.length === 0 ? (
          <Empty>The coordinator has not set up the evaluation criteria yet.</Empty>
        ) : (
          <RatingForm
            criteria={criteria}
            existing={existing}
            action={submitPerformanceEvaluation}
            hidden={{ placement_id: b.placement.id }}
            submitLabel={existing ? "Update evaluation" : "Submit evaluation"}
          />
        )}
      </Card>
    </>
  );
}
