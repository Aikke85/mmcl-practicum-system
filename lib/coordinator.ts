import { INTEGRITY_TEXT } from "@/lib/integrity-text";
import { requireStaff } from "@/lib/auth";
import { staffStudentFilter } from "@/lib/access";
import { getCurrentTerm } from "@/lib/practicum";
import { listPlacements, type PlacementRow } from "@/lib/lists";
import { db, listEvaluations, listStages, mapSubmission } from "@/lib/db";
import { documentProgress, requirementStates } from "@/lib/requirements";
import { OJT_TYPE_LABEL, STATUS_LABEL } from "@/lib/constants";
import { matchesSection } from "@/lib/sections";
import { matchesQualified } from "@/lib/pre-practicum";
import type { Stage } from "@/lib/types";

/** The coordinator or admin, the current term, and every placement they are responsible for. */
export async function coordinatorRows() {
  const me = await requireStaff();
  // The term and the program's students don't depend on each other: fetch both at once.
  const [term, studentIds] = await Promise.all([getCurrentTerm(), staffStudentFilter(me)]);
  const rows = term ? await listPlacements(term.id, { studentIds }) : [];
  return { me, term, rows };
}

export type MonitoringRow = PlacementRow & {
  visits: number;
  lastVisit: string | null;
  docsRequired: number;
  docsApproved: number;
  missingDocs: Stage[];
};

/**
 * The coordinator's monitoring sheet (what they used to keep in Excel): coordinatorRows plus
 * adviser visits and document progress, loaded with one query per table for all rows at once.
 */
export async function coordinatorMonitoring() {
  const { me, term, rows } = await coordinatorRows();
  const ids = rows.map((r) => r.id);
  const [stages, subs, visits] = ids.length
    ? await Promise.all([
        listStages(),
        db().from("student_stage_submission").select("submission_id, placement_id, stage_id, version, status, submitted_at").in("placement_id", ids),
        db().from("progress_report").select("placement_id, visit_date").in("placement_id", ids),
      ])
    : [[], { data: [] }, { data: [] }];

  const subsOf = new Map<string, ReturnType<typeof mapSubmission>[]>();
  for (const s of (subs.data ?? []).map(mapSubmission)) subsOf.set(s.placement_id, [...(subsOf.get(s.placement_id) ?? []), s]);
  const visitsOf = new Map<string, { count: number; last: string | null }>();
  for (const v of (visits.data ?? []) as { placement_id: string; visit_date: string | null }[]) {
    const cur = visitsOf.get(v.placement_id) ?? { count: 0, last: null };
    cur.count += 1;
    if (v.visit_date && (!cur.last || v.visit_date > cur.last)) cur.last = v.visit_date;
    visitsOf.set(v.placement_id, cur);
  }

  const monitoring: MonitoringRow[] = rows.map((r) => {
    const docs = documentProgress(requirementStates(stages, subsOf.get(r.id) ?? [], r.student.program_id));
    const v = visitsOf.get(r.id);
    return { ...r, visits: v?.count ?? 0, lastVisit: v?.last ?? null, docsRequired: docs.required, docsApproved: docs.approved, missingDocs: docs.missing };
  });
  return { me, term, rows: monitoring };
}

/** company: "with" = has a company; "without" = no company and not withdrawn (the dashboard's two counts). */
/** section: a section id, "none" for students without one, or empty for all (DUR-2). */
/** qualified: "yes" or "no" (PRE-1), or empty for all. */
export type StudentFilters = { q?: string; status?: string; program?: string; company?: string; section?: string; qualified?: string };

/** The Students page filters, shared by the page and its CSV download so both show the same rows. */
export function filterStudentRows<T extends PlacementRow>(rows: T[], f: StudentFilters): T[] {
  const q = (f.q ?? "").trim().toLowerCase();
  return rows.filter(
    (r) =>
      (!q || [r.student.full_name, r.student.student_no, r.company?.name, r.student.email].some((v) => v?.toLowerCase().includes(q))) &&
      (!f.status || r.status === f.status) &&
      (!f.program || r.program?.code === f.program) &&
      (f.company !== "with" || !!r.company) &&
      (f.company !== "without" || (!r.company && r.status !== "withdrawn")) &&
      matchesSection(r, f.section) &&
      matchesQualified(r, f.qualified),
  );
}

/** One CSV row per student for the "Download as Excel (CSV)" button. Dates stay YYYY-MM-DD so Excel sorts them. */
export function monitoringCsvRows(rows: MonitoringRow[]): Record<string, string>[] {
  return rows.map((r) => ({
    "Student no.": r.student.student_no ?? "",
    Name: r.student.full_name,
    Program: r.program?.code ?? "",
    Section: r.section?.name ?? "",
    Qualified: r.qualified_at ? r.qualified_at.slice(0, 10) : "",
    Status: STATUS_LABEL[r.status] ?? r.status,
    Company: r.company?.name ?? "",
    "Company supervisor": r.supervisor?.full_name ?? "",
    Position: r.position ?? "",
    "Type of OJT": r.ojt_type ? (OJT_TYPE_LABEL[r.ojt_type] ?? r.ojt_type) : "",
    "Start date": r.start_date ?? "",
    "End date": r.end_date ?? "",
    "Practicum adviser": r.adviser?.full_name ?? "",
    Visits: String(r.visits),
    "Last visit": r.lastVisit ?? "",
    "Hours approved": r.hours.toFixed(1),
    "Required hours": r.required_hours?.toString() ?? "",
    "Documents approved": String(r.docsApproved),
    "Documents required": String(r.docsRequired),
    "Missing documents": r.missingDocs.map((s) => s.title).join("; "),
    "Final grade": r.integrity_failed.includes("grade") ? INTEGRITY_TEXT : (r.final_grade ?? ""),
  }));
}

export type GradeSheetRow = MonitoringRow & { supervisorEval: number | null; supervisorEvalFailed: boolean };

/** The class grade sheet: the monitoring rows plus the company supervisor's performance evaluation. */
export async function coordinatorGradeSheet() {
  const { me, term, rows } = await coordinatorMonitoring();
  const evals = rows.length ? await listEvaluations(rows.map((r) => r.id)) : [];
  const perf = new Map<string, number>();
  const failed = new Set(evals.filter((e) => e.integrity_failed).map((e) => e.placement_id));
  for (const e of evals) if (e.kind === "performance" && !e.integrity_failed) perf.set(e.placement_id, e.average);
  return { me, term, rows: rows.map((r): GradeSheetRow => ({ ...r, supervisorEval: perf.get(r.id) ?? null, supervisorEvalFailed: failed.has(r.id) })) };
}

/** One CSV row per student for "Download grade sheet (CSV)". */
export function gradeSheetCsvRows(rows: GradeSheetRow[]): Record<string, string>[] {
  return rows.map((r) => ({
    "Student no.": r.student.student_no ?? "",
    Name: r.student.full_name,
    Program: r.program?.code ?? "",
    Section: r.section?.name ?? "",
    "Practicum adviser": r.adviser?.full_name ?? "",
    "Adviser evaluation": r.integrity_failed.includes("adviser_eval") ? INTEGRITY_TEXT : (r.adviser_eval ?? ""),
    "Company supervisor evaluation": r.supervisorEvalFailed ? INTEGRITY_TEXT : r.supervisorEval === null ? "" : r.supervisorEval.toFixed(2),
    "Documents approved": String(r.docsApproved),
    "Documents required": String(r.docsRequired),
    "Presentation score": r.integrity_failed.includes("presentation") ? INTEGRITY_TEXT : (r.presentation_score?.toString() ?? ""),
    "Final grade": r.integrity_failed.includes("grade") ? INTEGRITY_TEXT : (r.final_grade ?? ""),
    "Grade notes": r.integrity_failed.includes("grade") ? INTEGRITY_TEXT : (r.grade_notes ?? ""),
  }));
}
