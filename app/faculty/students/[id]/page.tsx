import { notFound } from "next/navigation";
import { ReviewPill } from "@/components/practicum/Attendance";
import { Card } from "@/components/ui/Card";
import { Pill } from "@/components/ui/Pill";
import { Button, Empty, Field, Flash, Input, Select, Table, Td, Textarea } from "@/components/ui/Form";
import { HoursProgress, PlacementFacts, StatusPill, StepTracker } from "@/components/practicum/Tracker";
import { RequirementList } from "@/components/practicum/Requirements";
import { EvaluationView, VisitList } from "@/components/practicum/Evaluations";
import { listCriteria } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { loadPlacementBundle } from "@/lib/practicum";
import { formatDate, type PageProps } from "@/lib/flash";
import { JOURNAL_STATUS } from "@/lib/constants";
import { logVisit, reviewJournal, submitAdviserEvaluation } from "@/app/faculty/actions";

export const dynamic = "force-dynamic";

export default async function FacultyStudentPage(props: PageProps & { params: Promise<{ id: string }> }) {
  const [params, searchParams] = await Promise.all([props.params, props.searchParams]);
  const me = await requireRole("faculty");
  const b = await loadPlacementBundle(params.id);
  if (!b || !me.adviser_id || b.placement.adviser_id !== me.adviser_id) notFound();
  const criteria = await listCriteria();

  return (
    <>
      <Flash searchParams={searchParams} />
      <Card title={b.student.full_name} action={<StatusPill status={b.placement.status} />}>
        <PlacementFacts b={b} />
        <div className="mt-5">
          <HoursProgress hours={b.hours} required={b.placement.required_hours} pending={b.pendingHours} />
        </div>
      </Card>

      <Card title="Progress">
        <StepTracker steps={b.steps} />
      </Card>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="Weekly journals">
          {b.journals.length === 0 ? (
            <Empty>No journals yet.</Empty>
          ) : (
            <ul className="space-y-3">
              {b.journals.map((j) => (
                <li key={j.id} className="rounded-xl border border-border p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-ink">Week of {formatDate(j.week_date)}</p>
                    <div className="flex gap-2">
                      {j.rep_status !== "pending" && <Pill tone={j.rep_status === "approved" ? "blue" : "red"}>{j.rep_status === "approved" ? "Approved by HTE" : "Rejected by HTE"}</Pill>}
                      <Pill tone={JOURNAL_STATUS[j.status][1]}>{JOURNAL_STATUS[j.status][0]}</Pill>
                    </div>
                  </div>
                  <p className="mt-2 whitespace-pre-wrap text-xs text-muted">{j.content}</p>
                  {j.adviser_remarks && <p className="mt-2 text-xs text-ink">Your remarks: {j.adviser_remarks}</p>}
                  {j.status === "submitted" && b.placement.supervisor_id && j.rep_status !== "approved" && (
                    <p className="mt-3 text-xs text-muted">
                      {j.rep_status === "rejected" ? "The HTE supervisor rejected this week. The student needs to resubmit it." : "Waiting for the HTE supervisor to approve this week before you can acknowledge it."}
                    </p>
                  )}
                  {j.status === "submitted" && (
                    <form action={reviewJournal} className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-end">
                      <input type="hidden" name="placement_id" value={b.placement.id} />
                      <input type="hidden" name="journal_id" value={j.id} />
                      <Input name="remarks" placeholder="Remarks (required when returning)" maxLength={1000} />
                      <div className="flex gap-2">
                        <Button name="decision" value="acknowledged" variant="success" disabled={Boolean(b.placement.supervisor_id) && j.rep_status !== "approved"}>
                          Acknowledge
                        </Button>
                        <Button name="decision" value="returned" variant="danger">
                          Return
                        </Button>
                      </div>
                    </form>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card title="Daily time record">
          {b.timeRecords.length === 0 ? (
            <Empty>No time records yet.</Empty>
          ) : (
            <Table head={["Date", "In", "Out", "Hours", "HTE"]}>
              {b.timeRecords.map((r) => (
                <tr key={r.id}>
                  <Td>{formatDate(r.date)}</Td>
                  <Td>{r.time_in?.slice(0, 5) ?? "—"}</Td>
                  <Td>{r.time_out?.slice(0, 5) ?? "—"}</Td>
                  <Td>{r.hours.toFixed(2)}</Td>
                  <Td>
                    <ReviewPill status={r.status} />
                  </Td>
                </tr>
              ))}
            </Table>
          )}
        </Card>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="Log a company visit">
          <form action={logVisit} className="grid gap-3 sm:grid-cols-2">
            <input type="hidden" name="placement_id" value={b.placement.id} />
            <Field label="Visit date">
              <Input type="date" name="visit_date" required />
            </Field>
            <Field label="Mode">
              <Select name="mode" defaultValue="on-site">
                <option value="on-site">On-site</option>
                <option value="online">Online</option>
                <option value="phone">Phone</option>
              </Select>
            </Field>
            <div className="sm:col-span-2">
              <Field label="Observations of the student">
                <Textarea name="observations" required minLength={10} maxLength={4000} />
              </Field>
            </div>
            <Field label="Supervisor's feedback">
              <Textarea name="supervisor_feedback" maxLength={4000} />
            </Field>
            <Field label="Company strengths">
              <Textarea name="company_strengths" maxLength={4000} />
            </Field>
            <Field label="Endorse this company for the next batch?">
              <Select name="endorse_next_batch" defaultValue="undecided">
                <option value="yes">Yes</option>
                <option value="no">No</option>
                <option value="undecided">Undecided</option>
              </Select>
            </Field>
            <Field label="Proof of visit (optional)" hint="Photo, screenshot or document. Stored encrypted.">
              <Input type="file" name="proof" accept=".pdf,.jpg,.jpeg,.png" />
            </Field>
            <div className="flex items-end sm:col-span-2">
              <Button>Save visit</Button>
            </div>
          </form>
        </Card>
        <Card title="Visit history">
          <VisitList visits={b.visits} />
        </Card>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="HTE performance evaluation">
          <EvaluationView
            evaluation={b.evaluations.find((e) => e.kind === "performance")}
            criteria={criteria}
            emptyText="The HTE supervisor has not submitted the performance evaluation yet."
          />
        </Card>
        <Card title="Student's host evaluation">
          <EvaluationView evaluation={b.evaluations.find((e) => e.kind === "host")} criteria={criteria} emptyText="The student has not evaluated the host yet." />
        </Card>
      </div>

      <Card title="Adviser evaluation (P / F / C)">
        <p className="mb-3 text-xs text-muted-light">
          Based on the HTE evaluation and the student&apos;s compliance with practicum requirements. P = Pass, F = Fail, C = Continuing. Source: 2016 IRR
          (currency unconfirmed).
        </p>
        <form action={submitAdviserEvaluation} className="grid gap-3 sm:grid-cols-[160px_1fr_auto] sm:items-end">
          <input type="hidden" name="placement_id" value={b.placement.id} />
          <Field label="Result">
            <Select name="adviser_eval" defaultValue={b.placement.adviser_eval ?? ""} required>
              <option value="" disabled>
                Choose
              </option>
              <option value="P">P · Pass</option>
              <option value="F">F · Fail</option>
              <option value="C">C · Continuing</option>
            </Select>
          </Field>
          <Field label="Notes">
            <Input name="adviser_eval_notes" defaultValue={b.placement.adviser_eval_notes ?? ""} maxLength={2000} />
          </Field>
          <Button>{b.placement.adviser_eval ? "Update" : "Submit"}</Button>
        </form>
      </Card>

      <Card title="Requirements (read only)">
        <RequirementList items={b.requirements} />
      </Card>
    </>
  );
}
