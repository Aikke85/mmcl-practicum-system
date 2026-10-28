import { Pill } from "@/components/ui/Pill";
import { Empty } from "@/components/ui/Form";
import { formatDate, formatDateTime } from "@/lib/flash";
import { ENDORSE_NEXT_BATCH, VISIT_MODE_LABEL } from "@/lib/constants";
import type { Criterion, Evaluation, Visit } from "@/lib/types";

export function EvaluationView({ evaluation, criteria, emptyText }: { evaluation: Evaluation | undefined; criteria: Criterion[]; emptyText: string }) {
  if (!evaluation) return <Empty>{emptyText}</Empty>;
  const label = new Map(criteria.map((c) => [c.id, c.label]));
  return (
    <div>
      <p className="mb-2 text-sm text-ink">
        Average <strong>{Number(evaluation.average).toFixed(2)}</strong> / 5 · submitted {formatDateTime(evaluation.created_at)}
      </p>
      <ul className="space-y-1 text-xs">
        {Object.entries(evaluation.ratings).map(([id, value]) => (
          <li key={id} className="flex justify-between gap-3 border-b border-border py-1">
            <span className="text-muted">{label.get(id) ?? "Removed criterion"}</span>
            <span className="font-semibold text-ink">{value}</span>
          </li>
        ))}
      </ul>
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
