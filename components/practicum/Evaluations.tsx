import { INTEGRITY_TEXT } from "@/lib/integrity-text";
import { Pill } from "@/components/ui/Pill";
import { Empty } from "@/components/ui/Form";
import { formatDate, formatDateTime } from "@/lib/flash";
import { ENDORSE_NEXT_BATCH, VISIT_MODE_LABEL } from "@/lib/constants";
import { criterionSections } from "@/lib/company-ratings";
import type { Criterion, Evaluation, Visit } from "@/lib/types";

export function EvaluationView({ evaluation, criteria, emptyText }: { evaluation: Evaluation | undefined; criteria: Criterion[]; emptyText: string }) {
  if (!evaluation) return <Empty>{emptyText}</Empty>;
  if (evaluation.integrity_failed) return <p className="text-sm font-semibold text-brand">{INTEGRITY_TEXT}</p>;
  // Rated statements in the settings order, under their section headings; removed ones last.
  const rated = criteria.filter((c) => c.id in evaluation.ratings);
  const known = new Set(rated.map((c) => c.id));
  const removed = Object.keys(evaluation.ratings).filter((id) => !known.has(id));
  const groups = [...criterionSections(rated), ...(removed.length ? [{ section: "Removed criteria", items: [] as Criterion[] }] : [])];
  const show = (v: number | null | undefined) => (v === null || v === undefined ? "NA" : v);
  return (
    <div>
      <p className="mb-2 text-sm text-ink">
        Average <strong>{Number(evaluation.average).toFixed(2)}</strong> / 5 · submitted {formatDateTime(evaluation.created_at)}
      </p>
      {groups.map((g) => (
        <div key={g.section ?? "all"}>
          {g.section && <p className="mt-3 text-xs font-semibold text-ink">{g.section}</p>}
          <ul className="space-y-1 text-xs">
            {(g.section === "Removed criteria" && !g.items.length ? removed.map((id) => ({ id, label: "Removed criterion" })) : g.items).map((c) => (
              <li key={c.id} className="flex justify-between gap-3 border-b border-border py-1">
                <span className="text-muted">{c.label}</span>
                <span className="font-semibold text-ink">{show(evaluation.ratings[c.id])}</span>
              </li>
            ))}
          </ul>
        </div>
      ))}
      {evaluation.comments && <p className="mt-2 whitespace-pre-wrap text-xs text-muted">“{evaluation.comments}”</p>}
    </div>
  );
}

const ENDORSE = ENDORSE_NEXT_BATCH;

export function VisitList({ visits }: { visits: Visit[] }) {
  if (!visits.length) return <Empty>No visits logged yet.</Empty>;
  return (
    <ul className="space-y-3">
      {visits.map((v) => (
        <li key={v.id} className="rounded-xl border border-border p-4 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-semibold text-ink">
              {formatDate(v.visit_date)} · {v.mode ? VISIT_MODE_LABEL[v.mode] : "Mode not recorded"}
            </p>
            <Pill tone={ENDORSE[v.endorse_next_batch][1]}>{ENDORSE[v.endorse_next_batch][0]}</Pill>
          </div>
          <p className="mt-2 whitespace-pre-wrap text-xs text-ink">{v.observations}</p>
          {v.supervisor_feedback && <p className="mt-1 text-xs text-muted">Supervisor feedback: {v.supervisor_feedback}</p>}
          {v.company_strengths && <p className="mt-1 text-xs text-muted">Company strengths: {v.company_strengths}</p>}
          {v.proof_path && v.proof_hmac && (
            <a href={`/api/files/${v.id}?kind=visit`} target="_blank" className="mt-1 inline-block text-xs font-medium text-info hover:underline">
              Proof of visit: {v.proof_name ?? "file"}
            </a>
          )}
        </li>
      ))}
    </ul>
  );
}
