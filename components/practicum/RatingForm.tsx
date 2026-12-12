import { Button, Textarea } from "@/components/ui/Form";
import { KeepDraft } from "@/components/ui/KeepDraft";
import type { Criterion, Evaluation } from "@/lib/types";

/** 1-5 rating form used for the student's host evaluation and the supervisor's performance evaluation. */
export function RatingForm({
  criteria,
  existing,
  action,
  hidden,
  submitLabel,
  confirm,
}: {
  criteria: Criterion[];
  existing: Evaluation | null;
  action: (form: FormData) => Promise<void>;
  hidden?: Record<string, string>;
  submitLabel: string;
  /** Asks before sending, for evaluations others act on (WCAG 3.3.4). */
  confirm?: string;
}) {
  return (
    <form action={action} className="space-y-3">
      <KeepDraft id="rating" />
      {Object.entries(hidden ?? {}).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
      {criteria.map((c) => (
        <div key={c.id} className="flex flex-col gap-2 rounded-lg border border-border p-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-ink">{c.label}</p>
          <div role="radiogroup" aria-label={c.label} className="flex gap-1.5">
            {[1, 2, 3, 4, 5].map((n) => (
              <label
                key={n}
                className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-border text-sm has-[:checked]:border-action has-[:checked]:bg-action has-[:checked]:text-white has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-info has-[:focus-visible]:ring-offset-1"
              >
                <input type="radio" name={`c_${c.id}`} value={n} required defaultChecked={existing?.ratings?.[c.id] === n} aria-label={`${n} of 5`} className="sr-only" />
                {n}
              </label>
            ))}
          </div>
        </div>
      ))}
      <Textarea aria-label="Comments" name="comments" rows={3} placeholder="Comments" defaultValue={existing?.comments ?? ""} maxLength={4000} />
      <Button confirm={confirm}>{submitLabel}</Button>
    </form>
  );
}
