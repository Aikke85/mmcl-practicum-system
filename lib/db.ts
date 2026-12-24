// Mapping between the team schema (supabase/migrations) and the app types.
// Every query that touches people, companies or placements goes through here.

import { cache } from "react";
import { createAdminClient } from "@/utils/supabase/admin";
import { openRecord } from "@/lib/sealed";
import { todayManila } from "@/lib/time";
import type {
  AdviserForm,
  Company,
  Criterion,
  Section,
  Endorsement,
  Evaluation,
  Journal,
  Moa,
  MoaStatus,
  Placement,
  PlacementStatus,
  Posting,
  Profile,
  Program,
  Role,
  Stage,
  Submission,
  TimeRecord,
  Visit,
} from "@/lib/types";

type Row = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

export const db = () => createAdminClient();

// ------------------------------------------------------------------ people

const ROLE_TABLE: Record<Exclude<Role, "admin" | "ospge">, { table: string; key: string }> = {
  student: { table: "student", key: "student_id" },
  faculty: { table: "faculty_adviser", key: "adviser_id" },
  coordinator: { table: "practicum_coordinator", key: "coordinator_id" },
  hte: { table: "hte_representative", key: "rep_id" },
};

function emptyProfile(u: Row): Profile {
  return {
    id: u.user_id,
    role: u.role as Role,
    full_name: u.name,
    email: u.email,
    active: u.status === "active",
    program_id: null,
    student_id: null,
    student_no: null,
    section: null,
    year_level: null,
    // Staff and supervisors keep their contact number on users (DUR-16); students' comes from student below.
    phone_enc: u.phone_enc ?? null,
    address_enc: null,
    guardian_enc: null,
    adviser_id: null,
    max_load: null,
    coordinator_id: null,
    rep_id: null,
    company_id: null,
    position: null,
  };
}

function applyRoleRow(p: Profile, r: Row) {
  if (p.role === "student") {
    Object.assign(p, {
      student_id: r.student_id,
      program_id: r.program_id,
      student_no: r.student_number,
      section: null, // filled from the current placement by getProfile (DUR-2); student.section is no longer used
      year_level: r.year_level ?? null,
      phone_enc: r.phone_enc ?? null,
      address_enc: r.address_enc ?? null,
      guardian_enc: r.guardian_enc ?? null,
    });
  } else if (p.role === "faculty") {
    Object.assign(p, { adviser_id: r.adviser_id, program_id: r.program_id, max_load: r.max_load });
  } else if (p.role === "coordinator") {
    Object.assign(p, { coordinator_id: r.coordinator_id, program_id: r.program_id });
  } else if (p.role === "hte") {
    Object.assign(p, { rep_id: r.rep_id, company_id: r.hte_id, position: r.position ?? null });
  }
}

/** Builds full profiles for the given users rows. */
async function profilesFromUsers(users: Row[]): Promise<Profile[]> {
  const profiles = users.map(emptyProfile);
  const byRole = new Map<string, Profile[]>();
  for (const p of profiles) byRole.set(p.role, [...(byRole.get(p.role) ?? []), p]);
  await Promise.all(
    Array.from(byRole.entries()).map(async ([role, list]) => {
      const spec = ROLE_TABLE[role as keyof typeof ROLE_TABLE];
      if (!spec) return;
      const { data } = await db().from(spec.table).select("*").in("user_id", list.map((p) => p.id));
      const byUser = new Map((data ?? []).map((r: Row) => [r.user_id, r]));
      for (const p of list) {
        const r = byUser.get(p.id);
        if (r) applyRoleRow(p, r);
      }
    }),
  );
  return profiles;
}

export async function getProfile(userId: string): Promise<Profile | null> {
  const { data } = await db().from("users").select("*").eq("user_id", userId).maybeSingle();
  if (!data) return null;
  const profile = (await profilesFromUsers([data]))[0];
  if (profile.role === "student") profile.section = await currentSectionName(profile.student_id);
  return profile;
}

/** The name of the section on the student's current-term placement (DUR-2), or null. */
async function currentSectionName(studentId: string | null): Promise<string | null> {
  if (!studentId) return null;
  const { data: term } = await db().from("term").select("term_id").eq("is_current", true).maybeSingle();
  if (!term) return null;
  const { data: placement } = await db().from("placement").select("section_id").eq("student_id", studentId).eq("term_id", term.term_id).maybeSingle();
  if (!placement?.section_id) return null;
  const { data: section } = await db().from("section").select("name").eq("section_id", placement.section_id).maybeSingle();
  return section?.name ?? null;
}

export async function getProfilesByUserIds(ids: string[]): Promise<Profile[]> {
  const unique = Array.from(new Set(ids.filter(Boolean)));
  if (!unique.length) return [];
  const { data } = await db().from("users").select("*").in("user_id", unique);
  return profilesFromUsers(data ?? []);
}

export async function listProfiles(filter: { role?: Role; activeOnly?: boolean } = {}): Promise<Profile[]> {
  let q = db().from("users").select("*").order("name");
  if (filter.role) q = q.eq("role", filter.role);
  if (filter.activeOnly) q = q.eq("status", "active");
  const { data } = await q;
  return profilesFromUsers(data ?? []);
}

/** Profiles keyed by a role-entity id (student_id, adviser_id, rep_id or coordinator_id). */
export async function profilesByEntity(role: Exclude<Role, "admin" | "ospge">, entityIds: (string | null)[]) {
  const ids = Array.from(new Set(entityIds.filter((x): x is string => Boolean(x))));
  const map = new Map<string, Profile>();
  if (!ids.length) return map;
  const spec = ROLE_TABLE[role];
  const { data } = await db().from(spec.table).select("user_id, " + spec.key).in(spec.key, ids);
  const profiles = await getProfilesByUserIds((data ?? []).map((r: Row) => r.user_id));
  const byUser = new Map(profiles.map((p) => [p.id, p]));
  for (const r of (data ?? []) as Row[]) {
    const p = byUser.get(r.user_id);
    if (p) map.set(r[spec.key], p);
  }
  return map;
}

// ------------------------------------------------------------------ programs and companies

export function mapProgram(r: Row, departments?: Map<string, string>): Program {
  return {
    id: r.program_id,
    department_id: r.department_id,
    code: r.code ?? r.name,
    name: r.name,
    college: departments?.get(r.department_id) ?? null,
    sba_eligible: Boolean(r.sba_eligible),
    required_hours: r.required_hours ?? null,
    hours_source: r.hours_source ?? null,
    max_preferred_hte: r.max_preferred_hte ?? 3,
    max_preferred_hte_source: r.max_preferred_hte_source ?? null,
    // Defaults to on when the column is missing (before migration 004).
    phase_lock: r.phase_lock ?? true,
    phase_lock_source: r.phase_lock_source ?? null,
  };
}

/** All programs. Cached for one request: lists, pages and getProgram() all ask for it. */
export const listPrograms = cache(async function listPrograms(): Promise<Program[]> {
  const [{ data: programs }, { data: departments }] = await Promise.all([
    db().from("program").select("*").order("code"),
    db().from("department").select("department_id, name"),
  ]);
  const deptNames = new Map((departments ?? []).map((d: Row) => [d.department_id, d.name]));
  return (programs ?? []).map((p: Row) => mapProgram(p, deptNames));
});

export async function getProgram(id: string | null): Promise<Program | null> {
  if (!id) return null;
  return (await listPrograms()).find((p) => p.id === id) ?? null;
}

function moaStatus(m: Row | undefined): MoaStatus {
  if (!m) return "none";
  if (m.status === "active" && m.expiry_date && m.expiry_date < todayManila()) return "expired";
  return (["active", "pending", "expired"].includes(m.status) ? m.status : "none") as MoaStatus;
}

export function mapCompany(r: Row, moa?: Row): Company {
  return {
    id: r.hte_id,
    name: r.name,
    industry: r.industry ?? null,
    address: r.address ?? null,
    city: r.city ?? null,
    lat: r.lat ?? null,
    lng: r.lng ?? null,
    contact_person: r.contact_person ?? null,
    contact_position: r.contact_position ?? null,
    contact_email: r.contact_email ?? null,
    contact_number: r.contact_number ?? null,
    description: r.description ?? null,
    slots: r.slots ?? null,
    competency_requirements: (r.competency_requirements ?? {}) as Record<string, number>,
    skill_tags: (r.skill_tags ?? []) as string[],
    moa_id: moa?.moa_id ?? null,
    moa_status: moaStatus(moa),
    moa_signed_on: moa?.date_signed ?? null,
    moa_expires_on: moa?.expiry_date ?? null,
  };
}

/** Companies with their most recent MOA. */
export async function listCompanies(ids?: string[]): Promise<Company[]> {
  if (ids && !ids.length) return [];
  let q = db().from("hte_company").select("*").order("name");
  if (ids) q = q.in("hte_id", ids);
  const [{ data: companies }, { data: moas }] = await Promise.all([q, db().from("moa").select("*")]);
  const latest = new Map<string, Row>();
  for (const m of (moas ?? []) as Row[]) {
    const prev = latest.get(m.hte_id);
    if (!prev || (m.date_signed ?? "") > (prev.date_signed ?? "")) latest.set(m.hte_id, m);
  }
  return (companies ?? []).map((c: Row) => mapCompany(c, latest.get(c.hte_id)));
}

export async function getCompany(id: string | null) {
  if (!id) return null;
  return (await listCompanies([id]))[0] ?? null;
}

// ------------------------------------------------------------------ sections (DUR-2)

export function mapSection(r: Row): Section {
  return { id: r.section_id, program_id: r.program_id, term_id: r.term_id, name: r.name };
}

/** Sections of a term, by name; limited to the given programs when programIds is set. */
export async function listSections(filter: { termId: string; programIds?: string[] | null }): Promise<Section[]> {
  let q = db().from("section").select("*").eq("term_id", filter.termId).order("name");
  if (filter.programIds) {
    if (!filter.programIds.length) return [];
    q = q.in("program_id", filter.programIds);
  }
  const { data } = await q;
  return ((data ?? []) as Row[]).map(mapSection);
}

export async function getSection(id: string | null): Promise<Section | null> {
  if (!id) return null;
  const { data } = await db().from("section").select("*").eq("section_id", id).maybeSingle();
  return data ? mapSection(data) : null;
}

// ------------------------------------------------------------------ placements

export function mapPlacement(r: Row, grade?: Row): Placement {
  // Sealed values (SEC-1). The old plain columns are only read for rows not converted yet.
  const g = openRecord("final_grade.grade_enc", r.placement_id, grade?.grade_enc, { grade: grade?.letter_grade ?? null, notes: grade?.notes ?? null });
  const presentation = openRecord("placement.presentation_enc", r.placement_id, r.presentation_enc, {
    score: r.presentation_score === null || r.presentation_score === undefined ? null : Number(r.presentation_score),
    comments: r.presentation_comments ?? null,
  });
  const adviser = openRecord("placement.adviser_eval_enc", r.placement_id, r.adviser_eval_enc, r.adviser_eval ? { result: r.adviser_eval, notes: r.adviser_eval_notes ?? null } : null);
  const integrity_failed: Placement["integrity_failed"] = [];
  if (g.failed) integrity_failed.push("grade");
  if (presentation.failed) integrity_failed.push("presentation");
  if (adviser.failed || ((r.adviser_eval_enc ?? null) === null && (r.adviser_eval ?? null) === null && r.adviser_eval_at != null)) integrity_failed.push("adviser_eval");
  return {
    id: r.placement_id,
    student_id: r.student_id,
    term_id: r.term_id ?? null,
    section_id: r.section_id ?? null,
    status: (r.status ?? "pending") as PlacementStatus,
    company_id: r.hte_id ?? null,
    adviser_id: r.adviser_id ?? null,
    coordinator_id: r.coordinator_id ?? null,
    supervisor_id: r.rep_id ?? null,
    position: r.position ?? null,
    ojt_type: r.ojt_type ?? null,
    start_date: r.start_date ?? null,
    end_date: r.end_date ?? null,
    required_hours: r.required_hours ?? null,
    acceptance_confirmed_at: r.acceptance_confirmed_at ?? null,
    new_endorsement_allowed: Boolean(r.new_endorsement_allowed),
    qualified_at: r.qualified_at ?? null,
    qualified_by: r.qualified_by ?? null,
    adviser_eval: adviser.value?.result ?? null,
    adviser_eval_notes: adviser.value?.notes ?? null,
    adviser_eval_at: r.adviser_eval_at ?? null,
    presentation_at: r.presentation_at ?? null,
    presentation_score: presentation.value?.score ?? null,
    presentation_comments: presentation.value?.comments ?? null,
    final_grade: g.value?.grade ?? null,
    grade_notes: g.value?.notes ?? null,
    grade_encoded_at: grade?.date_encoded ?? null,
    integrity_failed,
  };
}

export async function getPlacement(id: string): Promise<Placement | null> {
  const [{ data }, { data: grade }] = await Promise.all([
    db().from("placement").select("*").eq("placement_id", id).maybeSingle(),
    db().from("final_grade").select("*").eq("placement_id", id).maybeSingle(),
  ]);
  return data ? mapPlacement(data, grade ?? undefined) : null;
}

/** student_id of every student whose account is deactivated (users.status is not "active"). */
export async function inactiveStudentIds(): Promise<Set<string>> {
  const { data: users } = await db().from("users").select("user_id").eq("role", "student").neq("status", "active");
  const userIds = (users ?? []).map((u: Row) => u.user_id as string);
  if (!userIds.length) return new Set();
  const { data } = await db().from("student").select("student_id").in("user_id", userIds);
  return new Set((data ?? []).map((r: Row) => r.student_id as string));
}

/**
 * Placements matching the filter. Placements of deactivated students are left out, so lists,
 * counts and adviser loads only show active students; pass includeInactive to keep them.
 */
export async function queryPlacements(filter: { termId?: string; adviserId?: string; repId?: string; studentIds?: string[]; includeInactive?: boolean }) {
  let q = db().from("placement").select("*");
  if (filter.termId) q = q.eq("term_id", filter.termId);
  if (filter.adviserId) q = q.eq("adviser_id", filter.adviserId);
  if (filter.repId) q = q.eq("rep_id", filter.repId);
  if (filter.studentIds) {
    if (!filter.studentIds.length) return [];
    q = q.in("student_id", filter.studentIds);
  }
  const [{ data }, inactive] = await Promise.all([q, filter.includeInactive ? Promise.resolve(new Set<string>()) : inactiveStudentIds()]);
  const rows = ((data ?? []) as Row[]).filter((r) => !inactive.has(r.student_id));
  if (!rows.length) return [];
  const { data: grades } = await db().from("final_grade").select("*").in("placement_id", rows.map((r) => r.placement_id));
  const byPlacement = new Map((grades ?? []).map((g: Row) => [g.placement_id, g]));
  return rows.map((r) => mapPlacement(r, byPlacement.get(r.placement_id)));
}

// ------------------------------------------------------------------ checklist, submissions, records

export function mapStage(r: Row): Stage {
  return {
    id: r.stage_id,
    program_id: r.program_id ?? null,
    phase: r.phase ?? "pre",
    sort: r.stage_number ?? 0,
    code: r.code ?? null,
    title: r.stage_name,
    description: r.description ?? null,
    responsible: r.responsible ?? null,
    requires_file: Boolean(r.requires_file),
    physical_original: Boolean(r.physical_original),
    auto_key: r.auto_key ?? null,
    source: r.source ?? null,
    verification: r.verification ?? null,
    active: r.active ?? true,
    template_name: r.template_path ? (r.template_name ?? "form") : null,
  };
}

export function mapSubmission(r: Row): Submission {
  return {
    id: r.submission_id,
    placement_id: r.placement_id,
    stage_id: r.stage_id,
    version: r.version ?? 1,
    file_path: r.file_url ?? null,
    file_name: r.file_name ?? null,
    mime_type: r.mime_type ?? null,
    size_bytes: r.size_bytes ?? null,
    file_hmac: r.file_hmac ?? null,
    note: r.note ?? null,
    status: (r.status ?? "pending") as Submission["status"],
    reviewed_by: r.reviewed_by ?? null,
    reviewed_at: r.reviewed_at ?? null,
    review_remarks: r.remarks ?? null,
    created_at: r.submitted_at,
  };
}

export function mapEndorsement(r: Row, companyName: string): Endorsement {
  return {
    id: r.preference_id,
    placement_id: r.placement_id,
    company_id: r.hte_id,
    company_name: companyName,
    company_address: r.company_address ?? null,
    recipient_name: r.recipient_name ?? null,
    recipient_position: r.recipient_position ?? null,
    rank: r.rank,
    source: r.source,
    status: (r.status ?? "requested") as Endorsement["status"],
    reference_no: r.reference_no ?? null,
    issued_at: r.issued_at ?? null,
    issued_by: r.issued_by ?? null,
    remarks: r.remarks ?? null,
    created_at: r.confirmed_at,
    answered_at: r.answered_at ?? null,
  };
}

/** Endorsement rows joined with company names. */
export async function listEndorsements(placementIds: string[]): Promise<Endorsement[]> {
  if (!placementIds.length) return [];
  const { data } = await db().from("student_hte_preference").select("*").in("placement_id", placementIds).order("confirmed_at", { ascending: false });
  const rows = (data ?? []) as Row[];
  const { data: companies } = rows.length
    ? await db().from("hte_company").select("hte_id, name").in("hte_id", Array.from(new Set(rows.map((r) => r.hte_id))))
    : { data: [] };
  const names = new Map((companies ?? []).map((c: Row) => [c.hte_id, c.name]));
  return rows.map((r) => mapEndorsement(r, names.get(r.hte_id) ?? "Unknown company"));
}

export function mapTimeRecord(r: Row): TimeRecord {
  return {
    id: r.dtr_id,
    placement_id: r.placement_id,
    date: r.date,
    time_in: r.time_in ?? null,
    time_out: r.time_out ?? null,
    hours: Number(r.hours ?? 0),
    verified: Boolean(r.verified),
    // Rows from before migration 003 only have the verified flag.
    status: (r.status ?? (r.verified ? "approved" : "pending")) as TimeRecord["status"],
    review_reason: r.review_reason ?? null,
    reviewed_at: r.reviewed_at ?? null,
    attendance: r.attendance ?? null,
    attendance_note: r.attendance_note ?? null,
  };
}

export function mapJournal(r: Row): Journal {
  return {
    id: r.journal_id,
    placement_id: r.placement_id,
    week_date: r.week_date,
    content: r.content ?? "",
    verified_by_rep: Boolean(r.verified_by_rep),
    rep_status: (r.rep_status ?? (r.verified_by_rep ? "approved" : "pending")) as Journal["rep_status"],
    rep_reason: r.rep_reason ?? null,
    rep_reviewed_at: r.rep_reviewed_at ?? null,
    status: (r.status ?? "submitted") as Journal["status"],
    adviser_remarks: r.adviser_remarks ?? null,
    reviewed_at: r.reviewed_at ?? null,
    submitted_at: r.submitted_at,
  };
}

export function mapVisit(r: Row): Visit {
  return {
    id: r.report_id,
    placement_id: r.placement_id,
    adviser_id: r.adviser_id,
    visit_date: r.visit_date ?? null,
    mode: r.mode ?? null,
    observations: r.remarks ?? null,
    supervisor_feedback: r.supervisor_feedback ?? null,
    company_strengths: r.company_strengths ?? null,
    endorse_next_batch: (r.endorse_next_batch ?? "undecided") as Visit["endorse_next_batch"],
    proof_path: r.proof_url ?? null,
    proof_name: r.proof_name ?? null,
    proof_hmac: r.proof_hmac ?? null,
    created_at: r.created_at ?? r.visit_date,
  };
}

export function mapPerformance(r: Row): Evaluation {
  // The app never saves an evaluation without a result, so an emptied one is a failed check, not a 0.00 average.
  const emptied = (r.result_enc ?? null) === null && (r.score ?? null) === null;
  const { value, failed } = openRecord("performance_evaluation.result_enc", r.placement_id, r.result_enc, {
    ratings: r.ratings ?? {},
    score: Number(r.score ?? 0),
    remarks: r.remarks ?? null,
  });
  return {
    id: r.eval_id,
    placement_id: r.placement_id,
    kind: "performance",
    evaluator_id: r.rep_id,
    ratings: value?.ratings ?? {},
    average: value?.score ?? 0,
    comments: value?.remarks ?? null,
    integrity_failed: failed || emptied,
    created_at: r.date_rated,
  };
}

export function mapHostEval(r: Row): Evaluation {
  return {
    id: r.hte_eval_id,
    placement_id: r.placement_id,
    kind: "host",
    evaluator_id: r.evaluator_id,
    ratings: r.ratings ?? {},
    average: Number(r.rating ?? 0),
    comments: r.comments ?? null,
    section_comments: r.section_comments ?? null,
    created_at: r.created_at,
  };
}

export async function listEvaluations(placementIds: string[]): Promise<Evaluation[]> {
  if (!placementIds.length) return [];
  const [{ data: perf }, { data: host }] = await Promise.all([
    db().from("performance_evaluation").select("*").in("placement_id", placementIds),
    db().from("hte_evaluation").select("*").in("placement_id", placementIds),
  ]);
  return [...(perf ?? []).map(mapPerformance), ...(host ?? []).map(mapHostEval)];
}

export async function listCriteria(kind?: "performance" | "host", activeOnly = false): Promise<Criterion[]> {
  let q = db().from("evaluation_criterion").select("*").order("kind").order("sort");
  if (kind) q = q.eq("kind", kind);
  if (activeOnly) q = q.eq("active", true);
  const { data } = await q;
  return (data ?? []).map((r: Row) => ({ id: r.criterion_id, kind: r.kind, sort: r.sort, label: r.label, source: r.source ?? null, active: r.active, section: r.section ?? null }));
}

export async function listStages(): Promise<Stage[]> {
  const { data } = await db().from("pre_deployment_stage").select("*").order("stage_number");
  return (data ?? []).map(mapStage);
}

/** Adviser forms (DUR-20), by name. Without the stored file's path or MAC. */
export async function listAdviserForms(): Promise<AdviserForm[]> {
  const { data } = await db().from("adviser_form").select("form_id, program_id, name, file_name, created_at").order("name");
  return (data ?? []).map((r) => ({ id: r.form_id, program_id: r.program_id ?? null, name: r.name, file_name: r.file_name, created_at: r.created_at }));
}

export function mapMoa(r: Row): Moa {
  return {
    id: r.moa_id,
    company_id: r.hte_id,
    status: r.status,
    date_signed: r.date_signed ?? null,
    expiry_date: r.expiry_date ?? null,
    document_url: r.document_url ?? null,
    notes: r.notes ?? null,
  };
}

export function mapPosting(r: Row): Posting {
  return {
    id: r.posting_id,
    company_id: r.hte_id,
    title: r.title,
    description: r.description ?? null,
    skill_tags: (r.skill_tags ?? []) as string[],
    competency_requirements: (r.competency_requirements ?? {}) as Record<string, number>,
    program_id: r.program_id ?? null,
    ojt_type: r.ojt_type ?? null,
    slots: r.slots ?? null,
    allowance: r.allowance ?? null,
    status: (r.status ?? "open") as Posting["status"],
    closes_on: r.closes_on ?? null,
    created_at: r.created_at,
  };
}

export async function listPostings(filter: { openOnly?: boolean } = {}): Promise<Posting[]> {
  let q = db().from("internship_posting").select("*").order("created_at", { ascending: false });
  if (filter.openOnly) q = q.eq("status", "open");
  const { data } = await q;
  return (data ?? []).map(mapPosting);
}
