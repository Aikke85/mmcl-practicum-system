import Link from "next/link";
import { Button, Flash } from "@/components/ui/Form";
import { EmptyLine, FormSheet, PageSection, Sheet, StatusText } from "@/components/practicum/StudentUi";
import { requireRole } from "@/lib/auth";
import { CLUSTER_LABEL, LEVELS, levelWord } from "@/lib/constants";
import { formatDate, type PageProps } from "@/lib/flash";
import { getAssessmentForProgram, getLatestAssessment, listRetakes, recommend } from "@/lib/recommend";
import { canTakeAssessment } from "@/lib/assessment-rules";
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
  const [latest, retakes] = await Promise.all([getLatestAssessment(me.student_id), listRetakes(me.student_id)]);
  // ASM-5 (aike, 2026-12-13): one take; another only when the coordinator reopens it for a problem.
  const openRetake = retakes.find((r) => !r.usedAt) ?? null;
  const canTake = canTakeAssessment({ latest: latest.state, openRetake: Boolean(openRetake) });
  const program = await getProgram(me.program_id);
  const assessment = program?.sba_eligible ? await getAssessmentForProgram(me.program_id) : null;
  const items = assessment?.items ?? [];
  const clusters = Array.from(new Set(items.map((i) => i.cluster)));
  const answers: Record<string, number> = {};
  // Where the result goes (aike, 2026-12-13: "how come I don't see any companies recommended?"):
  // the three best matches, the same ranking as the Companies page.
  const scores = latest.state === "ok" ? latest.result.scores : {};
  const topMatches = latest.state === "ok" ? recommend(scores, await listCompanies()).filter((r) => r.match !== null).slice(0, 3) : [];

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
                  {/* Ranked 1 to 3 with the reason (aike, 2026-12-13): what the company asks, next to the student's level. */}
                  {topMatches.map(({ company, meetsAll }, rank) => (
                    <li key={company.id} className="flex gap-4 px-5 py-4">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-navy text-sm font-bold text-white" aria-label={`Rank ${rank + 1}`}>
                        {rank + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="text-base font-semibold text-ink">{company.name}</p>
                        <p className="mt-0.5 text-sm">
                          <StatusText tone={meetsAll ? "green" : "amber"}>{meetsAll ? "Good fit" : "Partial fit"}</StatusText>
                          {company.city && <span className="text-muted"> · {company.city}</span>}
                        </p>
                        <p className="mt-1 text-sm text-muted">
                          {meetsAll ? "You meet what they ask: " : "They ask: "}
                          {Object.entries(company.competency_requirements)
                            .filter(([, need]) => Number(need) > 0)
                            .map(([cluster, need]) => {
                              const mine = scores[cluster] ?? 0;
                              return `${CLUSTER_LABEL[cluster] ?? cluster} at ${levelWord(Number(need))} (you're ${mine ? levelWord(mine) : "not rated"}${mine < Number(need) ? ", below" : ""})`;
                            })
                            .join("; ")}
                          .
                        </p>
                      </div>
                    </li>
                  ))}
                  <li className="px-5 py-4">
                    <Link href="/student/companies" className="text-sm font-semibold text-action hover:underline">
                      See all partner companies
                    </Link>
                  </li>
                </Sheet>
              )}
            </PageSection>
          </div>
          {canTake ? (
            <PageSection
              id="retake"
              title="Take the assessment again"
              help={`Your coordinator reopened it on ${formatDate(openRetake?.openedAt ?? "")}: ${openRetake?.reason ?? ""}. Rate yourself honestly. This take replaces your levels and matches; your earlier take is kept.`}
            >
              {form}
            </PageSection>
          ) : (
            // Greyed out after one take (ASM-5): a retake is only for a problem, never to raise a score.
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-[8px] border border-border bg-surface px-5 py-4">
              <span aria-disabled="true" className="inline-flex min-h-11 cursor-not-allowed items-center rounded-lg border border-border bg-white px-4 text-sm font-semibold text-muted-light">
                Retake assessment
              </span>
              <p className="text-sm text-muted">
                You took this on {formatDate(latest.result.takenAt)}. It is taken once. If something went wrong (the internet dropped, you misread the scale, the instructions were unclear), ask your
                coordinator to reopen it.
              </p>
            </div>
          )}
        </>
      ) : (
        <PageSection id="assessment" title="Skill assessment" help="Rate yourself honestly. Your answers decide which companies are shown as a good fit.">
          {form}
        </PageSection>
      )}
    </>
  );
}
