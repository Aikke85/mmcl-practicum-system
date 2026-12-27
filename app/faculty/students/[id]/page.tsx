import { INTEGRITY_TEXT } from "@/lib/integrity-text";
import { notFound } from "next/navigation";
import { ReviewWord } from "@/components/practicum/Attendance";
import { Button, Field, Flash, Input, Select, Textarea } from "@/components/ui/Form";
import { KeepDraft } from "@/components/ui/KeepDraft";
import { StepTracker } from "@/components/practicum/Tracker";
import { RequirementList } from "@/components/practicum/Requirements";
import { EvaluationView, VisitList } from "@/components/practicum/Evaluations";
import { Section, StaffLead, type Todo } from "@/components/practicum/StaffLead";
import { EmptyLine, FormSheet, Sheet, StatusText, type Tone } from "@/components/practicum/StudentUi";
import { listCriteria } from "@/lib/db";
import { openForDisplay } from "@/lib/crypto";
import { requireRole } from "@/lib/auth";
import { loadPlacementBundle } from "@/lib/practicum";
import { adviserCanReview } from "@/lib/journal-review";
import { formatDate, type PageProps } from "@/lib/flash";
import { todayManila } from "@/lib/time";
import type { Journal } from "@/lib/types";
import { logVisit, reviewJournal, submitAdviserEvaluation } from "@/app/faculty/actions";

export const dynamic = "force-dynamic";

/** One status per week, as the adviser needs it (supervisor review first, then the adviser's). */
function weekStatus(j: Journal, hasSupervisor: boolean): { label: string; tone: Tone; yourTurn: boolean } {
  if (j.status === "acknowledged") return { label: "Acknowledged", tone: "green", yourTurn: false };
  if (j.status === "returned") return { label: "Returned to the student", tone: "red", yourTurn: false };
  if (j.rep_status === "rejected") return { label: "Rejected by the supervisor; the student is fixing it", tone: "red", yourTurn: false };
  if (hasSupervisor && j.rep_status !== "approved") return { label: "Waiting for the company supervisor", tone: "neutral", yourTurn: false };
  return { label: "Needs your review", tone: "amber", yourTurn: true };
}

export default async function FacultyStudentPage(props: PageProps & { params: Promise<{ id: string }> }) {
  const [params, searchParams] = await Promise.all([props.params, props.searchParams]);
  const me = await requireRole("faculty");
  const [b, criteria] = await Promise.all([loadPlacementBundle(params.id), listCriteria()]);
  if (!b || !me.adviser_id || b.placement.adviser_id !== me.adviser_id) notFound();

  const hasSupervisor = Boolean(b.placement.supervisor_id);
  const placed = Boolean(b.company);
  const toReview = b.journals.filter((j) => adviserCanReview(j, hasSupervisor));
  const todos: Todo[] = [
    ...toReview.map((j) => ({ label: `Review the journal for the week of ${formatDate(j.week_date)}`, href: `#journal-${j.id}` })),
    ...(placed && b.visits.length === 0 ? [{ label: "Log your first company visit", href: "#visits" }] : []),
    ...(placed && !b.placement.adviser_eval && !b.placement.integrity_failed.includes("adviser_eval") && ["completed", "not_completed"].includes(b.placement.status) ? [{ label: "Give your P / F / C evaluation", href: "#evaluation" }] : []),
  ];
  const dayRow = (r: (typeof b.timeRecords)[number]) => (
    <li key={r.id} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-4 py-2.5 text-sm sm:px-5">
      <span className="text-ink">
        {formatDate(r.date)}
        <span className="text-muted">
          {" "}
          · {r.time_in?.slice(0, 5) ?? "—"} to {r.time_out?.slice(0, 5) ?? "—"} · {r.hours % 1 ? r.hours.toFixed(1) : r.hours} h
        </span>
      </span>
      <ReviewWord status={r.status} />
    </li>
  );
  const docsApproved = b.requirements.filter((r) => r.latest?.status === "approved").length;
  const notPlaced = (
    <p className="mb-3 rounded-[8px] border border-warn/30 bg-warn-soft px-4 py-2.5 text-sm text-warn">
      {b.student.full_name} isn&apos;t placed with a company yet. You can still save this, but there is no company or supervisor on record.
    </p>
  );

  return (
    <div className="space-y-8">
      <Flash searchParams={searchParams} />
      <StaffLead b={b} todos={todos} calm="Nothing is waiting for you on this student." />

      <Section id="journals" title="Weekly journals" help={hasSupervisor ? "The company supervisor approves each week first; then you acknowledge it or return it." : undefined}>
        {b.journals.length === 0 ? (
          <EmptyLine>No journals yet.</EmptyLine>
        ) : (
          <Sheet>
            {b.journals.map((j) => {
              const s = weekStatus(j, hasSupervisor);
              return (
                <li key={j.id} id={`journal-${j.id}`} className="scroll-mt-24 px-4 py-3.5 sm:px-5">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="text-sm font-semibold text-ink">Week of {formatDate(j.week_date)}</p>
                    <StatusText tone={s.tone}>{s.label}</StatusText>
                  </div>
                  <p className="mt-1.5 whitespace-pre-wrap text-sm text-muted">{j.content}</p>
                  {j.rep_reason && <p className="mt-1.5 text-xs text-ink">Supervisor: {j.rep_reason}</p>}
                  {j.adviser_remarks && <p className="mt-1.5 text-xs text-ink">Your remarks: {j.adviser_remarks}</p>}
                  {j.status === "submitted" && j.rep_status !== "rejected" && (
                    <form action={reviewJournal} className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-end">
                      <KeepDraft id={`journal-${j.id}`} />
                      <input type="hidden" name="placement_id" value={b.placement.id} />
                      <input type="hidden" name="journal_id" value={j.id} />
                      <Input aria-label="Remarks" name="remarks" placeholder="Remarks (required when returning)" maxLength={1000} />
                      <div className="flex gap-2">
                        {s.yourTurn && (
                          <Button name="decision" value="acknowledged" variant="success">
                            Acknowledge
                          </Button>
                        )}
                        <Button name="decision" value="returned" variant="danger">
                          Return
                        </Button>
                      </div>
                    </form>
                  )}
                </li>
              );
            })}
          </Sheet>
        )}
      </Section>

      <Section id="visits" title="Company visits">
        <div className="grid gap-5 lg:grid-cols-2">
          <FormSheet>
            <h3 className="mb-3 text-sm font-bold text-ink">Log a visit</h3>
            {!placed && notPlaced}
            <form action={logVisit} className="grid gap-3 sm:grid-cols-2">
              <KeepDraft id="visit" />
              <input type="hidden" name="placement_id" value={b.placement.id} />
              <Field label="Visit date">
                <Input type="date" name="visit_date" required max={todayManila()} />
              </Field>
              <Field label="How">
                <Select name="mode" defaultValue="on-site">
                  <option value="on-site">On-site</option>
                  <option value="online">Online</option>
                  <option value="phone">Phone</option>
                </Select>
              </Field>
              <div className="sm:col-span-2">
                <Field label="What you observed">
                  <Textarea name="observations" required minLength={10} maxLength={4000} />
                </Field>
              </div>
              <Field label="Supervisor's feedback">
                <Textarea name="supervisor_feedback" maxLength={4000} />
              </Field>
              <Field label="Company strengths">
                <Textarea name="company_strengths" maxLength={4000} />
              </Field>
              <Field label="Send next year's students here?">
                <Select name="endorse_next_batch" defaultValue="undecided">
                  <option value="yes">Yes</option>
                  <option value="no">No</option>
                  <option value="undecided">Undecided</option>
                </Select>
              </Field>
              <Field label="Proof of visit (optional)" hint="Photo, screenshot, PDF or Word file.">
                <Input type="file" name="proof" accept=".pdf,.jpg,.jpeg,.png,.doc,.docx" />
              </Field>
              <div className="sm:col-span-2">
                <Button>Save visit</Button>
              </div>
            </form>
          </FormSheet>
          <div>
            <h3 className="mb-3 text-sm font-bold text-ink">Visits so far ({b.visits.length})</h3>
            <VisitList visits={b.visits} />
          </div>
        </div>
      </Section>

      {/* The evaluations the P/F/C rests on come before the P/F/C form (AF3, 2026-12-14). */}
      <Section id="evaluations" title="Evaluations">
        <div className="grid gap-5 lg:grid-cols-2">
          <FormSheet>
            <h3 className="mb-2 text-sm font-bold text-ink">Company supervisor&apos;s evaluation of the student</h3>
            <EvaluationView evaluation={b.evaluations.find((e) => e.kind === "performance")} criteria={criteria} emptyText="Not submitted yet." />
          </FormSheet>
          <FormSheet>
            <h3 className="mb-2 text-sm font-bold text-ink">Student&apos;s rating of the company</h3>
            <EvaluationView evaluation={b.evaluations.find((e) => e.kind === "host")} criteria={criteria} emptyText="Not submitted yet." />
          </FormSheet>
        </div>
      </Section>

      <Section id="evaluation" title="Your evaluation (P / F / C)" help="Based on the company supervisor's evaluation and the student's requirements. P = Pass, F = Fail, C = Continuing.">
        <FormSheet>
          {!placed && notPlaced}
          {b.placement.integrity_failed.includes("adviser_eval") && (
            <p role="alert" className="mb-3 text-sm font-semibold text-brand">
              {INTEGRITY_TEXT}: your saved evaluation was changed outside the system. Saving is blocked until the administrator restores it from a backup.
            </p>
          )}
          <form action={submitAdviserEvaluation} className="grid gap-3 sm:grid-cols-[180px_1fr_auto] sm:items-end">
            <KeepDraft id="evaluation" />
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
            <Button confirm={`Send this evaluation of ${b.student.full_name} to the coordinator?`}>{b.placement.adviser_eval ? "Update" : "Submit"}</Button>
          </form>
        </FormSheet>
      </Section>

      <Section id="time" title="Time record" help={`${b.timeRecords.length} days logged. Only days the company supervisor approved count toward the hours.`}>
        {b.timeRecords.length === 0 ? (
          <EmptyLine>No time records yet.</EmptyLine>
        ) : (
          <>
            {/* The last 7 days; the rest behind Show all, so the page stays short (AF3, 2026-12-14). */}
            <Sheet>{b.timeRecords.slice(0, 7).map(dayRow)}</Sheet>
            {b.timeRecords.length > 7 && (
              <details className="mt-2">
                <summary className="cursor-pointer px-1 py-2 text-sm font-semibold text-action">
                  Show all {b.timeRecords.length} days
                </summary>
                <Sheet>{b.timeRecords.slice(7).map(dayRow)}</Sheet>
              </details>
            )}
          </>
        )}
      </Section>

      {/* For reaching the student: the coordinator and the adviser see these (aike, 2026-12-13). */}
      <Section id="contact" title="Contact">
        <FormSheet>
          <dl className="grid gap-x-6 gap-y-1.5 text-sm sm:grid-cols-[max-content_1fr]">
            <dt className="text-muted">Email</dt>
            <dd className="min-w-0 break-words text-ink">{b.student.email}</dd>
            <dt className="text-muted">Mobile</dt>
            <dd className="min-w-0 break-words text-ink">{openForDisplay(b.student.phone_enc) || "—"}</dd>
            <dt className="text-muted">Guardian</dt>
            <dd className="min-w-0 break-words text-ink">{openForDisplay(b.student.guardian_enc) || "—"}</dd>
          </dl>
        </FormSheet>
      </Section>

      <Section id="progress" title="Progress" help="Read only. The coordinator ticks steps and reviews documents.">
        <FormSheet>
          <StepTracker steps={b.steps} />
          <details className="mt-5 border-t border-border pt-4">
            <summary className="cursor-pointer text-sm font-semibold text-ink">
              Documents ({docsApproved} of {b.requirements.length} approved)
            </summary>
            <div className="mt-3">
              <RequirementList items={b.requirements} />
            </div>
          </details>
        </FormSheet>
      </Section>
    </div>
  );
}
