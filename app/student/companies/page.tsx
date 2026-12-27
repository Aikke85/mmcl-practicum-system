import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { Button, Flash, Input, Select } from "@/components/ui/Form";
import { PracticumMap } from "@/components/practicum/PracticumMap";
import { Pagination } from "@/components/ui/Pagination";
import { EmptyLine, PageSection, Sheet, StatusText } from "@/components/practicum/StudentUi";
import { requireRole } from "@/lib/auth";
import { CLUSTER_LABEL, MOA_LABEL, OJT_TYPE_LABEL, levelWord } from "@/lib/constants";
import { alignment, compareFit, getLatestAssessment, recommend, topMatches, type Alignment } from "@/lib/recommend";
import { ensureCurrentPlacement } from "@/lib/practicum";
import { formatDate, type PageProps } from "@/lib/flash";
import { getCompany, listCompanies, listPostings } from "@/lib/db";
import { paginate } from "@/lib/paging";
import { plainPins } from "@/lib/map";
import { givesAllowance, postingMatches, searchCompanies } from "@/lib/company-search";
import { studentCompanyRatings } from "@/lib/reports";
import { STUDENT_RATING_MIN } from "@/lib/company-ratings";
import { BUTTON, BUTTON_BASE } from "@/components/ui/button-styles";
import { todayManila } from "@/lib/time";

export const dynamic = "force-dynamic";

/** A short page, so the list stays about as tall as the map beside it. */
const PAGE_SIZE = 10;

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
  const [companies, assessment, placement, ratings] = await Promise.all([
    listCompanies(),
    getLatestAssessment(me.student_id),
    ensureCurrentPlacement(me),
    studentCompanyRatings(),
  ]);
  const placedAt = placement?.company_id ? (await getCompany(placement.company_id))?.name ?? null : null;
  const scores = assessment.state === "ok" ? assessment.result.scores : {};
  const allRecs = recommend(scores, companies);
  // Ranked over every company, so a search doesn't change who is top 1 to 3.
  const rankOf = new Map(topMatches(allRecs).map((r, i) => [r.company.id, i + 1]));

  // One filter bar for the whole page (PRE-5; by city PRE-10; aike, walkthrough function 6): the search
  // (city, company or skill), the allowance and the setup narrow the company list, the postings and the map together.
  const q = (searchParams?.q ?? "").trim();
  const openId = searchParams?.open ?? "";
  const type = searchParams?.type ?? "";
  const allow = searchParams?.allow === "yes" || searchParams?.allow === "no" ? searchParams.allow : "";
  const companyById = new Map(companies.filter((c) => c.moa_status === "active").map((c) => [c.id, c]));
  const today = todayManila();
  const open = (await listPostings({ openOnly: true })).filter(
    (p) => companyById.has(p.company_id) && (p.program_id === null || p.program_id === me.program_id) && (!p.closes_on || p.closes_on >= today),
  );
  const postings = open
    .filter((p) => {
      const company = companyById.get(p.company_id)!;
      if (type && p.ojt_type !== type) return false;
      if (allow && givesAllowance(p.allowance) !== (allow === "yes")) return false;
      if (!postingMatches(p, company, q)) return false;
      return true;
    })
    .map((p) => {
      const company = companyById.get(p.company_id)!;
      const reqs = Object.keys(p.competency_requirements).length ? p.competency_requirements : company.competency_requirements;
      return { posting: p, company, reqs, fit: alignment(scores, reqs) };
    })
    .sort((a, b) => compareFit(a.fit, b.fit) || a.posting.title.localeCompare(b.posting.title));
  // Two modes in one box (aike, 2026-12-13): with no search or filter it lists every partner company;
  // once the student searches, filters or asks for "Companies with openings", it lists the matching
  // postings instead. A company that matches the search but has nothing posted follows them, with no
  // word about openings: an empty list only means nothing was posted in the system.
  const openings = searchParams?.openings === "1";
  const filtered = !!(q || type || allow || openings);
  const postingIds = new Set(postings.map((r) => r.company.id));
  const extras = q ? allRecs.filter((r) => !postingIds.has(r.company.id) && searchCompanies([r.company], open, q).length > 0) : [];
  const shown = new Set(filtered ? [...postingIds, ...extras.map((r) => r.company.id)] : allRecs.map((r) => r.company.id));
  // A pin's company name opens that company's row in the box, keeping the search.
  const baseFilters = { ...(q ? { q } : {}), ...(type ? { type } : {}), ...(allow ? { allow } : {}) };
  const keep = { ...baseFilters, ...(openings ? { openings: "1" } : {}) };
  const openingsToggleHref = openings
    ? Object.keys(baseFilters).length
      ? `/student/companies?${new URLSearchParams(baseFilters)}`
      : "/student/companies"
    : `/student/companies?${new URLSearchParams({ ...baseFilters, openings: "1" })}`;
  const pins = plainPins(companies.filter((c) => shown.has(c.id)), filtered ? postings.map((r) => r.posting) : open).map((pin) => ({
    ...pin,
    href: `/student/companies?${new URLSearchParams({ ...keep, open: pin.companyId })}#company-${pin.companyId}`,
  }));

  // One page of whatever the box lists; a map pin (?open=) goes to the page its company is on.
  const items = filtered ? [...postings.map((r) => ({ companyId: r.company.id, posting: r, rec: null })), ...extras.map((rec) => ({ companyId: rec.company.id, posting: null, rec }))] : allRecs.map((rec) => ({ companyId: rec.company.id, posting: null, rec }));
  const openAt = openId ? items.findIndex((x) => x.companyId === openId) : -1;
  const paged = paginate(items, searchParams?.page ?? (openAt >= 0 ? Math.floor(openAt / PAGE_SIZE) + 1 : 1), PAGE_SIZE);
  const pagePostings = paged.rows.flatMap((x) => (x.posting ? [x.posting] : []));
  const pageCompanies = paged.rows.flatMap((x) => (x.rec ? [x.rec] : []));
  const pager = <Pagination paged={paged} path="/student/companies" params={keep} label="Company pages" noun={filtered ? (paged.total === 1 ? "result" : "results") : paged.total === 1 ? "company" : "companies"} />;

  const requestLink = (companyId: string, fit: Alignment) => (
    <Link
      href={`/student/endorsements?company=${companyId}${fit.match !== null && assessment.state === "ok" ? "&source=sba_recommended" : ""}`}
      className="shrink-0 text-sm font-semibold text-action hover:underline"
    >
      Ask for a letter
    </Link>
  );

  const toggle = (
    <span className="mt-0.5 flex shrink-0 items-center gap-1 text-xs font-semibold text-action">
      <span className="group-open:hidden">Details</span>
      <span className="hidden group-open:inline">Hide</span>
      <ChevronDown size={14} aria-hidden className="transition-transform group-open:rotate-180" />
    </span>
  );
  const postingMeta = (p: (typeof open)[number]) =>
    [p.ojt_type ? OJT_TYPE_LABEL[p.ojt_type] : null, p.slots !== null ? `${p.slots} slots` : null, p.allowance ? `allowance: ${p.allowance}` : null, p.closes_on ? `closes ${formatDate(p.closes_on)}` : null];

  /** The company's details; its postings are listed only when it has some, never "none" (aike, 2026-12-13). */
  const companyDetails = (c: (typeof companies)[number], withPostings: boolean) => {
    const asks = Object.entries(c.competency_requirements ?? {});
    const rating = ratings.get(c.id);
    const itsPostings = withPostings ? open.filter((p) => p.company_id === c.id) : [];
    return (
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
        <dt className="text-xs font-semibold text-muted">Memorandum of Agreement</dt>
        <dd className="text-ink">
          {MOA_LABEL[c.moa_status]}
          {c.moa_expires_on ? `, until ${formatDate(c.moa_expires_on)}` : c.moa_status === "active" ? ", upon termination" : ""}
        </dd>
        {/* PRE-13 (aike, 2026-12-13): the average only, never comments; hidden below 3 ratings. */}
        <dt className="text-xs font-semibold text-muted">Past students&apos; rating</dt>
        <dd className="text-ink">
          {rating ? (
            <>
              <strong>{rating.average.toFixed(1)}</strong> of 5 <span className="text-muted">from {rating.count} students</span>
            </>
          ) : (
            <span className="text-muted">Not enough ratings yet (shown once {STUDENT_RATING_MIN} students have rated it)</span>
          )}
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
        {itsPostings.length > 0 && (
          <>
            <dt className="text-xs font-semibold text-muted">Internship postings</dt>
            <dd className="text-ink">
              <ul className="space-y-2">
                {itsPostings.map((p) => (
                  <li key={p.id}>
                    <span className="font-semibold">{p.title}</span>
                    <span className="block text-xs text-muted">{[p.ojt_type ? null : "Setup not given", ...postingMeta(p)].filter(Boolean).join(", ")}</span>
                    {p.description && <span className="mt-0.5 block whitespace-pre-wrap">{p.description}</span>}
                  </li>
                ))}
              </ul>
            </dd>
          </>
        )}
      </dl>
    );
  };

  const companyRow = ({ company: c, ...fit }: (typeof allRecs)[number]) => (
    <li key={c.id} className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2 px-4 py-4">
      {/* Expands in place for the details (aike, walkthrough function 6); a map pin's name opens it with ?open=. */}
      <details id={`company-${c.id}`} open={openId === c.id} className="group min-w-0 flex-1 scroll-mt-4">
        <summary className="flex cursor-pointer list-none items-start gap-2 [&::-webkit-details-marker]:hidden">
          <div className="min-w-0 flex-1">
            <span className="block text-sm font-semibold text-ink">{c.name}</span>
            <span className="block text-xs text-muted">
              {[c.industry, c.city].filter(Boolean).join(", ")}
              {c.slots !== null ? `. ${c.slots} slots.` : ""}
            </span>
            {assessment.state === "ok" && <FitLine fit={fit} requirements={c.competency_requirements ?? {}} rank={rankOf.get(c.id)} />}
          </div>
          {toggle}
        </summary>
        {companyDetails(c, true)}
      </details>
      {!placedAt && requestLink(c.id, fit)}
    </li>
  );

  const fitHelp = assessment.state === "ok" ? "Best match first, from your skill assessment; the top three are marked. The company still decides whether to accept you." : null;

  const companyList = filtered ? (
    <PageSection
      id="postings"
      title="Internship postings"
      help={
        <>
          {postings.length > 0 && `${postings.length} ${postings.length === 1 ? "posting" : "postings"}${openings ? "" : postings.length === 1 ? " matches" : " match"}. `}
          {fitHelp}
        </>
      }
    >
      {postings.length === 0 && extras.length === 0 ? (
        <EmptyLine>{openings && !q && !type && !allow ? "No internship postings in the system yet. You can still ask any partner company for a letter." : "Nothing matches your search or filters."}</EmptyLine>
      ) : (
        <div className="space-y-4">
          {pagePostings.length > 0 && (
            <Sheet className="lg:max-h-[640px] lg:overflow-y-auto">
              {pagePostings.map(({ posting: p, company: c, reqs, fit }) => {
                // The company's first posting carries its anchor, so a map pin opens it.
                const first = postings.find((r) => r.company.id === c.id)?.posting.id === p.id;
                return (
                  <li key={p.id} className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2 px-4 py-4">
                    <details id={first ? `company-${c.id}` : undefined} open={first && openId === c.id} className="group min-w-0 flex-1 scroll-mt-4">
                      <summary className="flex cursor-pointer list-none items-start gap-2 [&::-webkit-details-marker]:hidden">
                        <div className="min-w-0 flex-1">
                          <span className="block text-sm font-semibold text-ink">{p.title}</span>
                          <span className="block text-xs text-muted">{[c.name, c.city, ...postingMeta(p)].filter(Boolean).join(", ")}</span>
                          {assessment.state === "ok" && <FitLine fit={fit} requirements={reqs} rank={rankOf.get(c.id)} />}
                        </div>
                        {toggle}
                      </summary>
                      {p.description && <p className="mt-3 whitespace-pre-wrap border-t border-border pt-3 text-sm text-ink">{p.description}</p>}
                      {companyDetails(c, false)}
                    </details>
                    {!placedAt && requestLink(c.id, fit)}
                  </li>
                );
              })}
            </Sheet>
          )}
          {pageCompanies.length > 0 && (
            <div>
              <h3 className="mb-2 text-sm font-semibold text-ink">Partner companies matching &ldquo;{q}&rdquo;</h3>
              <Sheet>{pageCompanies.map(companyRow)}</Sheet>
            </div>
          )}
        </div>
      )}
      {pager}
    </PageSection>
  ) : (
    <PageSection id="companies" title="Partner companies" help={fitHelp ?? "Every partner company of the school."}>
      {allRecs.length === 0 ? <EmptyLine>No partner companies are listed yet.</EmptyLine> : <Sheet className="lg:max-h-[640px] lg:overflow-y-auto">{pageCompanies.map(companyRow)}</Sheet>}
      {pager}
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

      {/* One filter bar for the list, the postings and the map (aike, walkthrough function 6). */}
      <form
        method="get"
        action="/student/companies"
        role="search"
        className="grid gap-2 rounded-[8px] border border-border bg-white p-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_13rem_11rem_auto] lg:items-center"
      >
        {openings && <input type="hidden" name="openings" value="1" />}
        <Input aria-label="Search companies" name="q" defaultValue={q} placeholder="Search by city, company name or skill" className="min-w-0 sm:col-span-2 lg:col-span-1" />
        <Select aria-label="Allowance" name="allow" defaultValue={allow}>
          <option value="">All allowance options</option>
          <option value="yes">Gives an allowance</option>
          <option value="no">No allowance or not stated</option>
        </Select>
        <Select aria-label="Work setup" name="type" defaultValue={type}>
          <option value="">All work setups</option>
          {Object.entries(OJT_TYPE_LABEL).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </Select>
        <div className="flex flex-wrap items-center gap-2 sm:col-span-2 lg:col-span-1 lg:flex-nowrap">
          <Button>Filter</Button>
          {/* Clear all goes back to every partner company; "Companies with openings" lists every posting (aike, 2026-12-13). */}
          <Link href="/student/companies" className={`${BUTTON_BASE} ${BUTTON.secondary}`}>
            Clear all
          </Link>
          <Link
            href={openingsToggleHref}
            aria-current={openings ? "true" : undefined}
            className={`${BUTTON_BASE} ${openings ? BUTTON.primary : BUTTON.secondary}`}
          >
            Companies with openings
          </Link>
        </div>
      </form>

      {/* The list and the map side by side on a laptop; stacked on a phone. */}
      <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
        {companyList}
        <div className="lg:sticky lg:top-4">
          <PageSection
            id="map"
            title="Where they are"
            help={
              pins.length < shown.size
                ? filtered
                  ? "Pinned companies from your search; all matching companies are listed on the left."
                  : "Only partner companies with pinned map locations appear here; all partner companies are listed on the left."
                : filtered
                  ? "The companies in your list."
                  : undefined
            }
          >
            <div className="overflow-hidden rounded-[8px] border border-border bg-white p-3">
              <PracticumMap
                views={[{ key: "plain", label: "Map", pins: pins }]}
                height={460}
                emptyText={filtered ? "No company on the map matches your search or filters." : "No partner company has a location yet."}
              />
            </div>
          </PageSection>
        </div>
      </div>

    </>
  );
}
