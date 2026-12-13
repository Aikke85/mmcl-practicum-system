import { Button, Textarea } from "@/components/ui/Form";
import { KeepDraft } from "@/components/ui/KeepDraft";
import { criterionSections } from "@/lib/company-ratings";
import type { Criterion, Evaluation } from "@/lib/types";

/**
 * 1-5 rating form used for the student's host evaluation and the supervisor's performance evaluation.
 * Criteria with a section heading are grouped under it; `sectionComments` gives each group its own
 * comment box (OVPAA-030K has one after each part); `allowNA` adds a "not applicable" choice.
 */
export function RatingForm({
  criteria,
  existing,
  action,
  hidden,
  submitLabel,
  confirm,
  allowNA,
  sectionComments,
  legend,
  id,
}: {
  criteria: Criterion[];
  existing: Evaluation | null;
  action: (form: FormData) => Promise<void>;
  hidden?: Record<string, string>;
  submitLabel: string;
  /** Asks before sending, for evaluations others act on (WCAG 3.3.4). */
  confirm?: string;
  allowNA?: boolean;
  sectionComments?: boolean;
  /** What the numbers mean, shown above the statements. */
  legend?: string;
  /** The form's id, for a count beside it (AnsweredCount). */
  id?: string;
}) {
  const groups = criterionSections(criteria);
  // The paper OVPAA-030K runs 5 to 1, then NA; the other forms keep 1 to 5.
  const choices: (number | "NA")[] = allowNA ? [5, 4, 3, 2, 1, "NA"] : [1, 2, 3, 4, 5];
  const isChecked = (id: string, n: number | "NA") => {
    if (!existing?.ratings || !(id in existing.ratings)) return false;
    return n === "NA" ? existing.ratings[id] === null : existing.ratings[id] === n;
  };
  const commentBox = (name: string, label: string, value: string) => (
    <Textarea aria-label={label} name={name} rows={3} placeholder={label} defaultValue={value} maxLength={4000} />
  );

  return (
    <form id={id} action={action} className="space-y-3">
      <KeepDraft id="rating" />
      {Object.entries(hidden ?? {}).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
      {legend && <p className="text-xs text-muted">{legend}</p>}
      {groups.map((g, i) => (
        <fieldset key={g.section ?? `group-${i}`} className="space-y-3">
          {g.section && <legend className="pt-2 text-sm font-semibold text-ink">{g.section}</legend>}
          {g.items.map((c) => (
            <div key={c.id} className="flex flex-col gap-2 rounded-lg border border-border p-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-ink">{c.label}</p>
              <div role="radiogroup" aria-label={c.label} className="flex shrink-0 gap-1.5">
                {choices.map((n) => (
                  <label
                    key={n}
                    className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-border text-sm has-[:checked]:border-action has-[:checked]:bg-action has-[:checked]:text-white has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-info has-[:focus-visible]:ring-offset-1"
                  >
                    <input type="radio" name={`c_${c.id}`} value={n} required defaultChecked={isChecked(c.id, n)} aria-label={n === "NA" ? "Not applicable" : `${n} of 5`} className="sr-only" />
                    {n}
                  </label>
                ))}
              </div>
            </div>
          ))}
          {sectionComments &&
            commentBox(`comments_${i}`, g.section ? `Additional comments on ${g.section.split(":")[0]} (strengths and areas to improve)` : "Comments", existing?.section_comments?.[g.section ?? "Comments"] ?? (i === 0 && !existing?.section_comments ? existing?.comments ?? "" : ""))}
        </fieldset>
      ))}
      {!sectionComments && commentBox("comments", "Comments", existing?.comments ?? "")}
      <Button confirm={confirm}>{submitLabel}</Button>
    </form>
  );
}
