import Link from "next/link";
import { Building2, MapPin } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Pill } from "@/components/ui/Pill";
import { BUTTON, BUTTON_BASE } from "@/components/ui/button-styles";
import { Button, Empty, Flash, Input, Select } from "@/components/ui/Form";
import { CompanyMap } from "@/components/practicum/CompanyMap";
import { SkillTags } from "@/components/practicum/CompanyTable";
import { requireRole } from "@/lib/auth";
import { CLUSTER_LABEL, OJT_TYPE_LABEL } from "@/lib/constants";
import { alignment, compareFit, getLatestAssessment, recommend } from "@/lib/recommend";
import { formatDate, type PageProps } from "@/lib/flash";
import { listCompanies, listPostings } from "@/lib/db";
import { todayManila } from "@/lib/time";

export const dynamic = "force-dynamic";

export default async function CompaniesPage(props: PageProps) {
  const searchParams = await props.searchParams;
  const me = await requireRole("student");
  const companies = await listCompanies();
  const assessment = await getLatestAssessment(me.student_id);
  const scores = assessment.state === "ok" ? assessment.result.scores : {};
  const recs = recommend(scores, companies);

  // Open postings for the student's program at companies with an active MOA, filtered by the query string.
  const q = (searchParams?.q ?? "").trim().toLowerCase();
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
      if (q && ![p.title, p.description ?? "", company.name, company.industry ?? "", ...p.skill_tags].some((v) => v.toLowerCase().includes(q))) return false;
      return true;
    })
    .map((p) => {
      const company = companyById.get(p.company_id)!;
      const reqs = Object.keys(p.competency_requirements).length ? p.competency_requirements : company.competency_requirements;
      return { posting: p, company, ...alignment(scores, reqs) };
    })
    .sort((a, b) => compareFit(a, b) || a.posting.title.localeCompare(b.posting.title));

  return (
    <>
      <Flash searchParams={searchParams} />
      {assessment.state !== "ok" && (
        <p className="rounded-lg border border-warn/20 bg-warn-soft px-4 py-2.5 text-sm text-warn">
          {assessment.state === "tampered" ? "Your assessment failed its integrity check, so matches are not shown. " : "Take the skill assessment to see how well you match each company. "}
          <Link href="/student/assessment" className="font-semibold underline">
            Go to the assessment
          </Link>
        </p>
      )}

      <Card title="Company discovery and alignment">
        <p className="mb-4 text-xs text-muted-light">
          Companies with an active MOA, ranked by how your skill profile meets each company&apos;s documented requirements. This is decision support only: the
          company makes the acceptance decision.
        </p>
        {recs.length === 0 ? (
          <Empty>No partner companies with an active MOA are listed yet.</Empty>
        ) : (
          <ul className="space-y-3">
            {recs.map(({ company: c, match, meetsAll, gaps, strength }) => (
              <li key={c.id} className="rounded-xl border border-border p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-info-soft">
                      <Building2 size={17} className="text-info" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-ink">{c.name}</p>
                      <p className="text-xs text-muted">{c.industry}</p>
                      <p className="mt-1 flex items-center gap-1 text-[11px] text-muted-light">
                        <MapPin size={11} /> {[c.address, c.city].filter(Boolean).join(", ")}
                        {c.slots ? ` · ${c.slots} slots` : ""}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {assessment.state === "ok" && match !== null && <MatchPill match={match} meetsAll={meetsAll} strength={strength} />}
                    {match === null && <Pill>No documented requirements</Pill>}
                    <Link href={`/student/endorsements?company=${c.id}${match !== null && assessment.state === "ok" ? "&source=sba_recommended" : ""}`} className={`${BUTTON_BASE} ${BUTTON.primary}`}>
                      Request endorsement
                    </Link>
                  </div>
                </div>
                {c.description && <p className="mt-2 text-xs text-muted">{c.description}</p>}
                <SkillTags tags={c.skill_tags} />
                {c.moa_expires_on && <p className="mt-1 text-[11px] text-muted-light">MOA valid until {formatDate(c.moa_expires_on)}</p>}
                {Object.keys(c.competency_requirements ?? {}).length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {Object.entries(c.competency_requirements).map(([k, v]) => (
                      <span key={k} className="rounded-full bg-surface px-2 py-0.5 text-[11px] text-muted">
                        {CLUSTER_LABEL[k] ?? k} ≥ {v}
                      </span>
                    ))}
                  </div>
                )}
                {assessment.state === "ok" && gaps.length > 0 && (
                  <p className="mt-2 text-[11px] text-warn">
                    To improve: {gaps.map((g) => `${CLUSTER_LABEL[g.cluster] ?? g.cluster} (${g.actual.toFixed(1)} of ${g.required})`).join(", ")}
                  </p>
                )}
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card title="Internship postings">
        <form method="get" action="/student/companies" className="mb-4 grid gap-2 sm:grid-cols-4 sm:items-center">
          <Input aria-label="Search postings" name="q" defaultValue={searchParams?.q ?? ""} placeholder="Search title, company or skill" />
          <Select aria-label="Skill" name="tag" defaultValue={tag}>
            <option value="">Any skill</option>
            {allTags.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </Select>
          <Select aria-label="OJT type" name="type" defaultValue={type}>
            <option value="">Any OJT type</option>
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
          <Empty>{open.length ? "No postings match your filters." : "No open internship postings yet."}</Empty>
        ) : (
          <ul className="space-y-3">
            {postings.map(({ posting: p, company: c, match, meetsAll, strength }) => (
              <li key={p.id} className="rounded-xl border border-border p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-ink">{p.title}</p>
                    <p className="text-xs text-muted">
                      {c.name}
                      {p.ojt_type ? ` · ${OJT_TYPE_LABEL[p.ojt_type]}` : ""}
                      {p.slots ? ` · ${p.slots} slots` : ""}
                      {p.closes_on ? ` · closes ${formatDate(p.closes_on)}` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {assessment.state === "ok" && match !== null && <MatchPill match={match} meetsAll={meetsAll} strength={strength} />}
                    <Link
                      href={`/student/endorsements?company=${c.id}${match !== null && assessment.state === "ok" ? "&source=sba_recommended" : ""}`}
                      className={`${BUTTON_BASE} ${BUTTON.primary}`}
                    >
                      Request endorsement
                    </Link>
                  </div>
                </div>
                {p.description && <p className="mt-2 whitespace-pre-wrap text-xs text-muted">{p.description}</p>}
                <SkillTags tags={p.skill_tags} />
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card title="Company locations">
        <CompanyMap companies={recs.map((r) => r.company)} />
      </Card>
    </>
  );
}

/** "Meets all" plus the student's level in the skills the company asks for, so fully met companies don't all read "100%". */
function MatchPill({ match, meetsAll, strength }: { match: number; meetsAll: boolean; strength: number | null }) {
  if (meetsAll) {
    return (
      <Pill tone="green">
        Meets all requirements{strength !== null ? ` · skill fit ${strength}%` : ""}
      </Pill>
    );
  }
  return <Pill tone={match >= 75 ? "amber" : "neutral"}>{match}% match</Pill>;
}
