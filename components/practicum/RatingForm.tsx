import { Button, Textarea } from "@/components/ui/Form";
import type { Criterion, Evaluation } from "@/lib/types";

/** 1-5 rating form used for the student's host evaluation and the supervisor's performance evaluation. */
export function RatingForm({
  criteria,
  existing,
  action,
  hidden,
  submitLabel,
}: {
  criteria: Criterion[];
  existing: Evaluation | null;
  action: (form: FormData) => Promise<void>;
  hidden?: Record<string, string>;
  submitLabel: string;
}) {
  const sources = Array.from(new Set(criteria.map((c) => c.source).filter(Boolean)));
  return (
    <form action={action} className="space-y-3">
      {Object.entries(hidden ?? {}).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
      {sources.length > 0 && <p className="text-[11px] text-muted-light">Criteria source: {sources.join("; ")}</p>}
      {criteria.map((c) => (
        <div key={c.id} className="flex flex-col gap-2 rounded-lg border border-border p-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-ink">{c.label}</p>
          <div className="flex gap-1.5">
            {[1, 2, 3, 4, 5].map((n) => (
              <label
                key={n}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-border text-xs has-[:checked]:border-brand has-[:checked]:bg-brand has-[:checked]:text-white"
              >
                <input type="radio" name={`c_${c.id}`} value={n} required defaultChecked={existing?.ratings?.[c.id] === n} className="sr-only" />
                {n}
              </label>
            ))}
          </div>
        </div>
      ))}
      <Textarea name="comments" rows={3} placeholder="Comments" defaultValue={existing?.comments ?? ""} maxLength={4000} />
      <Button>{submitLabel}</Button>
    </form>
  );
}
