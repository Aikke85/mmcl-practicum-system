import { INTEGRITY_TEXT } from "@/lib/integrity-text";
import { notFound } from "next/navigation";
import { Button, Field, Flash, Input, Select } from "@/components/ui/Form";
import { KeepDraft } from "@/components/ui/KeepDraft";
import { RatingForm } from "@/components/practicum/RatingForm";
import { AttendanceSummary, ReviewWord } from "@/components/practicum/Attendance";
import { Section, StaffLead, type Todo } from "@/components/practicum/StaffLead";
import { EmptyLine, FormSheet, Sheet, StatusText } from "@/components/practicum/StudentUi";
import { listCriteria } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { loadPlacementBundle } from "@/lib/practicum";
import { ATTENDANCE_LABEL } from "@/lib/constants";
import { formatDate, type PageProps } from "@/lib/flash";
import { mondayOf, todayManila } from "@/lib/time";
import type { TimeRecord } from "@/lib/types";
import { recordAttendance, reviewDayForm, reviewJournalForm, reviewTimeRecord, submitPerformanceEvaluation, verifyJournal, verifyTimeRecords } from "@/app/hte/actions";
import { SupervisorReviewForm } from "@/components/practicum/SupervisorReviewForm";

export const dynamic = "force-dynamic";

const hrs = (h: number) => `${h % 1 ? h.toFixed(1) : h} h`;
// A quiet text button that still has a 24 px tap target (WCAG 2.5.8).
const LINK_BUTTON = "inline-flex min-h-6 items-center px-1 text-xs font-semibold text-muted underline-offset-2 hover:text-action hover:underline";

function DayLine({ r }: { r: TimeRecord }) {
  return (
    <span className="text-sm text-ink">
      {formatDate(r.date)}
      <span className="text-muted">
        {" "}
        · {r.time_in?.slice(0, 5) ?? "—"} to {r.time_out?.slice(0, 5) ?? "—"} · {hrs(r.hours)}
      </span>
      {r.attendance && r.attendance !== "present" && (
        <StatusText tone={r.attendance === "absent" ? "red" : "amber"}> · {ATTENDANCE_LABEL[r.attendance]}</StatusText>
      )}
    </span>
  );
}

export default async function TraineePage(props: PageProps & { params: Promise<{ id: string }> }) {
  const [params, searchParams] = await Promise.all([props.params, props.searchParams]);
  const me = await requireRole("hte");
  const b = await loadPlacementBundle(params.id);
  if (!b || !me.rep_id || b.placement.supervisor_id !== me.rep_id || b.placement.status === "withdrawn") notFound();
  const criteria = await listCriteria("performance", true);
  const existing = b.evaluations.find((e) => e.kind === "performance") ?? null;

  const pending = b.timeRecords.filter((r) => r.status === "pending");
  const settled = b.timeRecords.filter((r) => r.status !== "pending");
  const journalsToReview = b.journals.filter((j) => j.rep_status === "pending" && j.status !== "acknowledged");
  const otherJournals = b.journals.filter((j) => !journalsToReview.includes(j));
  const required = b.placement.required_hours;
  const nearlyDone = required ? b.hours >= required * 0.9 : ["completed", "not_completed"].includes(b.placement.status);

  // Weeks (Monday to Sunday), newest first, with the hours that count (approved days).
  const weeks = new Map<string, TimeRecord[]>();
  for (const r of settled) weeks.set(mondayOf(r.date), [...(weeks.get(mondayOf(r.date)) ?? []), r]);

  const todos: Todo[] = [
    ...(pending.length ? [{ label: `Review ${pending.length} day${pending.length > 1 ? "s" : ""} of time record`, href: "#review-days" }] : []),
    ...journalsToReview.map((j) => ({ label: `Review the journal for the week of ${formatDate(j.week_date)}`, href: `#journal-${j.id}` })),
    ...(!existing && nearlyDone ? [{ label: "Submit the performance evaluation", href: "#evaluation" }] : []),
  ];

  return (
    <div className="space-y-8">
      <Flash searchParams={searchParams} />
      <StaffLead b={b} todos={todos} calm="Nothing is waiting for your review." />

      <Section id="review-days" title="Days to review" help="Approve each day, or reject it with a reason so the trainee knows what to fix. Approved days count toward the hours.">
        {pending.length === 0 ? (
          <EmptyLine>No days waiting for you.</EmptyLine>
        ) : (
          <>
            <Sheet>
              {pending.map((r) => (
                <li key={r.id} id={`dtr-${r.id}`} className="scroll-mt-24 px-4 py-3 sm:px-5">
                  <DayLine r={r} />
                  <SupervisorReviewForm action={reviewDayForm} kind="dtr" placementId={b.placement.id} recordId={r.id} attendance={r.attendance} />
                </li>
              ))}
            </Sheet>
            {pending.length > 1 && (
              <form action={verifyTimeRecords} className="mt-3 flex flex-wrap items-center gap-3">
                <input type="hidden" name="placement_id" value={b.placement.id} />
                {pending.map((r) => (
                  <input key={r.id} type="hidden" name="dtr_id" value={r.id} />
                ))}
                <Button variant="success" confirm={`Approve all ${pending.length} days as logged?`}>
                  Approve all {pending.length} days
                </Button>
                <span className="text-xs text-muted">Approved days can no longer be changed by the trainee.</span>
              </form>
            )}
          </>
        )}
      </Section>

      <Section id="journals" title="Weekly journals" help="You review each week first; then the adviser acknowledges it.">
        {b.journals.length === 0 ? (
          <EmptyLine>No journals yet.</EmptyLine>
        ) : (
          <Sheet>
            {[...journalsToReview, ...otherJournals].map((j) => {
              const waiting = journalsToReview.includes(j);
              return (
                <li key={j.id} id={`journal-${j.id}`} className="scroll-mt-24 px-4 py-3.5 sm:px-5">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="text-sm font-semibold text-ink">Week of {formatDate(j.week_date)}</p>
                    {waiting ? <StatusText tone="amber">Needs your review</StatusText> : <ReviewWord status={j.rep_status} />}
                  </div>
                  <p className="mt-1.5 whitespace-pre-wrap text-sm text-muted">{j.content}</p>
                  {j.rep_reason && <p className="mt-1.5 text-xs text-ink">Your reason: {j.rep_reason}</p>}
                  {j.status === "acknowledged" ? (
                    <p className="mt-1.5 text-xs text-muted">The adviser acknowledged this week, so it is closed.</p>
                  ) : waiting ? (
                    <SupervisorReviewForm action={reviewJournalForm} kind="journal" placementId={b.placement.id} recordId={j.id} />
                  ) : (
                    <form action={verifyJournal} className="mt-1.5">
                      <input type="hidden" name="placement_id" value={b.placement.id} />
                      <input type="hidden" name="journal_id" value={j.id} />
                      <button name="undo" value="1" className={LINK_BUTTON}>
                        Undo my decision
                      </button>
                    </form>
                  )}
                </li>
              );
            })}
          </Sheet>
        )}
      </Section>

      <Section id="days" title="Time record by week" help="Days you already approved or rejected. Totals count approved days only.">
        {weeks.size === 0 ? (
          <EmptyLine>Nothing reviewed yet.</EmptyLine>
        ) : (
          <div className="space-y-3">
            {Array.from(weeks.entries()).map(([monday, days]) => {
              const total = days.filter((d) => d.status === "approved").reduce((s, d) => s + d.hours, 0);
              return (
                <details key={monday} className="group rounded-[8px] border border-border bg-white" open={days.some((d) => d.status === "rejected")}>
                  <summary className="flex cursor-pointer list-none flex-wrap items-baseline justify-between gap-2 px-4 py-3 sm:px-5">
                    <span className="text-sm font-semibold text-ink">
                      <span className="mr-2 inline-block text-action transition-transform group-open:rotate-90">›</span>
                      Week of {formatDate(monday)}
                    </span>
                    <span className="text-sm text-ink">
                      <strong>{hrs(total)}</strong>
                      <span className="text-muted"> · {days.length} day{days.length > 1 ? "s" : ""}</span>
                    </span>
                  </summary>
                  <ul className="divide-y divide-border border-t border-border">
                    {days.map((r) => (
                      <li key={r.id} id={`dtr-${r.id}`} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-2.5 sm:px-5">
                        <div className="min-w-0">
                          <DayLine r={r} />
                          {r.review_reason && <p className="text-xs text-muted">Reason: {r.review_reason}</p>}
                          {r.attendance_note && <p className="text-xs text-muted">Note: {r.attendance_note}</p>}
                        </div>
                        <div className="flex items-center gap-3">
                          <ReviewWord status={r.status} />
                          <form action={reviewTimeRecord}>
                            <input type="hidden" name="placement_id" value={b.placement.id} />
                            <input type="hidden" name="dtr_id" value={r.id} />
                            <button name="decision" value="pending" className={LINK_BUTTON}>
                              Undo
                            </button>
                          </form>
                        </div>
                      </li>
                    ))}
                  </ul>
                </details>
              );
            })}
          </div>
        )}
      </Section>

      <Section id="attendance" title="Attendance">
        <FormSheet>
          <AttendanceSummary records={b.timeRecords} />
          <form action={recordAttendance} className="mt-4 grid gap-3 border-t border-border pt-4 sm:grid-cols-4 sm:items-end">
            <KeepDraft id="attendance" />
            <input type="hidden" name="placement_id" value={b.placement.id} />
            <Field label="Date">
              {/* Supervisor walk H4 (2026-12-10): the server refuses a future day; the picker stops at today. */}
              <Input type="date" name="date" required max={todayManila()} />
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
          <p className="mt-2 text-xs text-muted">An absence on a day with no time record is saved as a 0-hour day.</p>
        </FormSheet>
      </Section>

      <Section id="evaluation" title="Performance evaluation" help="For the whole training period (1 = poor, 5 = excellent). The adviser and coordinator see it right away.">
        {existing?.integrity_failed ? (
          <p role="alert" className="text-sm font-semibold text-brand">
            {INTEGRITY_TEXT}: the saved evaluation was changed outside the system. Ask the administrator to restore it from a backup.
          </p>
        ) : criteria.length === 0 ? (
          <EmptyLine>The school has not set up the evaluation criteria yet.</EmptyLine>
        ) : (
          <RatingForm
            criteria={criteria}
            existing={existing}
            action={submitPerformanceEvaluation}
            hidden={{ placement_id: b.placement.id }}
            submitLabel={existing ? "Update evaluation" : "Submit evaluation"}
            confirm={`Send this evaluation of ${b.student.full_name}? The adviser and coordinator will see it right away.`}
          />
        )}
      </Section>
    </div>
  );
}
