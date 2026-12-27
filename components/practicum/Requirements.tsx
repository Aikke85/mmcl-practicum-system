import { Download, FileText } from "lucide-react";
import { Pill } from "@/components/ui/Pill";
import { Button, Empty, Input, SourceNote, Textarea } from "@/components/ui/Form";
import { KeepDraft } from "@/components/ui/KeepDraft";
import { PHASES, PHASE_LABEL } from "@/lib/constants";
import { formatDateTime } from "@/lib/flash";
import type { RequirementState } from "@/lib/practicum";
import type { Phase, Submission } from "@/lib/types";

/** "Not specified in the IRR" and similar placeholders say nothing to the reader, so they are left out. */
const known = (v: string | null | undefined): v is string => Boolean(v) && !/^not (specified|yet known)/i.test(v!.trim());

const TONE = { pending: "neutral", approved: "green", rejected: "red" } as const;
const LABEL = { pending: "Waiting for review", approved: "Approved", rejected: "Returned" } as const;

export function SubmissionStatus({ s }: { s: Submission | null }) {
  if (!s) return <Pill>Not submitted</Pill>;
  return <Pill tone={TONE[s.status]}>{LABEL[s.status]}</Pill>;
}

export function FileLink({ s }: { s: Submission }) {
  return (
    <a href={`/api/files/${s.id}`} target="_blank" className="inline-flex items-center gap-1 text-xs font-medium text-info hover:underline">
      <FileText size={12} /> {s.file_name ?? "document"} (v{s.version})
    </a>
  );
}

/**
 * Requirement checklist grouped by phase.
 * - uploadAction: student view, shows an upload form per requirement.
 * - reviewAction: coordinator view, shows approve / return forms for the latest submission.
 */
export function RequirementList({
  items,
  uploadAction,
  reviewAction,
  placementId,
  back,
  locks,
}: {
  items: RequirementState[];
  uploadAction?: (form: FormData) => Promise<void>;
  reviewAction?: (form: FormData) => Promise<void>;
  placementId?: string;
  back?: string;
  /** Locked phase -> the earlier phase that must be approved first (student view). */
  locks?: Map<Phase, Phase>;
}) {
  if (!items.length) return <Empty>No requirements are configured for this program yet.</Empty>;
  return (
    <div className="space-y-6">
      {PHASES.map((phase) => {
        const list = items.filter((r) => r.requirement.phase === phase);
        if (!list.length) return null;
        const blocking = locks?.get(phase);
        return (
          <section key={phase}>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">{PHASE_LABEL[phase]}</h3>
            <ul className="space-y-3">
              {list.map(({ requirement: r, latest, history }) => (
                <li key={r.id} id={`req-${r.id}`} className="scroll-mt-24 rounded-xl border border-border bg-white p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-ink">
                        {r.code && <span className="mr-1.5 text-muted">{r.code}</span>}
                        {r.title}
                      </p>
                      {r.description && <p className="mt-0.5 text-xs text-muted">{r.description}</p>}
                      {(known(r.responsible) || r.physical_original) && (
                        <p className="mt-0.5 text-[11px] text-muted">
                          {known(r.responsible) ? `Reviewed by: ${r.responsible}` : ""}
                          {known(r.responsible) && r.physical_original ? " · " : ""}
                          {r.physical_original ? "Keep the signed original; upload a scanned copy" : ""}
                        </p>
                      )}
                      {/* Students download the blank form themselves when the admin has attached one (A2). */}
                      {uploadAction && r.template_name && (
                        <a href={`/api/templates/${r.id}`} className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-info hover:underline">
                          <Download size={12} aria-hidden="true" /> Download blank form
                        </a>
                      )}
                      {/* Where a checklist item comes from is for the coordinator; students and advisers don't see research notes. */}
                      {/* Folded so the list reads as tasks, not research (owner decision 2026-11-16). */}
                      {reviewAction && (r.source || r.verification) && (
                        <details className="mt-1 text-[11px] text-muted-light">
                          <summary className="cursor-pointer select-none">Show source</summary>
                          <SourceNote source={r.source} verification={r.verification} />
                        </details>
                      )}
                    </div>
                    <SubmissionStatus s={latest} />
                  </div>

                  {latest?.file_path && (
                    <div className="mt-3 space-y-1 rounded-lg bg-surface px-3 py-2">
                      <FileLink s={latest} />
                      <p className="text-[11px] text-muted-light">Submitted {formatDateTime(latest.created_at)}</p>
                      {latest.note && <p className="text-xs text-muted">Note: {latest.note}</p>}
                      {latest.review_remarks && (
                        <p className={`text-xs ${latest.status === "rejected" ? "text-brand" : "text-success"}`}>Reviewer: {latest.review_remarks}</p>
                      )}
                      {history.length > 1 && (
                        <details className="text-[11px] text-muted">
                          <summary className="cursor-pointer">Earlier versions ({history.length - 1})</summary>
                          <ul className="mt-1 space-y-1">
                            {history.slice(1).map((h) => (
                              <li key={h.id}>
                                <FileLink s={h} /> · {LABEL[h.status]}
                                {h.review_remarks ? ` · ${h.review_remarks}` : ""}
                              </li>
                            ))}
                          </ul>
                        </details>
                      )}
                    </div>
                  )}

                  {uploadAction && latest?.status !== "approved" && blocking && (
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-surface px-3 py-2">
                      <p className="text-xs text-muted">Available after {PHASE_LABEL[blocking]} is complete</p>
                      <Button type="button" variant="secondary" disabled>
                        Upload
                      </Button>
                    </div>
                  )}

                  {uploadAction && latest?.status === "pending" && (
                    <p className="mt-3 rounded-lg bg-surface px-3 py-2 text-xs text-muted">Waiting for review. You can upload a new version if it is returned.</p>
                  )}

                  {uploadAction && (!latest || latest.status === "rejected") && !blocking && (
                    <form action={uploadAction} className="mt-3 grid gap-2 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
                      <input type="hidden" name="requirement_id" value={r.id} />
                      <Input aria-label="File to upload" type="file" name="file" required accept=".pdf,.jpg,.jpeg,.png,.doc,.docx" />
                      <Input aria-label="Note (optional)" name="note" placeholder="Note (optional)" maxLength={300} />
                      <Button pendingText="Uploading…">{latest ? "Resubmit" : "Upload"}</Button>
                    </form>
                  )}

                  {reviewAction && latest?.status === "pending" && (
                    <form action={reviewAction} className="mt-3 space-y-2">
                      <KeepDraft id={`review-${latest.id}`} />
                      <input type="hidden" name="submission_id" value={latest.id} />
                      <input type="hidden" name="placement_id" value={placementId} />
                      <input type="hidden" name="back" value={back} />
                      <Textarea aria-label="Remarks" name="remarks" rows={2} placeholder="Remarks (required when returning)" maxLength={1000} />
                      <div className="flex gap-2">
                        <Button name="decision" value="approved" variant="success">
                          Approve
                        </Button>
                        <Button name="decision" value="rejected" variant="danger">
                          Return
                        </Button>
                      </div>
                    </form>
                  )}
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
