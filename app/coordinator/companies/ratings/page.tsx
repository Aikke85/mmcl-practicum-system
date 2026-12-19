import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { Pill } from "@/components/ui/Pill";
import { Button, Empty, Select } from "@/components/ui/Form";
import { PrintButton } from "@/components/practicum/PrintButton";
import { requireCompanyStaff } from "@/lib/auth";
import { listTerms } from "@/lib/practicum";
import { companyRatings } from "@/lib/reports";
import { ENDORSE_NEXT_BATCH, MOA_LABEL, MOA_TONE } from "@/lib/constants";
import { formatDate, type PageProps } from "@/lib/flash";
import type { CompanyRating } from "@/lib/company-ratings";

export const dynamic = "force-dynamic";

const score = (n: number | null) => (n === null ? "—" : `${n.toFixed(2)} / 5`);

function Quotes({ title, items, empty }: { title: string; items: string[]; empty: string }) {
  return (
    <div className="break-inside-avoid">
      <h4 className="text-xs font-bold text-ink">{title}</h4>
      {items.length ? (
        <ul className="mt-1 list-disc space-y-1 pl-4 text-xs text-muted print:text-ink">
          {items.map((c, i) => (
            <li key={i} className="whitespace-pre-wrap">
              {c}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-1 text-xs text-muted">{empty}</p>
      )}
    </div>
  );
}

function CompanyPage({ r, scope }: { r: CompanyRating; scope: string }) {
  const c = r.company;
  return (
    <section aria-label={c.name} className="rounded-xl border border-border bg-white p-4 sm:p-6 print:break-after-page print:last:break-after-auto print:rounded-none print:border-0 print:p-0">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="text-base font-bold text-ink">{c.name}</h3>
          <p className="text-xs text-muted">{[c.industry, c.city].filter(Boolean).join(" · ")}</p>
          <p className="mt-0.5 hidden text-xs text-muted print:block">{scope}</p>
        </div>
        <Pill tone={MOA_TONE[c.moa_status]}>{MOA_LABEL[c.moa_status]}</Pill>
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
        {[
          ["Trainees", String(r.trainees)],
          ["Student rating of the company", score(r.host.average)],
          ["Student evaluations", String(r.host.count)],
          ["Supervisor rating of trainees", score(r.performance.average)],
        ].map(([k, v]) => (
          <div key={k} className="rounded-lg bg-surface p-3 print:border print:border-border print:bg-white">
            <dt className="text-[11px] text-muted">{k}</dt>
            <dd className="mt-0.5 font-bold text-ink">{v}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-5 grid gap-5 lg:grid-cols-2 print:grid-cols-2">
        <div className="break-inside-avoid">
          <h4 className="text-xs font-bold text-ink">Student rating per item</h4>
          {r.host.criteria.length ? (
            <ul className="mt-1 text-xs">
              {r.host.criteria.map((x) => (
                <li key={x.label} className="flex justify-between gap-3 border-b border-border py-1">
                  <span className="text-muted print:text-ink">{x.label}</span>
                  <span className="shrink-0 font-semibold text-ink">{x.average.toFixed(2)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-1 text-xs text-muted">No student evaluations yet.</p>
          )}
        </div>

        <div className="break-inside-avoid">
          <h4 className="text-xs font-bold text-ink">Advisers: endorse for the next batch?</h4>
          <p className="mt-1 text-xs text-ink">
            Across {r.visits} visit{r.visits === 1 ? "" : "s"}: <strong>{r.recommend.yes}</strong> yes · <strong>{r.recommend.no}</strong> no ·{" "}
            <strong>{r.recommend.undecided}</strong> undecided
          </p>
          {r.recommend.latest.length ? (
            <ul className="mt-2 space-y-1 text-xs">
              {r.recommend.latest.map((a) => (
                <li key={a.adviser} className="flex flex-wrap items-center justify-between gap-2 border-b border-border py-1">
                  <span className="text-muted print:text-ink">
                    {a.adviser}
                    {a.date ? `, latest visit ${formatDate(a.date)}` : ""}
                  </span>
                  <Pill tone={ENDORSE_NEXT_BATCH[a.mark][1]}>{ENDORSE_NEXT_BATCH[a.mark][0]}</Pill>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-1 text-xs text-muted">No adviser visits logged yet.</p>
          )}
        </div>

        <Quotes title="Student comments" items={r.host.comments} empty="No comments from students." />
        <Quotes title="Adviser comments on the company" items={r.adviserComments} empty="No comments from advisers." />
        <Quotes title="Supervisor feedback recorded at visits" items={r.supervisorFeedback} empty="None recorded." />
      </div>
    </section>
  );
}

export default async function CompanyRatingsPage(props: PageProps) {
  const searchParams = await props.searchParams;
  await requireCompanyStaff();
  const terms = await listTerms();
  const all = searchParams?.term === "all";
  const term = all ? null : (terms.find((t) => t.id === searchParams?.term) ?? terms.find((t) => t.is_current) ?? terms[0] ?? null);
  const moa = searchParams?.moa === "with" || searchParams?.moa === "without" ? searchParams.moa : "";
  const ratings = (await companyRatings(term?.id ?? null)).filter((r) => {
    const active = r.company.moa_status === "active";
    return moa === "with" ? active : moa === "without" ? !active : true;
  });
  const scope = term ? `Term: ${term.name}` : "Every term";

  return (
    <>
      <Card
        title="Company ratings for the Memorandum of Agreement review"
        action={
          <div className="print:hidden">
            <PrintButton />
          </div>
        }
      >
        <p className="mb-1 hidden text-xs text-muted print:block">
          {scope}
          {moa === "with" ? " · with an active Memorandum of Agreement" : moa === "without" ? " · without an active Memorandum of Agreement" : ""}
        </p>
        <form method="get" action="/coordinator/companies/ratings" className="mb-3 flex flex-wrap items-end gap-2 print:hidden">
          <Select aria-label="Term" name="term" defaultValue={term?.id ?? "all"} className="max-w-xs">
            {terms.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
            <option value="all">Every term</option>
          </Select>
          <Select aria-label="Memorandum of Agreement filter" name="moa" defaultValue={moa} className="max-w-xs">
            <option value="">With or without an agreement</option>
            <option value="with">With an active agreement</option>
            <option value="without">Without an active agreement</option>
          </Select>
          <Button variant="secondary">Show</Button>
        </form>
        <p className="text-xs text-muted">
          One page per company with trainees in the chosen term: the students&apos; rating of the company, the supervisor&apos;s rating of the trainees, comments,
          and each adviser&apos;s latest &quot;endorse for the next batch&quot; mark from their visits. Ratings are out of 5. {ratings.length} compan
          {ratings.length === 1 ? "y" : "ies"}.
          <span className="print:hidden">
            {" "}
            Edit companies on the <Link href="/coordinator/companies" className="font-semibold text-action hover:underline">Companies</Link> page.
          </span>
        </p>
      </Card>
      {ratings.length === 0 ? (
        <Empty>No companies with trainees for this term and filter.</Empty>
      ) : (
        ratings.map((r) => <CompanyPage key={r.company.id} r={r} scope={scope} />)
      )}
    </>
  );
}
