import type { ReactNode } from "react";
import { ArrowRight } from "lucide-react";
import { formatDate } from "@/lib/flash";
import { hoursPercent, type PlacementBundle } from "@/lib/practicum";
import { STATUS_LABEL } from "@/lib/constants";

export type Todo = { label: string; href: string };

/**
 * The lead block of a staff page about one student (adviser, company supervisor, coordinator).
 * Same language as the student's Home (system review 2026-11-16): the person's name first, then
 * only what needs this user now, with links that jump to it. Hours and the people involved sit
 * on the right. Everything else on the page stays below as plain sections.
 */
export function StaffLead({ b, todos, calm, extra }: { b: PlacementBundle; todos: Todo[]; calm: string; extra?: ReactNode }) {
  const required = b.placement.required_hours;
  const pct = hoursPercent(b.hours, required);
  const fmt = (h: number) => (h % 1 ? h.toFixed(1) : String(h));
  return (
    <section aria-labelledby="lead-name" className="grid overflow-hidden rounded-[8px] bg-navy text-white lg:grid-cols-[1.6fr_1fr]">
      <div className="p-5 sm:p-7">
        <p className="text-sm text-white/70">
          {[b.program?.code, STATUS_LABEL[b.placement.status], b.student.student_no].filter(Boolean).join(" · ")}
        </p>
        <h2 id="lead-name" className="mt-1 text-2xl font-bold leading-tight sm:text-[28px]">
          {b.student.full_name}
        </h2>
        {todos.length > 0 ? (
          <>
            <p className="mt-5 text-xs font-semibold uppercase tracking-wide text-white/70">Needs you now</p>
            <ul className="mt-2 space-y-1.5">
              {todos.map((t) => (
                <li key={t.label}>
                  <a
                    href={t.href}
                    className="flex min-h-11 items-center justify-between gap-3 rounded-md bg-white/10 px-3 py-2 text-sm font-medium hover:bg-white/15 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
                  >
                    <span>{t.label}</span>
                    <ArrowRight size={16} aria-hidden="true" className="shrink-0" />
                  </a>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="mt-5 text-sm text-white/80">{calm}</p>
        )}
        {extra}
      </div>

      <div className="bg-navy-deep p-5 sm:p-7">
        {b.company ? (
          <>
            <p className="text-[28px] font-bold leading-none">
              {fmt(b.hours)}
              <span className="text-base font-semibold text-white/70">{required !== null ? ` / ${required} hours` : " hours"}</span>
            </p>
            <p className="mt-1.5 text-sm text-white/70">Approved by the company supervisor</p>
            <div className="mt-3 h-2 overflow-hidden rounded bg-white/15" role="img" aria-label={pct === null ? "Required hours not set" : `${pct} percent of required hours`}>
              <div className="h-full bg-white" style={{ width: `${pct ?? 0}%` }} />
            </div>
            <p className="mt-2 flex justify-between text-xs text-white/70">
              <span>{pct === null ? "Required hours not set" : `${pct}%`}</span>
              <span>{b.pendingHours > 0 ? `${fmt(b.pendingHours)} h waiting` : "Nothing waiting"}</span>
            </p>
          </>
        ) : (
          <>
            <p className="text-lg font-bold">Not placed yet</p>
            <p className="mt-1 text-sm text-white/70">No company yet, so no hours are logged.</p>
          </>
        )}
        <dl className="mt-5 space-y-1.5 border-t border-white/15 pt-4 text-sm">
          <Fact label="Company" value={b.company?.name} />
          <Fact label="Adviser" value={b.adviser?.full_name} />
          <Fact label="Supervisor" value={b.supervisor?.full_name} />
          <Fact
            label="Training"
            value={b.placement.start_date ? `${formatDate(b.placement.start_date)} to ${b.placement.end_date ? formatDate(b.placement.end_date) : "not set"}` : null}
          />
        </dl>
      </div>
    </section>
  );
}

function Fact({ label, value }: { label: string; value: string | null | undefined }) {
  return (
    <div className="grid grid-cols-[88px_1fr] gap-2">
      <dt className="text-white/60">{label}</dt>
      <dd className="min-w-0 break-words">{value || <span className="text-white/60">Not set</span>}</dd>
    </div>
  );
}

/** A plain section heading with an anchor id, for the sections under the lead block. */
export function Section({ id, title, help, action, children }: { id: string; title: string; help?: ReactNode; action?: ReactNode; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} className="scroll-mt-24">
      <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
        <div className="min-w-0">
          <h2 id={`${id}-h`} className="text-lg font-bold text-ink">
            {title}
          </h2>
          {help && <p className="mt-0.5 text-sm text-muted">{help}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}
