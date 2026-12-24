import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { Empty, Flash } from "@/components/ui/Form";
import { DtrForm } from "@/components/practicum/DtrForm";
import { JournalForm } from "@/components/practicum/JournalForm";
import { EmptyLine, FormSheet, PageSection, Sheet, StatusText, type Tone } from "@/components/practicum/StudentUi";
import { getStudentBundle } from "@/lib/student";
import { formatDate, type PageProps } from "@/lib/flash";
import { addTimeRecord, submitJournal } from "@/app/student/actions";
import { formatDay, mondayOf, todayManila } from "@/lib/time";
import type { Journal, TimeRecord } from "@/lib/types";

export const dynamic = "force-dynamic";

const fmtHours = (h: number) => `${Number.isInteger(h) ? h : h.toFixed(1)} h`;
const dayName = formatDay;

/** One plain status per journal, from the supervisor's and the adviser's reviews. */
function journalStatus(j: Journal): { label: string; tone: Tone; note: string | null; fix: boolean } {
  if (j.status === "returned") return { label: "Returned by adviser", tone: "amber", note: j.adviser_remarks, fix: true };
  if (j.rep_status === "rejected") return { label: "Rejected by supervisor", tone: "amber", note: j.rep_reason, fix: true };
  if (j.status === "acknowledged") return { label: "Approved", tone: "green", note: j.adviser_remarks, fix: false };
  if (j.rep_status === "approved") return { label: "Waiting for adviser", tone: "neutral", note: null, fix: false };
  return { label: "Waiting for supervisor", tone: "neutral", note: null, fix: false };
}

function JournalText({ text }: { text: string }) {
  // Long entries start collapsed to a short preview.
  if (text.length <= 180) return <p className="mt-1 whitespace-pre-wrap text-sm text-muted">{text}</p>;
  return (
    <details className="group mt-1 text-sm text-muted">
      <summary className="cursor-pointer list-none">
        <span className="group-open:hidden">
          {text.slice(0, 180).trimEnd()}… <span className="font-semibold text-action">Read more</span>
        </span>
        <span className="hidden font-semibold text-action group-open:inline">Show less</span>
      </summary>
      <p className="mt-1 whitespace-pre-wrap">{text}</p>
    </details>
  );
}

export default async function TimeAndJournalPage(props: PageProps) {
  const searchParams = await props.searchParams;
  const { bundle } = await getStudentBundle();
  if (!bundle) return <Empty>No practicum term is open yet.</Empty>;
  const placed = Boolean(bundle.company);
  const today = todayManila();
  // ?edit=<date> fills the day form with a day that isn't approved yet, so a rejected day can be fixed in place.
  const editing = bundle.timeRecords.find((r) => r.date === searchParams.edit && r.status !== "approved") ?? null;
  // ?journal=<week> fills the journal form with a returned or rejected week.
  const fixing = bundle.journals.find((j) => j.week_date === searchParams.journal && journalStatus(j).fix) ?? null;
  const required = bundle.placement.required_hours;
  const pct = required ? Math.min(100, Math.round((bundle.hours / required) * 100)) : null;

  // Time records grouped by week (Monday), newest first.
  const weeks = new Map<string, TimeRecord[]>();
  for (const r of bundle.timeRecords) weeks.set(mondayOf(r.date), [...(weeks.get(mondayOf(r.date)) ?? []), r]);

  return (
    <>
      <Flash searchParams={searchParams} />

      {/* Hours first: the one number students check most. */}
      <div className="rounded-[8px] border border-border bg-white px-4 py-4">
        <p className="text-sm text-ink">
          <strong className="text-2xl font-bold text-navy">{fmtHours(bundle.hours).replace(" h", "")}</strong>
          <span className="text-muted">{required !== null ? ` of ${required} hours approved${pct !== null ? ` (${pct}%)` : ""}` : " hours approved (required hours not set for your program yet)"}</span>
          {bundle.pendingHours > 0 && <span className="text-muted">. {fmtHours(bundle.pendingHours)} waiting for your supervisor</span>}
        </p>
        <div className="mt-2 h-2 overflow-hidden rounded bg-track" role="img" aria-label={pct === null ? "Required hours not set" : `${pct} percent of required hours`}>
          <div className="h-full bg-action" style={{ width: `${pct ?? 0}%` }} />
        </div>
      </div>

      {!placed && (
        <p className="rounded-[8px] border border-border bg-white px-4 py-3 text-sm text-muted">
          You can log time and submit weekly journals once you are placed with a company.
        </p>
      )}

      <div className="grid gap-8 lg:grid-cols-2">
        <PageSection id="log-day" title={editing ? `Fix ${formatDate(editing.date)}` : "Log a day"} help={editing?.review_reason ? `Supervisor: ${editing.review_reason}` : undefined}>
          <FormSheet>
            <DtrForm action={addTimeRecord} today={today} editing={editing ? { id: editing.id, date: editing.date, time_in: editing.time_in, time_out: editing.time_out, hours: editing.hours } : null} disabled={!placed} />
          </FormSheet>
        </PageSection>

        <PageSection
          id="journal"
          title={fixing ? `Fix your journal for the week of ${formatDate(fixing.week_date)}` : "This week's journal"}
          help={fixing ? journalStatus(fixing).note ?? undefined : "One entry per week, day by day. Your supervisor and adviser review it."}
        >
          <FormSheet>
            <JournalForm
              key={fixing?.id ?? "new"}
              action={submitJournal}
              today={today}
              weekDefault={mondayOf(today)}
              fixing={fixing ? { id: fixing.id, week_date: fixing.week_date, content: fixing.content } : null}
              placed={placed}
              sent={bundle.journals.map((j) => ({ week: j.week_date, sentOn: formatDate(j.submitted_at), final: j.status === "acknowledged" && j.rep_status !== "rejected", content: j.content }))}
            />
          </FormSheet>
        </PageSection>
      </div>

      <PageSection id="time-records" title="Your time records">
        {weeks.size === 0 ? (
          <EmptyLine>{placed ? "No days logged yet. Log your first day above." : "Your time records will appear here once you are placed with a company."}</EmptyLine>
        ) : (
          <div className="space-y-4">
            {Array.from(weeks.entries()).map(([week, rows], i) => {
              const approved = rows.filter((r) => r.status === "approved").reduce((s, r) => s + r.hours, 0);
              const waiting = rows.filter((r) => r.status === "pending").reduce((s, r) => s + r.hours, 0);
              // Student review F3 (2026-12-13): every week was open, so "Your journals" sat 40 rows down.
              // The newest week and any week that needs attention stay open; the rest fold to one line.
              const attention = rows.some((r) => r.status !== "approved");
              return (
                <details key={week} className="group" open={i === 0 || attention}>
                  <summary className="mb-1.5 flex min-h-9 cursor-pointer list-none flex-wrap items-baseline justify-between gap-2 text-sm font-semibold text-ink hover:text-action">
                    <span className="inline-flex items-baseline gap-1.5">
                      <ChevronRight size={14} aria-hidden="true" className="shrink-0 self-center text-muted transition-transform group-open:rotate-90" />
                      Week of {formatDate(week)}
                    </span>
                    <span className="text-xs font-normal text-muted">
                      {fmtHours(approved)} approved{waiting ? `, ${fmtHours(waiting)} waiting` : ""}
                    </span>
                  </summary>
                  <Sheet>
                    {rows.map((r) => (
                      <li key={r.id} className="flex flex-wrap items-start gap-x-4 gap-y-1 px-4 py-2.5 text-sm">
                        <span className="w-28 shrink-0 text-ink">{dayName(r.date)}</span>
                        <span className="w-28 shrink-0 text-muted">{r.time_in && r.time_out ? `${r.time_in.slice(0, 5)} to ${r.time_out.slice(0, 5)}` : "Hours only"}</span>
                        <span className="w-14 shrink-0 font-semibold text-ink">{fmtHours(r.hours)}</span>
                        <span className="min-w-0 flex-1 text-right sm:text-left">
                          {/* Approved days are plain; only days that need attention say so. */}
                          {r.status === "pending" && <StatusText tone="neutral">Waiting</StatusText>}
                          {r.status === "rejected" && (
                            <span className="text-xs">
                              <StatusText tone="red">Rejected{r.review_reason ? `: ${r.review_reason}` : ""}</StatusText>{" "}
                              <Link href={`/student/reports?edit=${r.date}#log-day`} className="font-semibold text-action underline">
                                Fix
                              </Link>
                            </span>
                          )}
                          {r.status === "pending" && (
                            <Link href={`/student/reports?edit=${r.date}#log-day`} className="ml-3 text-xs font-semibold text-muted underline">
                              Edit
                            </Link>
                          )}
                          {r.attendance && r.attendance !== "present" && (
                            <span className="block text-xs text-warn">
                              Marked {r.attendance}
                              {r.attendance_note ? `: ${r.attendance_note}` : ""}
                            </span>
                          )}
                        </span>
                      </li>
                    ))}
                  </Sheet>
                </details>
              );
            })}
          </div>
        )}
      </PageSection>

      <PageSection id="journals" title="Your journals">
        {bundle.journals.length === 0 ? (
          <EmptyLine>{placed ? "No journals yet. Write this week's above." : "Your weekly journals will appear here once you are placed with a company."}</EmptyLine>
        ) : (
          <Sheet>
            {bundle.journals.map((j) => {
              const s = journalStatus(j);
              return (
                <li key={j.id} className="px-4 py-3">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="text-sm font-semibold text-ink">Week of {formatDate(j.week_date)}</p>
                    <span>
                      <StatusText tone={s.tone}>{s.label}</StatusText>
                      {s.fix && (
                        <Link href={`/student/reports?journal=${j.week_date}#journal`} className="ml-3 text-xs font-semibold text-action underline">
                          Fix
                        </Link>
                      )}
                    </span>
                  </div>
                  {s.note && <p className={`mt-1 text-sm ${s.fix ? "text-warn" : "text-ink"}`}>{s.fix ? s.note : `Adviser: ${s.note}`}</p>}
                  <JournalText text={j.content} />
                </li>
              );
            })}
          </Sheet>
        )}
      </PageSection>
    </>
  );
}
