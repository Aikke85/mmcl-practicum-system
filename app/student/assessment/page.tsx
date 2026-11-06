import { Card } from "@/components/ui/Card";
import { Bar } from "@/components/ui/Bar";
import { Button, Empty, Flash } from "@/components/ui/Form";
import { requireRole } from "@/lib/auth";
import { CLUSTER_LABEL } from "@/lib/constants";
import { formatDateTime, type PageProps } from "@/lib/flash";
import { getAssessmentForProgram, getLatestAssessment } from "@/lib/recommend";
import { getProgram } from "@/lib/db";
import { submitAssessment } from "@/app/student/actions";

export const dynamic = "force-dynamic";

const SCALE = ["No experience", "Basic", "Working", "Proficient", "Advanced"];

export default async function AssessmentPage(props: PageProps) {
  const searchParams = await props.searchParams;
  const me = await requireRole("student");
  const latest = await getLatestAssessment(me.student_id);
  const program = await getProgram(me.program_id);
  const assessment = program?.sba_eligible ? await getAssessmentForProgram(me.program_id) : null;
  const items = assessment?.items ?? [];
  const clusters = Array.from(new Set(items.map((i) => i.cluster)));
  const sources = assessment?.source ? [assessment.source] : [];

  return (
    <>
      <Flash searchParams={searchParams} />
      {latest.state === "tampered" && (
        <p className="rounded-lg border border-brand/20 bg-brand-soft px-4 py-2.5 text-sm text-brand">
          Your last result failed its integrity check and was not used. Please retake the assessment.
        </p>
      )}

      {latest.state === "ok" && (
        <Card title="Your latest skill profile">
          <p className="mb-4 text-xs text-muted-light">Taken {formatDateTime(latest.result.takenAt)} · Used for company recommendations</p>
          <div className="grid gap-4 sm:grid-cols-2">
            {Object.entries(latest.result.scores).map(([cluster, score]) => (
              <div key={cluster}>
                <div className="mb-1.5 flex justify-between text-xs">
                  <span className="font-medium text-ink">{CLUSTER_LABEL[cluster] ?? cluster}</span>
                  <span className="text-muted-light">{score.toFixed(2)} / 5</span>
                </div>
                <Bar value={(score / 5) * 100} />
              </div>
            ))}
          </div>
        </Card>
      )}

      <Card title={latest.state === "ok" ? "Retake the assessment" : "Skill assessment"}>
        <p className="mb-1 text-sm text-muted">Rate yourself honestly on each item. Your answers are encrypted and signed before they are stored.</p>
        {sources.length > 0 && <p className="mb-5 text-[11px] text-muted-light">Item source: {sources.join("; ")}</p>}
        {items.length === 0 ? (
          <Empty>Your program has no skill assessment yet. In the first phase it covers CCIS programs only.</Empty>
        ) : (
          <form action={submitAssessment} className="space-y-6">
            {clusters.map((cluster) => (
              <fieldset key={cluster}>
                <legend className="mb-2 text-sm font-semibold text-ink">{CLUSTER_LABEL[cluster] ?? cluster}</legend>
                <div className="space-y-3">
                  {items
                    .filter((i) => i.cluster === cluster)
                    .map((item) => (
                      <div key={item.id} className="rounded-lg border border-border p-3">
                        <p className="mb-2 text-sm text-ink">{item.prompt}</p>
                        <div className="flex flex-wrap gap-2">
                          {SCALE.map((label, idx) => (
                            <label key={label} className="flex cursor-pointer items-center gap-1.5 rounded-full border border-border px-3 py-1 text-xs has-[:checked]:border-brand has-[:checked]:bg-brand-soft has-[:checked]:text-brand">
                              <input
                                type="radio"
                                name={`item_${item.id}`}
                                value={idx + 1}
                                required
                                defaultChecked={latest.state === "ok" && latest.result.answers[item.id] === idx + 1}
                                className="accent-[#C8102E]"
                              />
                              {idx + 1} · {label}
                            </label>
                          ))}
                        </div>
                      </div>
                    ))}
                </div>
              </fieldset>
            ))}
            <Button>Submit assessment</Button>
          </form>
        )}
      </Card>
    </>
  );
}
