import { Check, Circle, Paperclip } from "lucide-react";
import { Bar } from "@/components/ui/Bar";
import { ConfirmSubmit } from "@/components/ui/ConfirmSubmit";
import { Empty } from "@/components/ui/Form";
import { Pill } from "@/components/ui/Pill";
import { OJT_TYPE_LABEL, PHASES, PHASE_LABEL, STATUS_LABEL, STATUS_TONE } from "@/lib/constants";
import { formatDate } from "@/lib/flash";
import { hoursPercent, type PlacementBundle, type StepState } from "@/lib/practicum";
import { isManualStep } from "@/lib/steps";
import type { PlacementStatus } from "@/lib/types";

export function StatusPill({ status }: { status: PlacementStatus }) {
  return <Pill tone={STATUS_TONE[status]}>{STATUS_LABEL[status]}</Pill>;
}

/** Progress toward required hours. Only approved days count; pending hours are shown separately. */
export function HoursProgress({ hours, required, pending }: { hours: number; required: number | null; pending?: number }) {
  const pct = hoursPercent(hours, required);
  return (
    <div>
      <div className="mb-1.5 flex justify-between text-xs">
        <span className="font-medium text-ink">
          {hours.toFixed(1)} {required ? `of ${required}` : ""} approved hours
        </span>
        <span className="text-muted-light">{pct === null ? "Required hours not set" : `${pct}%`}</span>
      </div>
      <Bar value={pct ?? 0} tone={pct !== null && pct >= 100 ? "green" : "blue"} />
      {pending !== undefined && pending > 0 && (
        <p className="mt-1 text-[11px] text-muted">{pending.toFixed(1)} more hours logged and waiting for the company supervisor</p>
      )}
    </div>
  );
}

type ScanActions = { attach: (form: FormData) => Promise<void>; remove: (form: FormData) => Promise<void> };

/**
 * Steps grouped by phase. When `toggleAction` is given (coordinator view),
 * manual steps get a checkbox form, and with `scanActions` a ticked one can take an optional scan (PRE-3). `progressive` (student dashboard) opens
 * only the current phase, the first one with unfinished steps.
 */
export function StepTracker({
  steps,
  toggleAction,
  scanActions,
  placementId,
  progressive = false,
}: {
  steps: StepState[];
  toggleAction?: (form: FormData) => Promise<void>;
  scanActions?: ScanActions;
  placementId?: string;
  progressive?: boolean;
}) {
  if (!steps.length) return <Empty>No workflow steps are configured for this program yet.</Empty>;
  const groups = PHASES.map((phase) => ({ phase, list: steps.filter((s) => s.phase === phase) })).filter((g) => g.list.length);

  if (progressive) {
    const current = groups.find((g) => g.list.some((s) => !s.done))?.phase;
    return (
      <div className="divide-y divide-border">
        {groups.map(({ phase, list }) => {
          const doneCount = list.filter((s) => s.done).length;
          const [label, tone] = phase === current ? ["In progress", "amber"] as const : doneCount === list.length ? ["Complete", "green"] as const : ["Upcoming", "neutral"] as const;
          return (
            <details key={phase} open={phase === current} className="group py-3 first:pt-0 last:pb-0">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-2">
                <span className="text-sm font-medium text-ink">
                  <span className="mr-2 inline-block text-action transition-transform group-open:rotate-90">›</span>
                  {PHASE_LABEL[phase]} <span className="font-normal text-muted-light">({doneCount}/{list.length})</span>
                </span>
                <Pill tone={tone}>{label}</Pill>
              </summary>
              <div className="mt-3 pl-5">
                <StepList list={list} />
              </div>
            </details>
          );
        })}
      </div>
    );
  }

  return (
    <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
      {groups.map(({ phase, list }) => {
        const doneCount = list.filter((s) => s.done).length;
        return (
          <div key={phase}>
            <p className="mb-2 text-xs font-semibold text-ink">
              {PHASE_LABEL[phase]} <span className="font-normal text-muted-light">({doneCount}/{list.length})</span>
            </p>
            <StepList list={list} toggleAction={toggleAction} scanActions={scanActions} placementId={placementId} />
          </div>
        );
      })}
    </div>
  );
}

function StepList({
  list,
  toggleAction,
  scanActions,
  placementId,
}: {
  list: StepState[];
  toggleAction?: (form: FormData) => Promise<void>;
  scanActions?: ScanActions;
  placementId?: string;
}) {
  return (
    <ol className="space-y-2">
      {list.map((s) => (
        <li key={s.id} className="flex items-start gap-2">
          {/* Only manual steps can be ticked: a document step is done when its upload is approved. */}
          {toggleAction && isManualStep(s) ? (
            <form action={toggleAction}>
              <input type="hidden" name="placement_id" value={placementId} />
              <input type="hidden" name="step_id" value={s.id} />
              <input type="hidden" name="done" value={s.manual ? "0" : "1"} />
              <ConfirmSubmit
                confirm={s.manual && s.scan ? `Mark "${s.title}" as not done? Its attached scan will be deleted.` : undefined}
                title={s.manual ? "Mark as not done" : "Mark as done"}
                aria-label={`${s.manual ? "Mark as not done" : "Mark as done"}: ${s.title}`}
                aria-pressed={s.done}
                className={`relative mt-0.5 flex h-4 w-4 after:absolute after:-inset-3 after:content-[''] items-center justify-center rounded border ${
                  s.done ? "border-success bg-success text-white" : "border-border bg-white"
                }`}
              >
                {s.done && <Check size={11} />}
              </ConfirmSubmit>
            </form>
          ) : s.done ? (
            <Check size={16} className="mt-0.5 shrink-0 text-success" />
          ) : (
            <Circle size={16} className="mt-0.5 shrink-0 text-muted-light" />
          )}
          <div className="min-w-0">
            <p className={`text-xs leading-snug ${s.done ? "text-ink" : "text-muted"}`}>{s.title}</p>
            <p className="text-[10px] text-muted-light">
              {s.responsible ? `${s.responsible}` : ""}
              {s.auto_key ? " · updates automatically" : ""}
            </p>
            {s.scan && (
              // A div, not a p: it holds a <form>, which a <p> may not contain.
              <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[11px]">
                <a href={`/api/files/${s.scan.id}`} target="_blank" rel="noreferrer" aria-label={`View scan: ${s.title}`} className="inline-flex min-h-6 items-center gap-1 font-semibold text-action hover:underline">
                  <Paperclip size={11} aria-hidden="true" />
                  View scan
                </a>
                {scanActions && placementId && (
                  <form action={scanActions.remove}>
                    <input type="hidden" name="placement_id" value={placementId} />
                    <input type="hidden" name="step_id" value={s.id} />
                    <ConfirmSubmit
                      confirm={`Remove the scan from "${s.title}"? The file will be deleted; the step stays ticked.`}
                      className="min-h-6 text-muted underline hover:text-action"
                      aria-label={`Remove scan: ${s.title}`}
                    >
                      Remove
                    </ConfirmSubmit>
                  </form>
                )}
              </div>
            )}
            {!s.scan && s.manual && scanActions && placementId && (
              <details className="mt-0.5 text-[11px]">
                <summary className="min-h-6 cursor-pointer text-muted hover:text-action">Attach scan (optional)</summary>
                <form action={scanActions.attach} className="mt-1 flex flex-col gap-1">
                  <input type="hidden" name="placement_id" value={placementId} />
                  <input type="hidden" name="step_id" value={s.id} />
                  <input type="file" name="file" accept=".pdf,.jpg,.jpeg,.png" required aria-label={`Scan for ${s.title}`} className="text-[11px]" />
                  <button className="self-start rounded border border-border bg-white px-2 py-1 font-semibold text-ink hover:border-action">Attach</button>
                </form>
              </details>
            )}
          </div>
        </li>
      ))}
    </ol>
  );
}

export function PlacementFacts({ b }: { b: PlacementBundle }) {
  const rows: [string, string][] = [
    ["Program", b.program ? `${b.program.code} · ${b.program.name}` : "Not set"],
    ["Term", b.term?.name ?? "—"],
    ["Company (HTE)", b.company?.name ?? "Not yet placed"],
    ["Position / OJT type", [b.placement.position, b.placement.ojt_type && OJT_TYPE_LABEL[b.placement.ojt_type]].filter(Boolean).join(" · ") || "—"],
    ["Practicum adviser", b.adviser?.full_name ?? "Not assigned"],
    ["Company supervisor", b.supervisor?.full_name ?? "Not assigned"],
    ["Training period", b.placement.start_date ? `${formatDate(b.placement.start_date)} to ${b.placement.end_date ? formatDate(b.placement.end_date) : "not set"}` : "—"],
  ];
  return (
    <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
      {rows.map(([k, v]) => (
        <div key={k}>
          <dt className="text-[11px] text-muted-light">{k}</dt>
          <dd className="text-ink">{v}</dd>
        </div>
      ))}
    </dl>
  );
}
