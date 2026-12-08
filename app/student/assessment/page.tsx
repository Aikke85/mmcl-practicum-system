import { Button, Flash } from "@/components/ui/Form";
import { EmptyLine, FormSheet, PageSection, Sheet } from "@/components/practicum/StudentUi";
import { requireRole } from "@/lib/auth";
import { CLUSTER_LABEL, LEVELS, levelWord } from "@/lib/constants";
import { formatDate, type PageProps } from "@/lib/flash";
import { getAssessmentForProgram, getLatestAssessment } from "@/lib/recommend";
import { getProgram } from "@/lib/db";
import { submitAssessment } from "@/app/student/actions";

export const dynamic = "force-dynamic";

export default async function AssessmentPage(props: PageProps) {
  const searchParams = await props.searchParams;
  const me = await requireRole("student");
  const latest = await getLatestAssessment(me.student_id);
  const program = await getProgram(me.program_id);
  const assessment = program?.sba_eligible ? await getAssessmentForProgram(me.program_id) : null;
  const items = assessment?.items ?? [];
  const clusters = Array.from(new Set(items.map((i) => i.cluster)));
  const answers = latest.state === "ok" ? latest.result.answers : {};

  const form =
    items.length === 0 ? (
      <EmptyLine>Your program doesn&apos;t have a skill assessment yet.</EmptyLine>
    ) : (
      <FormSheet>
        {/* The scale, once, instead of under every question. */}
        <ol className="mb-5 flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted" aria-label="Rating scale">
          {LEVELS.map((l, i) => (
            <li key={l}>
              <strong className="text-ink">{i + 1}</strong> {l}
            </li>
          ))}
        </ol>
        <form action={submitAssessment} className="space-y-6">
          {clusters.map((cluster) => (
            <fieldset key={cluster}>
              <legend className="mb-1 text-sm font-bold text-ink">{CLUSTER_LABEL[cluster] ?? cluster}</legend>
              <div className="divide-y divide-border">
                {items
                  .filter((i) => i.cluster === cluster)
                  .map((item) => (
                    <div key={item.id} role="radiogroup" aria-label={item.prompt} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
                      <p className="text-sm text-ink">{item.prompt}</p>
                      <div className="flex shrink-0 gap-1.5">
                        {LEVELS.map((l, idx) => (
                          <label
                            key={l}
                            title={l}
                            className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-border text-sm has-[:checked]:border-navy has-[:checked]:bg-navy has-[:checked]:text-white has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-info"
                          >
                            <input type="radio" name={`item_${item.id}`} value={idx + 1} required defaultChecked={answers[item.id] === idx + 1} aria-label={`${idx + 1}, ${l}`} className="sr-only" />
                            {idx + 1}
                          </label>
                        ))}
                      </div>
                    </div>
                  ))}
              </div>
            </fieldset>
          ))}
          <Button>Save my answers</Button>
        </form>
      </FormSheet>
    );

  return (
    <>
      <Flash searchParams={searchParams} />
      {latest.state === "tampered" && (
        <p className="border-l-4 border-brand bg-white px-4 py-3 text-sm text-ink">Your last result couldn&apos;t be read, so it isn&apos;t used. Please take the assessment again.</p>
      )}

      {latest.state === "ok" ? (
        <>
          <PageSection id="levels" title="Your skill levels" help={`From your answers on ${formatDate(latest.result.takenAt)}. Companies are matched against these.`} className="max-w-3xl">
            <Sheet>
              {Object.entries(latest.result.scores).map(([cluster, score]) => (
                <li key={cluster} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 px-4 py-3 sm:grid-cols-[minmax(0,1fr)_7rem_8rem]">
                  <span className="text-sm text-ink">{CLUSTER_LABEL[cluster] ?? cluster}</span>
                  <span className="text-sm font-semibold text-navy">{levelWord(score).replace(/^b/, "B")}</span>
                  <span className="col-span-2 h-1.5 overflow-hidden rounded bg-track sm:col-span-1" aria-hidden="true">
                    <span className="block h-full bg-navy" style={{ width: `${(score / 5) * 100}%` }} />
                  </span>
                </li>
              ))}
            </Sheet>
          </PageSection>
          <details className="group max-w-3xl">
            <summary className="inline-flex cursor-pointer list-none items-center rounded-lg border border-border bg-white px-4 py-2.5 text-sm font-semibold text-navy hover:border-navy">
              <span className="group-open:hidden">Retake assessment</span>
              <span className="hidden group-open:inline">Hide the questions</span>
            </summary>
            <p className="mb-3 mt-4 text-sm text-muted">Rate yourself honestly. Your last answers are filled in.</p>
            {form}
          </details>
        </>
      ) : (
        <PageSection id="assessment" title="Skill assessment" help="Rate yourself honestly. Your answers decide which companies are shown as a good fit." className="max-w-3xl">
          {form}
        </PageSection>
      )}
    </>
  );
}
