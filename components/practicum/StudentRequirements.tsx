import { ChevronRight, Download, FileText } from "lucide-react";
import { UploadForm } from "@/components/practicum/UploadForm";
import { PHASES, PHASE_LABEL } from "@/lib/constants";
import { formatDate } from "@/lib/flash";
import type { FormState } from "@/lib/form-state";
import type { RequirementState } from "@/lib/practicum";
import type { Phase, Submission } from "@/lib/types";

/*
 * Student Requirements as a task list (GOV.UK task list component, 2023:
 * https://design-system.service.gov.uk/components/task-list/). Findings it is built on:
 * - The whole row opens the task, because people tried to click the status instead of the name.
 * - Statuses are sentence case and plain; "Completed" is plain text so the eye goes to what's left.
 * - A task that can't be done yet says "Cannot start yet" and is not a link.
 * Each row is a native <details>, so it works with a keyboard and without JavaScript.
 */

type Status = { label: string; className: string };

function status(latest: Submission | null, lockedBy: Phase | undefined): Status {
  if (latest?.status === "approved") return { label: "Completed", className: "text-ink" };
  if (latest?.status === "pending") return { label: "For review", className: "text-muted" };
  if (latest?.status === "rejected") return { label: "For revision", className: "font-semibold text-warn" };
  if (lockedBy) return { label: "Cannot start yet", className: "text-muted" };
  return { label: "To submit", className: "font-semibold text-navy" };
}

function FileLink({ s, label }: { s: Submission; label?: string }) {
  return (
    <a href={`/api/files/${s.id}`} target="_blank" className="inline-flex min-h-6 items-center gap-1 text-sm font-semibold text-action hover:underline">
      <FileText size={14} aria-hidden="true" /> {label ?? "View file"}
    </a>
  );
}

type Upload = (state: FormState, form: FormData) => Promise<FormState>;

function Task({ item, lockedBy, upload }: { item: RequirementState; lockedBy: Phase | undefined; upload: Upload }) {
  const { requirement: r, latest, history } = item;
  const s = status(latest, lockedBy);
  const canUpload = (!latest || latest.status === "rejected") && !lockedBy;
  const title = (
    <span className="min-w-0">
      <span className="block text-sm font-semibold text-ink">{r.title}</span>
      {r.code && <span className="block text-xs text-muted">{r.code}</span>}
    </span>
  );

  // Cannot start yet: shown, but not a link (GOV.UK).
  if (lockedBy && !latest) {
    const prevPhase = PHASES[PHASES.indexOf(r.phase) - 1] ?? lockedBy;
    return (
      <li className="flex items-start justify-between gap-4 px-4 py-3.5">
        <span className="min-w-0">
          {title}
          <span className="mt-0.5 block text-xs text-muted">Opens after you finish {PHASE_LABEL[prevPhase]}.</span>
        </span>
        <span className={`shrink-0 text-sm ${s.className}`}>{s.label}</span>
      </li>
    );
  }

  return (
    <li id={`doc-${r.id}`} className="scroll-mt-24">
      <details className="group" open={latest?.status === "rejected"}>
        <summary className="flex min-h-14 cursor-pointer list-none items-start justify-between gap-4 px-4 py-3.5 hover:bg-surface focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-navy">
          <span className="flex min-w-0 items-start gap-2">
            <ChevronRight size={16} aria-hidden="true" className="mt-0.5 shrink-0 text-muted transition-transform group-open:rotate-90" />
            {title}
          </span>
          <span className={`shrink-0 text-sm ${s.className}`}>{s.label}</span>
        </summary>
        <div className="space-y-2 px-4 pb-4 pl-10">
          {r.description && <p className="text-sm text-muted">{r.description}</p>}
          {r.physical_original && <p className="text-sm text-muted">Keep the signed original and upload a scanned copy.</p>}
          {latest?.status === "rejected" && latest.review_remarks && <p className="text-sm font-semibold text-warn">Coordinator: {latest.review_remarks}</p>}
          {latest?.status === "pending" && <p className="text-sm text-muted">Your coordinator will review it. You can upload a new version if it is returned.</p>}
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            {latest?.file_path && <FileLink s={latest} label={`View ${latest.status === "rejected" ? "returned " : ""}file`} />}
            {r.template_name && (
              <a href={`/api/templates/${r.id}`} className="inline-flex min-h-6 items-center gap-1 text-sm font-semibold text-action hover:underline">
                <Download size={14} aria-hidden="true" /> Download blank form
              </a>
            )}
            {latest && <span className="text-xs text-muted">Sent {formatDate(latest.created_at)}</span>}
          </div>
          {history.length > 1 && (
            <details className="text-xs text-muted">
              <summary className="inline-flex min-h-6 cursor-pointer items-center">Earlier versions ({history.length - 1})</summary>
              <ul className="mt-1 space-y-1">
                {history.slice(1).map((h) => (
                  <li key={h.id}>
                    <FileLink s={h} label={`Version ${h.version}`} /> {h.review_remarks ? `: ${h.review_remarks}` : ""}
                  </li>
                ))}
              </ul>
            </details>
          )}
          {canUpload && <UploadForm action={upload} requirementId={r.id} again={Boolean(latest)} />}
        </div>
      </details>
    </li>
  );
}

export function StudentRequirements({ items, locks, upload }: { items: RequirementState[]; locks: Map<Phase, Phase>; upload: Upload }) {
  if (!items.length) return <p className="text-sm text-muted">No documents are set up for your program yet.</p>;
  const returned = items.filter((i) => i.latest?.status === "rejected");
  const rest = items.filter((i) => i.latest?.status !== "rejected");
  const completed = items.filter((i) => i.latest?.status === "approved").length;
  return (
    <div className="space-y-6">
      <p className="text-sm text-ink">
        You have completed <strong>{completed}</strong> of <strong>{items.length}</strong> documents.
      </p>
      {returned.length > 0 && (
        <section aria-labelledby="req-returned">
          <h3 id="req-returned" className="mb-2 text-sm font-bold text-warn">
            For revision ({returned.length})
          </h3>
          <ul className="divide-y divide-border rounded-[8px] border border-warn/40 bg-white">
            {returned.map((i) => (
              <Task key={i.requirement.id} item={i} lockedBy={locks.get(i.requirement.phase)} upload={upload} />
            ))}
          </ul>
        </section>
      )}
      {PHASES.map((phase) => {
        const list = rest.filter((i) => i.requirement.phase === phase);
        if (!list.length) return null;
        const approved = items.filter((i) => i.requirement.phase === phase && i.latest?.status === "approved").length;
        const total = items.filter((i) => i.requirement.phase === phase).length;
        return (
          <section key={phase} aria-labelledby={`req-${phase}`}>
            <h3 id={`req-${phase}`} className="mb-2 flex items-baseline justify-between text-sm font-bold text-ink">
              {PHASE_LABEL[phase]}
              <span className="text-xs font-normal text-muted">
                {approved} of {total} completed
              </span>
            </h3>
            <ul className="divide-y divide-border rounded-[8px] border border-border bg-white">
              {list.map((i) => (
                <Task key={i.requirement.id} item={i} lockedBy={locks.get(phase)} upload={upload} />
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
