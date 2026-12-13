import Link from "next/link";
import { Button, Flash } from "@/components/ui/Form";
import { EmptyLine, FormSheet, PageSection, Sheet, StatusText } from "@/components/practicum/StudentUi";
import { requireRole } from "@/lib/auth";
import { CLUSTER_LABEL, LEVELS, levelWord } from "@/lib/constants";
import { formatDate, type PageProps } from "@/lib/flash";
import { getAssessmentForProgram, getLatestAssessment, recommend } from "@/lib/recommend";
import { getProgram, listCompanies } from "@/lib/db";
import { submitAssessment } from "@/app/student/actions";

export const dynamic = "force-dynamic";

/** The level as a percentage of the scale: 1 (No experience) = 0%, 5 (Advanced) = 100%. */
function levelPercent(score: number) {
  return Math.round(((Math.min(5, Math.max(1, score)) - 1) / 4) * 100);
}

export default async function AssessmentPage(props: PageProps) {
  const searchParams = await props.searchParams;
  const me = await requireRole("student");
  const latest = await getLatestAssessment(me.student_id);
  const program = await getProgram(me.program_id);
  const assessment = program?.sba_eligible ? await getAssessmentForProgram(me.program_id) : null;
  const items = assessment?.items ?? [];
  const clusters = Array.from(new Set(items.map((i) => i.cluster)));
  const answers = latest.state === "ok" ? latest.result.answers : {};
  // Where the result goes (aike, 2026-12-13: "how come I don't see any companies recommended?"):
  // the three best matches, the same ranking as the Companies page.
  const topMatches = latest.state === "ok" ? recommend(latest.result.scores, await listCompanies()).filter((r) => r.match !== null).slice(0, 3) : [];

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
        <p className="border-l-4 border-warn bg-white px-4 py-3 text-sm text-ink">Your last result couldn&apos;t be read, so it isn&apos;t used. Please take the assessment again.</p>
      )}

      {latest.state === "ok" ? (
        <>
          {/* Side by side on a computer, stacked on a phone (aike, 2026-12-13: left-heavy). */}
          <div className="grid gap-6 lg:grid-cols-2">
            <PageSection id="levels" title="Your skill levels" help={`From your answers on ${formatDate(latest.result.takenAt)}. Companies are matched against these.`} className="flex flex-col">
              <Sheet className="flex-1">
                {Object.entries(latest.result.scores).map(([cluster, score]) => (
                  <li key={cluster} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-5 py-4">
                    <span className="text-base text-ink">{CLUSTER_LABEL[cluster] ?? cluster}</span>
                    {/* A number instead of a bar, so the student doesn't guess from its length (aike, 2026-12-13).
                        0% = No experience, 100% = Advanced, on the 1–5 scale. */}
                    <span className="text-base">
                      <span className="font-semibold text-navy">{levelWord(score).replace(/^b/, "B")}</span>
                      <span className="ml-2 font-bold text-ink">{levelPercent(score)}%</span>
                    </span>
                  </li>
                ))}
              </Sheet>
            </PageSection>
            <PageSection id="matches" title="Your top matches" help="Partner companies that fit these levels best. The company still decides whether to accept you." className="flex flex-col">
              {topMatches.length === 0 ? (
                <EmptyLine>No partner company has listed the skills it needs yet.</EmptyLine>
              ) : (
                <Sheet className="flex-1">
                  {topMatches.map(({ company, meetsAll }) => (
                    <li key={company.id} className="px-5 py-4">
                      <p className="text-base font-semibold text-ink">{company.name}</p>
                      <p className="mt-0.5 text-sm">
                        <StatusText tone={meetsAll ? "green" : "amber"}>{meetsAll ? "Good fit" : "Partial fit"}</StatusText>
                        {company.city && <span className="text-muted"> · {company.city}</span>}
                      </p>
                    </li>
                  ))}
                  <li className="px-5 py-4">
                    <Link href="/student/companies" className="text-sm font-semibold text-action hover:underline">
                      See every company and ask for a letter
                    </Link>
                  </li>
                </Sheet>
              )}
            </PageSection>
          </div>
          <details className="group">
            <summary className="inline-flex cursor-pointer list-none items-center rounded-lg border border-border bg-white px-4 py-2.5 text-sm font-semibold text-navy hover:border-navy">
              <span className="group-open:hidden">Retake assessment</span>
              <span className="hidden group-open:inline">Hide the questions</span>
            </summary>
            <p className="mb-3 mt-4 text-sm text-muted">Rate yourself honestly. Your last answers are filled in.</p>
            {form}
          </details>
        </>
      ) : (
        <PageSection id="assessment" title="Skill assessment" help="Rate yourself honestly. Your answers decide which companies are shown as a good fit.">
          {form}
        </PageSection>
      )}
    </>
  );
}
