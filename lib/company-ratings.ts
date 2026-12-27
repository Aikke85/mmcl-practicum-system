/**
 * Consolidated company ratings for the OSPGE's MOA review (POST-8) and the advisers'
 * "endorse next batch" summary per company (POST-10). docs/system-definition.md 4.3.
 *
 * Pure functions, no database access, so the unit tests can run them (tests/company-ratings.test.ts).
 * Only `import type` from "@/lib/types" so Node's test runner can load this file.
 */
import type { Company, Criterion, Evaluation, Visit } from "@/lib/types";

export type RatingPlacement = { id: string; company_id: string | null };
export type CriterionAverage = { label: string; average: number; count: number };
export type AdviserRecommendation = { adviser: string; mark: Visit["endorse_next_batch"]; date: string | null };

export type CompanyRating = {
  company: Company;
  trainees: number;
  host: { average: number | null; count: number; criteria: CriterionAverage[]; comments: string[] };
  performance: { average: number | null; count: number };
  adviserComments: string[];
  supervisorFeedback: string[];
  visits: number;
  recommend: { yes: number; no: number; undecided: number; latest: AdviserRecommendation[] };
};

const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
const texts = (xs: (string | null | undefined)[]) => xs.map((x) => x?.trim()).filter((x): x is string => Boolean(x));

/**
 * Criteria grouped by section heading, in the settings order (first appearance of each heading).
 * The rating form and the server action both use it, so comment box i matches section i.
 */
export function criterionSections(criteria: Criterion[]): { section: string | null; items: Criterion[] }[] {
  const groups: { section: string | null; items: Criterion[] }[] = [];
  for (const c of [...criteria].sort((a, b) => a.sort - b.sort)) {
    const section = c.section?.trim() || null;
    const group = groups.find((g) => g.section === section);
    if (group) group.items.push(c);
    else groups.push({ section, items: [c] });
  }
  return groups;
}

/** Per-criterion averages over the student host evaluations, in the criteria's order. */
export function criterionAverages(evals: Evaluation[], criteria: Criterion[]): CriterionAverage[] {
  const known = new Map(criteria.map((c) => [c.id, c]));
  const values = new Map<string, number[]>();
  for (const e of evals) {
    for (const [id, v] of Object.entries(e.ratings)) {
      if (v === null || v === undefined) continue; // NA: not applicable
      const n = Number(v);
      if (!Number.isFinite(n)) continue;
      values.set(id, [...(values.get(id) ?? []), n]);
    }
  }
  return Array.from(values.entries())
    .sort(([a], [b]) => (known.get(a)?.sort ?? 1e9) - (known.get(b)?.sort ?? 1e9))
    .map(([id, xs]) => ({ label: known.get(id)?.label ?? "Removed criterion", average: mean(xs)!, count: xs.length }));
}

/** Each adviser's most recent mark (latest visit date, then latest logged), sorted by adviser name. */
export function latestRecommendations(visits: Visit[], adviserName: (adviserId: string) => string): AdviserRecommendation[] {
  const latest = new Map<string, Visit>();
  const key = (v: Visit) => `${v.visit_date ?? ""}\u0000${v.created_at ?? ""}`;
  for (const v of visits) {
    const prev = latest.get(v.adviser_id);
    if (!prev || key(v) > key(prev)) latest.set(v.adviser_id, v);
  }
  return Array.from(latest.values())
    .map((v) => ({ adviser: adviserName(v.adviser_id), mark: v.endorse_next_batch, date: v.visit_date }))
    .sort((a, b) => a.adviser.localeCompare(b.adviser));
}

/** One entry per company that has trainees among the given placements, sorted by company name. */
export function consolidateRatings(input: {
  companies: Company[];
  placements: RatingPlacement[];
  evaluations: Evaluation[];
  visits: Visit[];
  criteria: Criterion[];
  adviserName: (adviserId: string) => string;
}): CompanyRating[] {
  const companyOf = new Map(input.placements.map((p) => [p.id, p.company_id]));
  return input.companies
    .map((company) => {
      const pids = new Set(input.placements.filter((p) => p.company_id === company.id).map((p) => p.id));
      const ev = input.evaluations.filter((e) => pids.has(e.placement_id));
      const host = ev.filter((e) => e.kind === "host");
      const perf = ev.filter((e) => e.kind === "performance" && !e.integrity_failed);
      const vs = input.visits.filter((v) => companyOf.get(v.placement_id) === company.id);
      return {
        company,
        trainees: pids.size,
        host: {
          average: mean(host.map((e) => Number(e.average))),
          count: host.length,
          criteria: criterionAverages(host, input.criteria),
          comments: texts(host.map((e) => e.comments)),
        },
        performance: { average: mean(perf.map((e) => Number(e.average))), count: perf.length },
        adviserComments: texts(vs.map((v) => v.company_strengths)),
        supervisorFeedback: texts(vs.map((v) => v.supervisor_feedback)),
        visits: vs.length,
        recommend: {
          yes: vs.filter((v) => v.endorse_next_batch === "yes").length,
          no: vs.filter((v) => v.endorse_next_batch === "no").length,
          undecided: vs.filter((v) => v.endorse_next_batch === "undecided").length,
          latest: latestRecommendations(vs, input.adviserName),
        },
      };
    })
    .filter((r) => r.trainees > 0)
    .sort((a, b) => a.company.name.localeCompare(b.company.name));
}

/**
 * PRE-13 (aike, 2026-12-13): students see a partner company's average rating from past students and how
 * many rated it, never the comments. Hidden below `min` ratings so a score can't be traced to one student.
 */
export const STUDENT_RATING_MIN = 3;
export type StudentRating = { average: number; count: number };

export function studentRatingSummary(
  placements: RatingPlacement[],
  hostRatings: { placement_id: string; average: number }[],
  min = STUDENT_RATING_MIN,
): Map<string, StudentRating> {
  const companyOf = new Map(placements.map((p) => [p.id, p.company_id]));
  const byCompany = new Map<string, number[]>();
  for (const r of hostRatings) {
    const company = companyOf.get(r.placement_id);
    if (!company || !Number.isFinite(r.average) || r.average <= 0) continue;
    byCompany.set(company, [...(byCompany.get(company) ?? []), r.average]);
  }
  const out = new Map<string, StudentRating>();
  for (const [company, xs] of byCompany) if (xs.length >= min) out.set(company, { average: mean(xs)!, count: xs.length });
  return out;
}
