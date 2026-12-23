import { INTEGRITY_TEXT } from "@/lib/integrity-text";
import Link from "next/link";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/Form";
import { BUTTON, BUTTON_BASE } from "@/components/ui/button-styles";
import { markNotificationsRead } from "@/app/actions";
import { PHASES, PHASE_LABEL } from "@/lib/constants";
import { formatDate } from "@/lib/flash";
import { TIME_ZONE } from "@/lib/time";
import type { PlacementBundle, RequirementState, StepState } from "@/lib/practicum";
import type { Phase } from "@/lib/types";
import type { Update } from "@/lib/student-updates";

/*
 * Student dashboard pieces (design "A", chosen by aike 2026-11-16).
 * Used only by app/student/page.tsx: one navy block for "where you are and what to do",
 * then plain lists on white sheets instead of a stack of identical cards.
 */

export { nextAction, type NextAction } from "@/lib/next-action";
import type { NextAction } from "@/lib/next-action";

export function NowBlock({
  b,
  current,
  action,
  uploadsOpen,
}: {
  b: PlacementBundle;
  current: Phase | undefined;
  action: NextAction;
  uploadsOpen: boolean;
}) {
  const used = PHASES.filter((p) => b.steps.some((s) => s.phase === p));
  const required = b.placement.required_hours;
  const pct = required ? Math.min(100, Math.round((b.hours / required) * 100)) : null;
  return (
    <div className="grid overflow-hidden rounded-[8px] bg-navy text-white lg:grid-cols-[1.6fr_1fr]">
      <div className="p-6 sm:p-8">
        <p className="text-sm text-white/70">
          {/* Walkthrough (aike 2026-12-12): "9 of 24 steps done" over "7 remaining requirements" read as two numbers that don't add up. */}
          {current ? `Phase ${used.indexOf(current) + 1} of ${used.length}: ${PHASE_LABEL[current]}` : "Practicum"}
        </p>
        <h2 className="mt-2 text-2xl font-bold leading-tight sm:text-[32px]">{action.heading}</h2>
        <p className="mt-2 max-w-xl text-sm text-white/80">{action.why}</p>
        {b.placement.integrity_failed.includes("grade") && <p className="mt-3 text-sm text-white/80">Final grade: <strong className="text-white">{INTEGRITY_TEXT}</strong></p>}
        {b.placement.final_grade && <p className="mt-3 text-sm text-white/80">Final grade: <strong className="text-white">{b.placement.final_grade}</strong></p>}
        <div className="mt-5 flex flex-wrap gap-3">
          {/* One button (aike 2026-12-12): both went to the same page. */}
          <Link href={action.link?.href ?? "/student/requirements"} className={`${BUTTON_BASE} ${BUTTON.primary}`}>
            {action.link?.label ?? (uploadsOpen ? "Upload documents" : "See requirements")}
          </Link>
        </div>
      </div>

      <div className="bg-navy-deep p-6 sm:p-8">
        {b.company ? (
          <>
            <p className="text-[32px] font-bold leading-none">
              {b.hours % 1 ? b.hours.toFixed(1) : b.hours}
              <span className="text-lg font-semibold text-white/70">{required !== null ? ` / ${required} hours` : " hours"}</span>
            </p>
            <p className="mt-2 text-sm text-white/70">Approved by your company supervisor</p>
            <div className="mt-4 h-2 overflow-hidden rounded bg-white/15" role="img" aria-label={pct === null ? "Required hours not set" : `${pct} percent of required hours`}>
              <div className="h-full bg-white" style={{ width: `${pct ?? 0}%` }} />
            </div>
            <div className="mt-2 flex justify-between text-xs text-white/70">
              <span>{pct === null ? "Required hours not set yet" : `${pct}%`}</span>
              <span>{b.pendingHours > 0 ? `${b.pendingHours} h waiting for your supervisor's approval` : "No days waiting for approval"}</span>
            </div>
          </>
        ) : (
          <>
            <p className="text-lg font-bold">Not placed yet</p>
            <p className="mt-1 text-sm text-white/70">Your hours start counting once you are placed with a company.</p>
          </>
        )}
        <dl className="mt-6 space-y-2 border-t border-white/15 pt-4 text-sm">
          <Fact label="Company" value={b.company?.name} />
          <Fact label="Adviser" value={b.adviser?.full_name} />
          <Fact label="Supervisor" value={b.supervisor?.full_name} />
        </dl>
      </div>
    </div>
  );
}

function Fact({ label, value }: { label: string; value: string | null | undefined }) {
  return (
    <div className="flex gap-3">
      <dt className="w-24 shrink-0 text-white/60">{label}</dt>
      <dd className="min-w-0 font-medium">{value ?? <span className="text-white/60">Not assigned yet</span>}</dd>
    </div>
  );
}

/** Shown only when a document came back from the coordinator. */
export function ReturnedStrip({ items }: { items: RequirementState[] }) {
  if (!items.length) return null;
  return (
    <div className="space-y-2">
      {items.map((r) => (
        <div key={r.requirement.id} className="flex flex-wrap items-center justify-between gap-2 border-l-4 border-warn bg-white px-4 py-3 text-sm">
          <p className="min-w-0 text-ink">
            <strong>For revision: {r.requirement.title}.</strong> {r.latest?.review_remarks ?? "Check it with your coordinator."}
          </p>
          <Link href="/student/requirements" className="font-semibold text-action hover:underline">
            Re-upload
          </Link>
        </div>
      ))}
    </div>
  );
}

/** Document status (and the reviewer's remark) per checklist item id, from the latest submission. */
export type DocStatus = Map<string, { status: "pending" | "approved" | "rejected"; remarks: string | null }>;

/**
 * Where the student does a step themself; null when someone else completes it (an office, the Dean,
 * the coordinator, the adviser, the supervisor), so there is nothing for the student to press.
 */
function stepHref(s: StepState): string | null {
  if (s.requires_file || s.auto_key?.startsWith("requirement:") || s.auto_key?.startsWith("phase_requirements:")) return "/student/requirements";
  switch (s.auto_key) {
    case "hours_completed":
    case "weekly_reports":
      return "/student/reports";
    case "host_evaluated":
      return "/student/evaluation";
    case "endorsement_issued":
    case "acceptance_confirmed":
      return "/student/endorsements";
    default:
      return null;
  }
}

/** One short status per step (aike, 2026-11-16): text colour only, no pill. */
type Hours = { approved: number; required: number | null };

function StepStatus({ s, doc, locked, hours }: { s: StepState; doc: DocStatus; locked: boolean; hours?: Hours }) {
  // Waterfall (aike 2026-12-23): locked future phases show "Upcoming" to match the phase bar.
  if (locked) return <span className="text-muted">Upcoming</span>;
  const latest = doc.get(s.id)?.status;
  if (s.done) {
    return (
      <span className="font-semibold text-success" title={s.doneAt ? `Approved ${formatDate(s.doneAt)}` : undefined}>
        Completed
        {/* PRE-3: the coordinator may attach a scan of an outside-office clearance. */}
        {s.scan && (
          <>
            {" · "}
            <a href={`/api/files/${s.scan.id}`} target="_blank" rel="noreferrer" aria-label={`View scan: ${s.title}`} className="text-action hover:underline">
              View scan
            </a>
          </>
        )}
      </span>
    );
  }
  // Submission states apply only to document upload steps (aike 2026-12-23):
  // To submit, For review, For revision (remark under the title), Completed.
  if (s.requires_file) {
    if (latest === "rejected") return <Link href="/student/requirements" className="font-semibold text-warn hover:underline">For revision</Link>;
    if (latest === "pending") return <span className="text-muted">For review</span>;
    return (
      <Link href="/student/requirements" className="font-semibold text-action hover:underline">
        To submit
      </Link>
    );
  }
  // The hours step ticks itself; until then it shows progress, not "To submit" (aike, 2026-12-13).
  if (s.auto_key === "hours_completed" && hours && hours.required !== null) {
    const h = hours.approved % 1 ? hours.approved.toFixed(1) : hours.approved;
    return (
      <Link href="/student/reports" className="font-semibold text-action hover:underline">
        Ongoing, {h} of {hours.required} h
      </Link>
    );
  }
  // Non-upload student actions show "To complete"; office/staff-marked steps show "Pending" (aike, 2026-12-23).
  const href = stepHref(s);
  if (href) {
    return (
      <Link href={href} className="font-semibold text-action hover:underline">
        To complete
      </Link>
    );
  }
  return <span className="text-muted" title="Someone else completes this step">Pending</span>;
}

/**
 * "Your practicum": the phase line and the steps of the phase the student is in.
 * The phase follows the placement status (option 2, aike 2026-11-16); unfinished items
 * from earlier phases stay on top so nothing is lost.
 */
export function PracticumSteps({ steps, current, doc, showAll, locks, hours }: { steps: StepState[]; current: Phase | undefined; doc: DocStatus; showAll: boolean; locks: Map<Phase, Phase>; hours?: Hours }) {
  if (!steps.length) return <p className="text-sm text-muted">No checklist is set up for your program yet. Your coordinator will add it.</p>;
  const phases = PHASES.filter((p) => steps.some((s) => s.phase === p));
  const shown = showAll ? phases : phases.filter((p) => p === current).length ? [current!] : [phases[0]];
  const earlier = current ? PHASES.slice(0, PHASES.indexOf(current)) : [];
  const leftovers = showAll ? [] : steps.filter((s) => earlier.includes(s.phase) && !s.done);
  return (
    <>
      <ol className="mb-5 grid grid-cols-4 gap-1" aria-label="Practicum phases">
        {phases.map((p, i) => {
          const list = steps.filter((s) => s.phase === p);
          const done = list.filter((s) => s.done).length;
          const here = p === current;
          const notStarted = locks.has(p);
          const complete = !notStarted && done === list.length;
          return (
            <li key={p} className="relative pt-5 text-center">
              {/* the line between dots */}
              {i > 0 && <span className="absolute left-0 right-1/2 top-[7px] h-0.5 bg-border" aria-hidden="true" />}
              {i < phases.length - 1 && <span className="absolute left-1/2 right-0 top-[7px] h-0.5 bg-border" aria-hidden="true" />}
              <span
                className={`absolute left-1/2 top-0 h-4 w-4 -translate-x-1/2 rounded-full border-2 ${
                  here ? "border-navy bg-navy" : complete ? "border-navy bg-white" : "border-border bg-white"
                }`}
                aria-hidden="true"
              />
              <span className={`block text-xs sm:text-sm ${here ? "font-bold text-navy" : "text-muted"}`}>
                {PHASE_LABEL[p]}
                {here && <span className="sr-only"> (current phase)</span>}
              </span>
              <span className="block text-xs text-muted">
                {/* Waterfall (aike 2026-12-13): one word, "Upcoming", for every phase not open yet. */}
                {notStarted ? "Upcoming" : complete ? "Done" : here ? "Ongoing" : `${done} of ${list.length} done`}
              </span>
              {/* The current phase also shows how far along it is (aike, 2026-12-13). */}
              {here && !notStarted && !complete && <span className="block text-xs text-muted">{done} of {list.length} done</span>}
            </li>
          );
        })}
      </ol>

      {shown.map((p) => {
        const list = steps.filter((s) => s.phase === p);
        // Earlier-phase leftovers first, then this phase in the checklist's own order (aike, 2026-11-16):
        // done steps stay in place so the student sees progress going down the list.
        const ordered = [...(p === current ? leftovers : []), ...list];
        // The first unfinished step gets a light highlight so it is easy to spot.
        const firstOpen = p === current ? ordered.find((s) => !s.done)?.id : undefined;
        const prevPhase = phases[phases.indexOf(p) - 1] ?? locks.get(p);
        return (
          <div key={p} className="mb-4">
            {showAll && <h3 className="mb-2 text-sm font-semibold text-ink">{PHASE_LABEL[p]}</h3>}
            {locks.has(p) && prevPhase && <p className="mb-2 text-xs text-muted">Upcoming: opens when {PHASE_LABEL[prevPhase]} is done.</p>}
            <ul className="divide-y divide-border rounded-[8px] border border-border bg-white">
              {ordered.map((s) => (
                <li key={s.id} className={`flex items-start gap-3 px-4 py-3 ${s.id === firstOpen ? "bg-navy-soft" : ""}`} aria-current={s.id === firstOpen ? "step" : undefined}>
                  <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center" aria-hidden="true">
                    {s.done ? <Check size={16} className="text-success" /> : <span className="h-3 w-3 rounded-full border-2 border-muted-light" />}
                  </span>
                  <span className={`min-w-0 flex-1 text-sm ${s.done ? "text-muted" : "font-semibold text-ink"}`}>
                    {s.title}
                    {s.phase !== p && <span className="block text-xs font-normal text-muted">Still open from {PHASE_LABEL[s.phase]}</span>}
                    {!s.done && doc.get(s.id)?.status === "rejected" && (
                      <span className="mt-1 block text-xs font-normal text-ink">
                        Coordinator&apos;s remark: {doc.get(s.id)?.remarks ?? "Check it with your coordinator."}
                      </span>
                    )}
                  </span>
                  <span className="shrink-0 text-right text-xs">
                    <StepStatus s={s} doc={doc} locked={locks.has(s.phase)} hours={hours} />
                  </span>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
      <Link href={showAll ? "/student" : "/student?steps=all"} className="text-sm font-semibold text-action hover:underline">
        {showAll ? "Show only the current phase" : `Show all ${steps.length} steps`}
      </Link>
    </>
  );
}


function dayParts(iso: string) {
  const d = new Date(iso);
  const day = new Intl.DateTimeFormat("en-PH", { day: "numeric", timeZone: TIME_ZONE }).format(d);
  const month = new Intl.DateTimeFormat("en-PH", { month: "short", timeZone: TIME_ZONE }).format(d);
  return { day, month };
}

/** Every notice and announcement in one dated list (/student/updates, the bell's "See all updates"). */
export function SchoolUpdates({
  items,
  unread,
  back = "/student/updates",
  emptyText = "Nothing from your school yet. Announcements and updates on your documents will show here.",
}: {
  items: Update[];
  unread: number;
  back?: string;
  emptyText?: string;
}) {
  return (
    <>
      <div className="mb-3 flex items-center justify-between gap-2">
        <p className="text-sm text-muted">{unread ? `${unread} unread` : "All caught up"}</p>
        {unread > 0 && (
          <form action={markNotificationsRead}>
            <input type="hidden" name="back" value={back} />
            <Button variant="secondary" pendingText="Marking…" className="min-h-11 sm:!min-h-9 !px-3 !py-1 text-xs">
              Mark all read
            </Button>
          </form>
        )}
      </div>
      {items.length === 0 ? (
        <p className="rounded-[8px] border border-border bg-white px-4 py-6 text-sm text-muted">{emptyText}</p>
      ) : (
        <ul className="divide-y divide-border rounded-[8px] border border-border bg-white">
          {items.map((u) => {
            const { day, month } = dayParts(u.at);
            const title = u.link?.startsWith("/api/") ? (
              <a href={u.link} className="hover:underline">{u.title}</a>
            ) : u.link ? (
              <Link href={u.link} className="hover:underline">{u.title}</Link>
            ) : (
              u.title
            );
            return (
              <li key={u.id} className="flex gap-3 px-4 py-3">
                <div className="w-10 shrink-0 text-center leading-tight" aria-hidden="true">
                  <span className="block text-lg font-bold text-navy">{day}</span>
                  <span className="block text-[11px] text-muted">{month}</span>
                </div>
                <div className="min-w-0 flex-1">
                  <p className={`text-sm text-ink ${u.unread ? "font-semibold" : ""}`}>
                    {u.unread && <span className="mr-1.5 inline-block h-2 w-2 rounded-full bg-action align-middle" aria-hidden="true" />}
                    {u.unread && <span className="sr-only">Unread: </span>}
                    {title}
                  </p>
                  {u.body && <p className="mt-0.5 line-clamp-2 text-xs text-muted">{u.body}</p>}
                  {u.from && <p className="mt-0.5 text-[11px] text-muted">{u.from}</p>}
                  <span className="sr-only">{formatDate(u.at)}</span>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
