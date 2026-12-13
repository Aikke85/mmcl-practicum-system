import Link from "next/link";
import { Button, Flash, Input, Select } from "@/components/ui/Form";
import { PracticumMap } from "@/components/practicum/PracticumMap";
import { EmptyLine, PageSection, Sheet, StatusText } from "@/components/practicum/StudentUi";
import { requireRole } from "@/lib/auth";
import { CLUSTER_LABEL, OJT_TYPE_LABEL, levelWord } from "@/lib/constants";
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
  if (fit.match === null) return <p className="mt-1 text-xs text-muted">This company hasn&apos;t listed the skills it needs.</p>;
  return (
    <p className="mt-1 text-xs">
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
    </p>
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
          {recs.map(({ company: c, ...fit }) => (
            <li key={c.id} className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2 px-4 py-4">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-ink">{c.name}</p>
                <p className="text-xs text-muted">
                  {[c.industry, c.city].filter(Boolean).join(", ")}
                  {c.slots ? `. ${c.slots} slots.` : ""}
                </p>
                {c.description && <p className="mt-1 text-sm text-ink">{c.description}</p>}
                {assessment.state === "ok" && <FitLine fit={fit} requirements={c.competency_requirements ?? {}} rank={rankOf.get(c.id)} />}
                {assessment.state !== "ok" && Object.keys(c.competency_requirements ?? {}).length > 0 && (
                  <p className="mt-1 text-xs text-muted">
                    Looks for: {Object.entries(c.competency_requirements).map(([k, v]) => `${label(k)} (${levelWord(v)})`).join(", ")}
                  </p>
                )}
              </div>
              {!placedAt && requestLink(c.id, fit)}
            </li>
          ))}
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
            <form method="get" action="/student/companies" className="mb-3 grid gap-2 sm:grid-cols-3 sm:items-center">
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
                        {[c.name, p.ojt_type ? OJT_TYPE_LABEL[p.ojt_type] : null, p.slots ? `${p.slots} slots` : null, p.closes_on ? `closes ${formatDate(p.closes_on)}` : null]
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

      <PageSection id="map" title="Where they are">
        <div className="overflow-hidden rounded-[8px] border border-border bg-white p-3">
          <PracticumMap views={[{ key: "plain", label: "Map", pins: plainPins(companies.filter((c) => shown.has(c.id)), open) }]} emptyText={q ? `No partner company on the map matches "${q}".` : "No partner company has a location yet."} />
        </div>
      </PageSection>
    </>
  );
}
