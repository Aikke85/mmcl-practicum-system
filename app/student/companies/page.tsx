import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { Button, Flash, Input, Select } from "@/components/ui/Form";
import { PracticumMap } from "@/components/practicum/PracticumMap";
import { EmptyLine, PageSection, Sheet, StatusText } from "@/components/practicum/StudentUi";
import { requireRole } from "@/lib/auth";
import { CLUSTER_LABEL, MOA_LABEL, OJT_TYPE_LABEL, levelWord } from "@/lib/constants";
import { alignment, compareFit, getLatestAssessment, recommend, topMatches, type Alignment } from "@/lib/recommend";
import { ensureCurrentPlacement } from "@/lib/practicum";
import { formatDate, type PageProps } from "@/lib/flash";
import { getCompany, listCompanies, listPostings } from "@/lib/db";
import { plainPins } from "@/lib/map";
import { postingMatches, searchCompanies } from "@/lib/company-search";
import { todayManila } from "@/lib/time";

export const dynamic = "force-dynamic";

const label = (k: string) => CLUSTER_LABEL[k] ?? k;

/**
 * The skill match in plain words (UX pass 2026-11-16). Only the top three companies carry a label,
 * "Top match 1-3", the same as the Skill assessment page; every other one shows only the reason
 * (aike, 2026-12-13: a "Good fit" on almost every company told the student nothing).
 */
function FitLine({ fit, requirements, rank }: { fit: Alignment; requirements: Record<string, number>; rank?: number }) {
  // <div>, not <p>: the line also sits inside a <summary> (expandable company rows).
  if (fit.match === null) return <div className="mt-1 text-xs text-muted">This company hasn&apos;t listed the skills it needs.</div>;
  return (
    <div className="mt-1 text-xs">
      {rank && (
        <>
          <StatusText tone="green">Top match {rank}.</StatusText>{" "}
        </>
      )}
      {fit.meetsAll ? (
        <span className="text-muted">You meet what they ask in {Object.keys(requirements).map(label).join(", ")}.</span>
      ) : (
        <>
          <StatusText tone="amber">Below their level</StatusText>
          <span className="text-muted">
            {" "}
            in {fit.gaps.map((g) => `${label(g.cluster)} (you're ${levelWord(g.actual)}, they ask ${levelWord(g.required)})`).join("; ")}.
          </span>
        </>
      )}
    </div>
  );
}

export default async function CompaniesPage(props: PageProps) {
  const searchParams = await props.searchParams;
  const me = await requireRole("student");
  const [companies, assessment, placement] = await Promise.all([listCompanies(), getLatestAssessment(me.student_id), ensureCurrentPlacement(me)]);
  const placedAt = placement?.company_id ? (await getCompany(placement.company_id))?.name ?? null : null;
  const scores = assessment.state === "ok" ? assessment.result.scores : {};
  const allRecs = recommend(scores, companies);
  // Ranked over every company, so a search doesn't change who is top 1 to 3.
  const rankOf = new Map(topMatches(allRecs).map((r, i) => [r.company.id, i + 1]));

  // One search for the whole page (PRE-5; by city or address PRE-10): it narrows the company list,
  // the postings and the map together. Skill and work setup filter the postings only.
  const q = (searchParams?.q ?? "").trim();
  const openId = searchParams?.open ?? "";
  const tag = searchParams?.tag ?? "";
  const type = searchParams?.type ?? "";
  const companyById = new Map(companies.filter((c) => c.moa_status === "active").map((c) => [c.id, c]));
  const today = todayManila();
  const open = (await listPostings({ openOnly: true })).filter(
    (p) => companyById.has(p.company_id) && (p.program_id === null || p.program_id === me.program_id) && (!p.closes_on || p.closes_on >= today),
  );
  const allTags = Array.from(new Set(open.flatMap((p) => p.skill_tags))).sort((a, b) => a.localeCompare(b));
  const postings = open
    .filter((p) => {
      const company = companyById.get(p.company_id)!;
      if (tag && !p.skill_tags.some((t) => t.toLowerCase() === tag.toLowerCase())) return false;
      if (type && p.ojt_type !== type) return false;
      if (!postingMatches(p, company, q)) return false;
      return true;
    })
    .map((p) => {
      const company = companyById.get(p.company_id)!;
      const reqs = Object.keys(p.competency_requirements).length ? p.competency_requirements : company.competency_requirements;
      return { posting: p, company, reqs, fit: alignment(scores, reqs) };
    })
    .sort((a, b) => compareFit(a.fit, b.fit) || a.posting.title.localeCompare(b.posting.title));
  const shown = new Set(searchCompanies(companies, open, q).map((c) => c.id));
  const recs = allRecs.filter((r) => shown.has(r.company.id));
  // A pin's company name opens that company's row in the list, keeping the search.
  // With a skill or setup filter on, the map shows only companies with a matching posting, so it agrees
  // with the postings list (aike, walkthrough function 6: "no posting" with pins on the map confused).
  const filtering = !!(tag || type);
  const matchingIds = new Set(postings.map((r) => r.company.id));
  const mapCompanies = companies.filter((c) => shown.has(c.id) && (!filtering || matchingIds.has(c.id)));
  const pins = plainPins(mapCompanies, filtering ? postings.map((r) => r.posting) : open).map((pin) => ({
    ...pin,
    href: `/student/companies?${new URLSearchParams({ ...(q ? { q } : {}), open: pin.companyId })}#company-${pin.companyId}`,
  }));

  const requestLink = (companyId: string, fit: Alignment) => (
    <Link
      href={`/student/endorsements?company=${companyId}${fit.match !== null && assessment.state === "ok" ? "&source=sba_recommended" : ""}`}
      className="shrink-0 text-sm font-semibold text-action hover:underline"
    >
      Ask for a letter
    </Link>
  );

  const companyList = (
    <PageSection
      id="companies"
      title="Companies that fit your skills"
      help={assessment.state === "ok" ? "Best fit first, from your skill assessment. The company still decides whether to accept you." : "Partner companies of the school."}
    >
      {recs.length === 0 ? (
        <EmptyLine>{q && allRecs.length ? `No partner company matches "${q}".` : "No partner companies are listed yet."}</EmptyLine>
      ) : (
        <Sheet>
          {recs.map(({ company: c, ...fit }) => {
            const asks = Object.entries(c.competency_requirements ?? {});
            const itsPostings = open.filter((p) => p.company_id === c.id);
            return (
              <li key={c.id} className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2 px-4 py-4">
                {/* Expands in place for the details (aike, walkthrough function 6); a map pin's name opens it with ?open=. */}
                <details id={`company-${c.id}`} open={openId === c.id} className="group min-w-0 flex-1 scroll-mt-4">
                  <summary className="flex cursor-pointer list-none items-start gap-2 [&::-webkit-details-marker]:hidden">
                    <div className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold text-ink">{c.name}</span>
                      <span className="block text-xs text-muted">
                        {[c.industry, c.city].filter(Boolean).join(", ")}
                        {c.slots ? `. ${c.slots} slots.` : ""}
                      </span>
                      {assessment.state === "ok" && <FitLine fit={fit} requirements={c.competency_requirements ?? {}} rank={rankOf.get(c.id)} />}
                    </div>
                    <span className="mt-0.5 flex shrink-0 items-center gap-1 text-xs font-semibold text-action">
                      <span className="group-open:hidden">Details</span>
                      <span className="hidden group-open:inline">Hide</span>
                      <ChevronDown size={14} aria-hidden className="transition-transform group-open:rotate-180" />
                    </span>
                  </summary>
                  <dl className="mt-3 grid gap-x-4 gap-y-2 border-t border-border pt-3 text-sm sm:grid-cols-[10rem_1fr]">
                    {(c.address || c.city) && (
                      <>
                        <dt className="text-xs font-semibold text-muted">Address</dt>
                        <dd className="text-ink">{[c.address, c.city].filter(Boolean).join(", ")}</dd>
                      </>
                    )}
                    {c.description && (
                      <>
                        <dt className="text-xs font-semibold text-muted">About</dt>
                        <dd className="whitespace-pre-wrap text-ink">{c.description}</dd>
                      </>
                    )}
                    {(c.contact_person || c.contact_email || c.contact_number) && (
                      <>
                        <dt className="text-xs font-semibold text-muted">Contact</dt>
                        <dd className="text-ink">
                          {c.contact_person && (
                            <span className="block">
                              {c.contact_person}
                              {c.contact_position && <span className="text-muted">, {c.contact_position}</span>}
                            </span>
                          )}
                          {c.contact_email && (
                            <a href={`mailto:${c.contact_email}`} className="block text-action hover:underline">
                              {c.contact_email}
                            </a>
                          )}
                          {c.contact_number && <span className="block">{c.contact_number}</span>}
                        </dd>
                      </>
                    )}
                    <dt className="text-xs font-semibold text-muted">Agreement</dt>
                    <dd className="text-ink">
                      {MOA_LABEL[c.moa_status]}
                      {c.moa_expires_on ? `, until ${formatDate(c.moa_expires_on)}` : ""}
                    </dd>
                    {asks.length > 0 && (
                      <>
                        <dt className="text-xs font-semibold text-muted">Skills they ask</dt>
                        <dd className="text-ink">
                          <ul className="space-y-0.5">
                            {asks.map(([k, v]) => (
                              <li key={k}>
                                {label(k)}: {levelWord(v)}
                                {assessment.state === "ok" && <span className="text-muted"> (you: {levelWord(scores[k] ?? 0)})</span>}
                              </li>
                            ))}
                          </ul>
                        </dd>
                      </>
                    )}
                    {c.skill_tags.length > 0 && (
                      <>
                        <dt className="text-xs font-semibold text-muted">Skills used</dt>
                        <dd className="text-ink">{c.skill_tags.join(", ")}</dd>
                      </>
                    )}
                    <dt className="text-xs font-semibold text-muted">Open postings</dt>
                    <dd className="text-ink">
                      {itsPostings.length === 0 ? (
                        <span className="text-muted">None right now. You can still ask for a letter.</span>
                      ) : (
                        <ul className="space-y-2">
                          {itsPostings.map((p) => (
                            <li key={p.id}>
                              <span className="font-semibold">{p.title}</span>
                              <span className="block text-xs text-muted">
                                {[p.ojt_type ? OJT_TYPE_LABEL[p.ojt_type] : "Setup not given", p.slots ? `${p.slots} slots` : null, p.allowance ? `allowance: ${p.allowance}` : null, p.closes_on ? `closes ${formatDate(p.closes_on)}` : null]
                                  .filter(Boolean)
                                  .join(", ")}
                              </span>
                              {p.description && <span className="mt-0.5 block whitespace-pre-wrap">{p.description}</span>}
                            </li>
                          ))}
                        </ul>
                      )}
                    </dd>
                  </dl>
                </details>
                {!placedAt && requestLink(c.id, fit)}
              </li>
            );
          })}
        </Sheet>
      )}
    </PageSection>
  );

  return (
    <>
      <Flash searchParams={searchParams} />
      {placedAt && (
        <p className="border-l-4 border-success bg-white px-4 py-3 text-sm text-ink">
          You&apos;re placed at <strong>{placedAt}</strong>. This list is here if your placement changes.{" "}
          <Link href="/student/endorsements" className="font-semibold text-action hover:underline">
            Your endorsements
          </Link>
        </p>
      )}
      {assessment.state !== "ok" && !placedAt && (
        <p className="border-l-4 border-warn bg-white px-4 py-3 text-sm text-ink">
          {assessment.state === "tampered" ? "Your assessment couldn't be read, so your fit isn't shown. " : "Take the skill assessment to see which companies fit you best. "}
          <Link href="/student/assessment" className="font-semibold text-action hover:underline">
            Go to the assessment
          </Link>
        </p>
      )}

      <form method="get" action="/student/companies" role="search" className="flex flex-wrap items-center gap-2">
        {tag && <input type="hidden" name="tag" value={tag} />}
        {type && <input type="hidden" name="type" value={type} />}
        <Input aria-label="Search companies" name="q" defaultValue={q} placeholder="Search by city, area, company, title or skill" className="min-w-0 flex-1 sm:max-w-md" />
        <Button variant="secondary">Search</Button>
        {q && (
          <Link href="/student/companies" className="text-sm font-semibold text-action hover:underline">
            Clear search
          </Link>
        )}
      </form>

      {companyList}

      <PageSection id="postings" title="Internship postings">
        {open.length === 0 ? (
          <EmptyLine>No internship postings right now. You can still ask for a letter to any company above.</EmptyLine>
        ) : (
          <>
            {/* Filters only appear when there is something to filter. */}
            {/* "#postings" keeps the student at the postings after Filter, not back at the top (walkthrough function 6). */}
            <form method="get" action="/student/companies#postings" className="mb-3 grid gap-2 sm:grid-cols-3 sm:items-center">
              {q && <input type="hidden" name="q" value={q} />}
              <Select aria-label="Skill" name="tag" defaultValue={tag}>
                <option value="">Any skill</option>
                {allTags.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </Select>
              <Select aria-label="Work setup" name="type" defaultValue={type}>
                <option value="">Any setup</option>
                {Object.entries(OJT_TYPE_LABEL).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </Select>
              <div>
                <Button variant="secondary">Filter</Button>
              </div>
            </form>
            {postings.length === 0 ? (
              <EmptyLine>No postings match your filters.</EmptyLine>
            ) : (
              <Sheet>
                {postings.map(({ posting: p, company: c, reqs, fit }) => (
                  <li key={p.id} className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2 px-4 py-4">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-ink">{p.title}</p>
                      <p className="text-xs text-muted">
                        {[c.name, p.ojt_type ? OJT_TYPE_LABEL[p.ojt_type] : null, p.slots ? `${p.slots} slots` : null, p.allowance ? `allowance: ${p.allowance}` : null, p.closes_on ? `closes ${formatDate(p.closes_on)}` : null]
                          .filter(Boolean)
                          .join(", ")}
                      </p>
                      {p.description && <p className="mt-1 whitespace-pre-wrap text-sm text-ink">{p.description}</p>}
                      {assessment.state === "ok" && <FitLine fit={fit} requirements={reqs} />}
                    </div>
                    {!placedAt && requestLink(c.id, fit)}
                  </li>
                ))}
              </Sheet>
            )}
          </>
        )}
      </PageSection>

      <PageSection id="map" title="Where they are" help={filtering ? "Only companies with a posting that matches your filter." : undefined}>
        <div className="overflow-hidden rounded-[8px] border border-border bg-white p-3">
          <PracticumMap
            views={[{ key: "plain", label: "Map", pins: pins }]}
            emptyText={
              filtering
                ? "No company on the map has a posting that matches your filter."
                : q
                  ? `No partner company on the map matches "${q}".`
                  : "No partner company has a location yet."
            }
          />
        </div>
      </PageSection>
    </>
  );
}
