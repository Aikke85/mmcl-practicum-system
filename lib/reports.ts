import { INTEGRITY_TEXT } from "@/lib/integrity-text";
import { db, listCompanies, listCriteria, listEvaluations, mapTimeRecord, mapVisit, profilesByEntity } from "@/lib/db";
import { consolidateRatings, studentRatingSummary, type CompanyRating, type StudentRating } from "@/lib/company-ratings";
import { listPlacements, type PlacementRow } from "@/lib/lists";
import { ENDORSE_NEXT_BATCH, MOA_LABEL, OJT_TYPE_LABEL, STATUS_LABEL, VISIT_MODE_LABEL } from "@/lib/constants";
import { endorsementMarks } from "@/lib/endorsement-marks";
import { getCurrentTerm } from "@/lib/practicum";
import type { Company } from "@/lib/types";

/** Student Internship Program (SIP) report rows for a term. */
export function sipRows(rows: PlacementRow[]) {
  return rows.map((r) => ({
    "Student name": r.student.full_name,
    "Student no.": r.student.student_no ?? "",
    Program: r.program?.code ?? "",
    Section: r.section?.name ?? "",
    Status: STATUS_LABEL[r.status] ?? r.status,
    Company: r.company?.name ?? "",
    "Company address": [r.company?.address, r.company?.city].filter(Boolean).join(", "),
    Industry: r.company?.industry ?? "",
    "Memorandum of Agreement": r.company ? MOA_LABEL[r.company.moa_status] : "",
    Position: r.position ?? "",
    "OJT type": r.ojt_type ? (OJT_TYPE_LABEL[r.ojt_type] ?? r.ojt_type) : "",
    "Start date (YYYY-MM-DD)": r.start_date ?? "",
    "End date (YYYY-MM-DD)": r.end_date ?? "",
    "Hours rendered (approved)": r.hours.toFixed(1),
    "Required hours": r.required_hours?.toString() ?? "",
    "Practicum adviser": r.adviser?.full_name ?? "",
    "Final grade": r.integrity_failed.includes("grade") ? INTEGRITY_TEXT : (r.final_grade ?? ""),
  }));
}

export function toCsv(rows: Record<string, string>[]) {
  // An empty export still opens with a line that says why, instead of a blank file.
  if (!rows.length) return "No records for the selected term and filters.\r\n";
  const head = Object.keys(rows[0]);
  const esc = (raw: string) => {
    // Cells starting with = + - @ (or a tab or CR) run as formulas in Excel; a leading ' keeps them as text.
    const v = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
    return /[",\r\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
  };
  return [head.join(","), ...rows.map((r) => head.map((h) => esc(r[h] ?? "")).join(","))].join("\r\n");
}

export async function sipForTerm(termId: string, studentIds: string[] | null) {
  return sipRows(await listPlacements(termId, { studentIds }));
}

export type CompanyStats = {
  company: Company;
  trainees: number;
  hostAverage: number | null;
  hostCount: number;
  performanceAverage: number | null;
  endorseYes: number;
  endorseNo: number;
  comments: string[];
};

/**
 * Consolidated host ratings and supervisor ratings per company (all terms), and the adviser
 * endorsement: one mark per student this term, from the adviser's latest visit (CD1, 2026-12-14).
 */
export async function companyStats(): Promise<CompanyStats[]> {
  const [companies, { data: placements }, { data: visits }, term] = await Promise.all([
    listCompanies(),
    db().from("placement").select("placement_id, hte_id, term_id"),
    db().from("progress_report").select("*"),
    getCurrentTerm(),
  ]);
  const termPlacementIds = (companyId: string) =>
    (placements ?? []).filter((p) => p.hte_id === companyId && term && p.term_id === term.id).map((p) => p.placement_id as string);
  const companyOf = new Map((placements ?? []).map((p) => [p.placement_id as string, p.hte_id as string | null]));
  const evals = await listEvaluations(Array.from(companyOf.keys()));
  const allVisits = (visits ?? []).map(mapVisit);
  return companies.map((company) => {
    const ev = evals.filter((e) => companyOf.get(e.placement_id) === company.id);
    const host = ev.filter((e) => e.kind === "host");
    const perf = ev.filter((e) => e.kind === "performance" && !e.integrity_failed);
    const vs = allVisits.filter((v) => companyOf.get(v.placement_id) === company.id);
    const avg = (list: typeof ev) => (list.length ? list.reduce((s, e) => s + e.average, 0) / list.length : null);
    const marks = endorsementMarks(termPlacementIds(company.id), vs);
    return {
      company,
      trainees: (placements ?? []).filter((p) => p.hte_id === company.id).length,
      hostAverage: avg(host),
      hostCount: host.length,
      performanceAverage: avg(perf),
      endorseYes: marks.yes,
      endorseNo: marks.no,
      comments: [...host.map((e) => e.comments), ...vs.map((v) => v.company_strengths)].filter((c): c is string => Boolean(c)),
    };
  });
}

/** Consolidated ratings per company for the OSPGE's MOA review (POST-8, POST-10). termId null = every term. */
/** PRE-13: each company's average student rating over every term, for students (no comments, at least 3 ratings). */
export async function studentCompanyRatings(): Promise<Map<string, StudentRating>> {
  const { data: rows } = await db().from("hte_evaluation").select("placement_id, rating");
  const ratings = (rows ?? []).map((r) => ({ placement_id: r.placement_id as string, average: Number(r.rating ?? 0) }));
  if (!ratings.length) return new Map();
  const { data: placementRows } = await db()
    .from("placement")
    .select("placement_id, hte_id")
    .in("placement_id", Array.from(new Set(ratings.map((r) => r.placement_id))));
  const placements = (placementRows ?? []).map((p) => ({ id: p.placement_id as string, company_id: (p.hte_id as string | null) ?? null }));
  return studentRatingSummary(placements, ratings);
}

export async function companyRatings(termId: string | null): Promise<CompanyRating[]> {
  let q = db().from("placement").select("placement_id, hte_id");
  if (termId) q = q.eq("term_id", termId);
  const { data: placementRows } = await q;
  const placements = (placementRows ?? []).map((p) => ({ id: p.placement_id as string, company_id: (p.hte_id as string | null) ?? null }));
  const ids = placements.map((p) => p.id);
  if (!ids.length) return [];
  const [companies, evaluations, { data: visitRows }, criteria] = await Promise.all([
    listCompanies(Array.from(new Set(placements.map((p) => p.company_id).filter((x): x is string => Boolean(x))))),
    listEvaluations(ids),
    db().from("progress_report").select("*").in("placement_id", ids),
    listCriteria("host"),
  ]);
  const visits = (visitRows ?? []).map(mapVisit);
  const advisers = await profilesByEntity("faculty", visits.map((v) => v.adviser_id));
  return consolidateRatings({
    companies,
    placements,
    evaluations,
    visits,
    criteria,
    adviserName: (id) => advisers.get(id)?.full_name ?? "Former adviser",
  });
}

// ------------------------------------------------------------------ coordinator reports (table + CSV)

export const REPORTS = {
  feedback: "Feedback on HTE",
  summary: "Practicum summary",
  visits: "Adviser's summary of visits",
  honoraria: "Practicum honoraria (visit list)",
} as const;
export type ReportKey = keyof typeof REPORTS;
export const isReportKey = (k: string | null | undefined): k is ReportKey => Boolean(k && k in REPORTS);

const avg = (xs: number[]) => (xs.length ? (xs.reduce((a, b) => a + b, 0) / xs.length).toFixed(2) : "");
const join = (xs: (string | null | undefined)[]) => xs.filter((x): x is string => Boolean(x)).join(" | ");

/** Rows for one coordinator report. moa: "with" | "without" filters the HTE feedback report. */
export async function buildReport(key: ReportKey, termId: string, studentIds: string[] | null, moa = ""): Promise<Record<string, string>[]> {
  const rows = await listPlacements(termId, { studentIds });
  const ids = rows.map((r) => r.id);
  const [evals, { data: visitRows }, { data: dtr }] = ids.length
    ? await Promise.all([
        listEvaluations(ids),
        db().from("progress_report").select("*").in("placement_id", ids).order("visit_date", { ascending: true }),
        db().from("dtr").select("*").in("placement_id", ids),
      ])
    : [[], { data: [] }, { data: [] }];
  const visits = (visitRows ?? []).map(mapVisit);
  const records = (dtr ?? []).map(mapTimeRecord);
  const visitsOf = (id: string) => visits.filter((v) => v.placement_id === id);

  if (key === "summary") {
    return rows.map((r) => {
      const own = records.filter((t) => t.placement_id === r.id);
      return {
        "Student name": r.student.full_name,
        "Student no.": r.student.student_no ?? "",
        Program: r.program?.code ?? "",
        Company: r.company?.name ?? "",
        "Practicum adviser": r.adviser?.full_name ?? "",
        "Company supervisor": r.supervisor?.full_name ?? "",
        "Hours rendered (approved)": r.hours.toFixed(1),
        "Hours waiting for review": own.filter((t) => t.status === "pending").reduce((s, t) => s + t.hours, 0).toFixed(1),
        "Required hours": r.required_hours?.toString() ?? "",
        Late: String(own.filter((t) => t.attendance === "late").length),
        Absent: String(own.filter((t) => t.attendance === "absent").length),
        Status: STATUS_LABEL[r.status] ?? r.status,
        "Adviser evaluation": r.integrity_failed.includes("adviser_eval") ? INTEGRITY_TEXT : (r.adviser_eval ?? ""),
        "Final grade": r.integrity_failed.includes("grade") ? INTEGRITY_TEXT : (r.final_grade ?? ""),
      };
    });
  }

  if (key === "visits") {
    return rows
      .filter((r) => r.adviser)
      .sort((a, b) => a.adviser!.full_name.localeCompare(b.adviser!.full_name) || a.student.full_name.localeCompare(b.student.full_name))
      .map((r) => {
        const vs = visitsOf(r.id);
        const last = vs[vs.length - 1];
        return {
          "Practicum adviser": r.adviser!.full_name,
          Student: r.student.full_name,
          Program: r.program?.code ?? "",
          Company: r.company?.name ?? "",
          Visits: String(vs.length),
          "Visit dates": vs.map((v) => v.visit_date ?? "").filter(Boolean).join(", "),
          Modes: Array.from(new Set(vs.map((v) => (v.mode ? VISIT_MODE_LABEL[v.mode] : "")).filter(Boolean))).join(", "),
          "Latest recommendation": last ? ENDORSE_NEXT_BATCH[last.endorse_next_batch][0] : "",
        };
      });
  }

  if (key === "honoraria") {
    // One row per adviser and company they must visit. Amounts are left out:
    // the honoraria procedure is not in scope yet (matrix row L-2 is pending).
    const groups = new Map<string, PlacementRow[]>();
    for (const r of rows) {
      if (!r.adviser || !r.company) continue;
      const k = `${r.adviser.full_name}\u0000${r.company.name}`;
      groups.set(k, [...(groups.get(k) ?? []), r]);
    }
    return Array.from(groups.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([, list]) => {
        const visited = list.filter((r) => visitsOf(r.id).length > 0);
        const dates = list.flatMap((r) => visitsOf(r.id).map((v) => v.visit_date ?? "")).filter(Boolean).sort();
        const c = list[0].company!;
        return {
          "Practicum adviser": list[0].adviser!.full_name,
          Company: c.name,
          "Company address": [c.address, c.city].filter(Boolean).join(", "),
          Students: list.map((r) => r.student.full_name).join(", "),
          "Students visited": `${visited.length} of ${list.length}`,
          "Visit status": visited.length === 0 ? "Not visited" : visited.length === list.length ? "Visited" : "Partly visited",
          "Last visit": dates[dates.length - 1] ?? "",
        };
      });
  }

  // feedback: one row per company with trainees this term
  const byCompany = new Map<string, PlacementRow[]>();
  for (const r of rows) if (r.company) byCompany.set(r.company.id, [...(byCompany.get(r.company.id) ?? []), r]);
  return Array.from(byCompany.values())
    .filter((list) => {
      const active = list[0].company!.moa_status === "active";
      return moa === "with" ? active : moa === "without" ? !active : true;
    })
    .sort((a, b) => a[0].company!.name.localeCompare(b[0].company!.name))
    .map((list) => {
      const c = list[0].company!;
      const pids = new Set(list.map((r) => r.id));
      const host = evals.filter((e) => e.kind === "host" && pids.has(e.placement_id));
      const perf = evals.filter((e) => e.kind === "performance" && !e.integrity_failed && pids.has(e.placement_id));
      const vs = visits.filter((v) => pids.has(v.placement_id));
      return {
        Company: c.name,
        Industry: c.industry ?? "",
        "Memorandum of Agreement": c.moa_status === "active" ? "Active" : `Not active (${c.moa_status})`,
        Trainees: String(list.length),
        "Student host rating": avg(host.map((e) => e.average)),
        "Student evaluations": String(host.length),
        "Student comments": join(host.map((e) => e.comments)),
        "Supervisor rating of trainees": avg(perf.map((e) => e.average)),
        "Adviser visits": String(vs.length),
        "Supervisor feedback (recorded at visits)": join(vs.map((v) => v.supervisor_feedback)),
        "Adviser comments on the company": join(vs.map((v) => v.company_strengths)),
        "Endorse next batch (yes / no / undecided)": `${vs.filter((v) => v.endorse_next_batch === "yes").length} / ${vs.filter((v) => v.endorse_next_batch === "no").length} / ${vs.filter((v) => v.endorse_next_batch === "undecided").length}`,
      };
    });
}
