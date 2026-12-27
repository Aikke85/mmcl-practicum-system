import { cache } from "react";
import {
  db,
  getCompany,
  getPlacement,
  getProfile,
  getProgram,
  listEndorsements,
  listEvaluations,
  listStages,
  mapJournal,
  mapSubmission,
  mapTimeRecord,
  mapVisit,
  profilesByEntity,
} from "@/lib/db";
import { requirementStates, stagesForProgram, type RequirementState } from "@/lib/requirements";
import { finishedStudentIds, studentsNeedingPlacement } from "@/lib/term-placements";
import { requestReceivers } from "@/lib/receivers";
import type {
  Company,
  Endorsement,
  Evaluation,
  Journal,
  Placement,
  Profile,
  Program,
  Stage,
  Term,
  TimeRecord,
  Visit,
} from "@/lib/types";

/** The current term. Cached for one request, since layouts, pages and actions all ask for it. */
export const getCurrentTerm = cache(async function getCurrentTerm(): Promise<Term | null> {
  const { data } = await db()
    .from("term")
    .select("*")
    .order("is_current", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  return data ? { id: data.term_id, name: data.name, starts_on: data.starts_on, ends_on: data.ends_on, is_current: data.is_current } : null;
});

export async function listTerms(): Promise<Term[]> {
  const { data } = await db().from("term").select("*").order("created_at", { ascending: false });
  return (data ?? []).map((t) => ({ id: t.term_id, name: t.name, starts_on: t.starts_on, ends_on: t.ends_on, is_current: t.is_current }));
}

/** Coordinator record for a program (the first one, if several exist). */
export async function coordinatorForProgram(programId: string | null) {
  if (!programId) return null;
  const { data } = await db().from("practicum_coordinator").select("coordinator_id, user_id").eq("program_id", programId).limit(1).maybeSingle();
  return data as { coordinator_id: string; user_id: string } | null;
}

/** The student's placement record for the current term, created on first use. */
export async function ensureCurrentPlacement(student: Profile): Promise<Placement | null> {
  if (!student.student_id) return null;
  const term = await getCurrentTerm();
  if (!term) return null;
  const { data: existing } = await db().from("placement").select("placement_id").eq("student_id", student.student_id).eq("term_id", term.id).maybeSingle();
  if (existing) return getPlacement(existing.placement_id);
  // A finished student (DUR-24) keeps their latest Completed record instead of getting a new one.
  const { data: finished } = await db()
    .from("placement")
    .select("placement_id")
    .eq("student_id", student.student_id)
    .eq("status", "completed")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (finished) return getPlacement(finished.placement_id);

  const program = await getProgram(student.program_id);
  const coordinator = await coordinatorForProgram(student.program_id);
  const { data } = await db()
    .from("placement")
    .insert({
      student_id: student.student_id,
      term_id: term.id,
      status: "pending",
      required_hours: program?.required_hours ?? null,
      coordinator_id: coordinator?.coordinator_id ?? null,
    })
    .select("placement_id")
    .single();
  return data ? getPlacement(data.placement_id) : null;
}

/**
 * Gives every active student a placement record for a term, so the coordinator
 * sees them (and can assign advisers) before they sign in. Finished students (a Completed
 * placement in any term, DUR-24) are skipped. Returns how many were created and how many skipped as finished.
 */
export async function ensurePlacementsForTerm(termId: string): Promise<{ created: number; finished: number }> {
  const [{ data: students }, { data: existing }, { data: users }, { data: programs }, { data: coordinators }, { data: completed }] = await Promise.all([
    db().from("student").select("student_id, user_id, program_id"),
    db().from("placement").select("student_id").eq("term_id", termId),
    db().from("users").select("user_id").eq("role", "student").eq("status", "active"),
    db().from("program").select("program_id, required_hours"),
    db().from("practicum_coordinator").select("coordinator_id, program_id"),
    db().from("placement").select("student_id, status").eq("status", "completed"),
  ]);
  const active = new Set((users ?? []).map((u) => u.user_id as string));
  const has = new Set((existing ?? []).map((p) => p.student_id as string));
  const finished = finishedStudentIds((completed ?? []) as { student_id: string; status: string }[]);
  const all = (students ?? []) as { student_id: string; user_id: string; program_id: string }[];
  const candidates = studentsNeedingPlacement(all, { active, has, finished: new Set() }).length;
  const hours = new Map((programs ?? []).map((p) => [p.program_id as string, p.required_hours as number | null]));
  const coordinatorOf = new Map<string, string>();
  for (const c of coordinators ?? []) if (!coordinatorOf.has(c.program_id)) coordinatorOf.set(c.program_id, c.coordinator_id);

  const rows = studentsNeedingPlacement(all, { active, has, finished })
    .map((s) => ({
      student_id: s.student_id,
      term_id: termId,
      status: "pending",
      required_hours: hours.get(s.program_id) ?? null,
      coordinator_id: coordinatorOf.get(s.program_id) ?? null,
    }));
  const result = { created: rows.length, finished: candidates - rows.length };
  if (!rows.length) return result;
  // ignoreDuplicates: a student who signs in at the same moment already got their row.
  const { error } = await db().from("placement").upsert(rows, { onConflict: "student_id,term_id", ignoreDuplicates: true });
  if (error) throw new Error(`Could not create practicum records: ${error.message}`);
  return result;
}

// The document rules live in lib/requirements.ts (no database), re-exported here for existing imports.
export { stagesForProgram, missingRequirements, type RequirementState } from "@/lib/requirements";

/** scan: the optional scanned copy attached to a ticked manual step (PRE-3), opened at /api/files/<id>. */
export type StepState = Stage & { done: boolean; manual: boolean; doneAt: string | null; scan: { id: string; name: string } | null };

export type PlacementBundle = {
  placement: Placement;
  student: Profile;
  program: Program | null;
  term: Term | null;
  company: Company | null;
  adviser: Profile | null;
  supervisor: Profile | null;
  coordinatorUserId: string | null;
  endorsements: Endorsement[];
  requirements: RequirementState[];
  steps: StepState[];
  timeRecords: TimeRecord[];
  journals: Journal[];
  visits: Visit[];
  evaluations: Evaluation[];
  /** Approved hours: the only hours that count toward the requirement. */
  hours: number;
  /** Logged hours still waiting for the supervisor. */
  pendingHours: number;
};

export async function loadPlacementBundle(placementId: string): Promise<PlacementBundle | null> {
  const placement = await getPlacement(placementId);
  if (!placement) return null;

  const [students, advisers, reps, termRow, company, endorsements, stages, subs, dtr, journals, visits, evaluations, coordinator] = await Promise.all([
    profilesByEntity("student", [placement.student_id]),
    profilesByEntity("faculty", [placement.adviser_id]),
    profilesByEntity("hte", [placement.supervisor_id]),
    placement.term_id ? db().from("term").select("*").eq("term_id", placement.term_id).maybeSingle() : Promise.resolve({ data: null }),
    getCompany(placement.company_id),
    listEndorsements([placement.id]),
    listStages(),
    db().from("student_stage_submission").select("*").eq("placement_id", placement.id).order("version", { ascending: false }),
    db().from("dtr").select("*").eq("placement_id", placement.id).order("date", { ascending: false }),
    db().from("daily_journal").select("*").eq("placement_id", placement.id).order("week_date", { ascending: false }),
    db().from("progress_report").select("*").eq("placement_id", placement.id).order("visit_date", { ascending: false }),
    listEvaluations([placement.id]),
    placement.coordinator_id
      ? db().from("practicum_coordinator").select("user_id").eq("coordinator_id", placement.coordinator_id).maybeSingle()
      : Promise.resolve({ data: null }),
  ]);

  const student = students.get(placement.student_id);
  if (!student) return null;
  const program = await getProgram(student.program_id);
  const submissions = (subs.data ?? []).map(mapSubmission);
  const applicable = stagesForProgram(stages, student.program_id);
  const requirements = requirementStates(stages, submissions, student.program_id);

  const timeRecords = (dtr.data ?? []).map(mapTimeRecord);
  const t = termRow.data;
  const bundle: PlacementBundle = {
    placement,
    student,
    program,
    term: t ? { id: t.term_id, name: t.name, starts_on: t.starts_on, ends_on: t.ends_on, is_current: t.is_current } : null,
    company,
    adviser: placement.adviser_id ? advisers.get(placement.adviser_id) ?? null : null,
    supervisor: placement.supervisor_id ? reps.get(placement.supervisor_id) ?? null : null,
    coordinatorUserId: (coordinator.data as { user_id: string } | null)?.user_id ?? null,
    endorsements,
    requirements,
    steps: [],
    timeRecords,
    journals: (journals.data ?? []).map(mapJournal),
    visits: (visits.data ?? []).map(mapVisit),
    evaluations,
    hours: timeRecords.filter((r) => r.status === "approved").reduce((sum, r) => sum + r.hours, 0),
    pendingHours: timeRecords.filter((r) => r.status === "pending").reduce((sum, r) => sum + r.hours, 0),
  };

  bundle.steps = applicable.map((stage) => {
    const latest = submissions.find((s) => s.stage_id === stage.id) ?? null;
    if (stage.requires_file) {
      const done = latest?.status === "approved";
      return { ...stage, done, manual: false, doneAt: done ? latest!.reviewed_at : null, scan: null };
    }
    const manual = latest?.status === "approved";
    const auto = stage.auto_key ? autoDone(stage.auto_key, bundle) : false;
    const scan = manual && latest!.file_path ? { id: latest!.id, name: latest!.file_name ?? "scan" } : null;
    return { ...stage, done: manual || auto, manual, doneAt: manual ? latest!.reviewed_at : null, scan };
  });

  return bundle;
}

/** Steps with an auto_key are ticked from the records themselves. */
function autoDone(key: string, b: PlacementBundle): boolean {
  if (key.startsWith("requirement:")) {
    const code = key.slice("requirement:".length);
    return b.requirements.some((r) => r.requirement.code === code && r.latest?.status === "approved");
  }
  if (key.startsWith("phase_requirements:")) {
    const phase = key.slice("phase_requirements:".length);
    const list = b.requirements.filter((r) => r.requirement.phase === phase);
    return list.length > 0 && list.every((r) => r.latest?.status === "approved");
  }
  switch (key) {
    case "endorsement_issued":
      return b.endorsements.some((e) => e.status === "issued" || e.status === "accepted");
    case "acceptance_confirmed":
      return Boolean(b.placement.acceptance_confirmed_at) || b.endorsements.some((e) => e.status === "accepted");
    case "adviser_assigned":
      return Boolean(b.placement.adviser_id);
    case "weekly_reports":
      return b.journals.some((r) => r.status === "acknowledged");
    case "visit_logged":
      return b.visits.length > 0;
    case "performance_evaluated":
      return b.evaluations.some((e) => e.kind === "performance");
    case "host_evaluated":
      return b.evaluations.some((e) => e.kind === "host");
    case "adviser_evaluated":
      return Boolean(b.placement.adviser_eval);
    case "grade_encoded":
      return Boolean(b.placement.final_grade);
    case "presentation_scored":
      return b.placement.presentation_score !== null;
    case "hours_completed":
      return b.placement.required_hours !== null && b.hours >= b.placement.required_hours;
    default:
      return false;
  }
}

export const AUTO_KEYS: { key: string; label: string }[] = [
  { key: "", label: "Manual (ticked by the coordinator)" },
  { key: "endorsement_issued", label: "An endorsement letter is issued" },
  { key: "acceptance_confirmed", label: "The HTE acceptance is confirmed" },
  { key: "adviser_assigned", label: "A practicum adviser is assigned" },
  { key: "phase_requirements:pre", label: "All pre-practicum documents approved" },
  { key: "phase_requirements:deployment", label: "All deployment documents approved" },
  { key: "phase_requirements:evaluation", label: "All completion documents approved" },
  { key: "weekly_reports", label: "A weekly journal is acknowledged" },
  { key: "visit_logged", label: "An adviser visit is logged" },
  { key: "performance_evaluated", label: "The company supervisor submits the performance evaluation" },
  { key: "host_evaluated", label: "The student submits the host evaluation" },
  { key: "hours_completed", label: "Required hours are reached" },
  { key: "presentation_scored", label: "The presentation is scored" },
  { key: "adviser_evaluated", label: "The adviser submits P/F/C" },
  { key: "grade_encoded", label: "The final grade is encoded" },
];

// Phase locks moved to lib/phases.ts (stepLocks): the whole phase, ticks included, waits for the one before (aike 2026-12-12).

export function hoursPercent(hours: number, required: number | null) {
  if (!required) return null;
  return Math.min(100, Math.round((hours / required) * 100));
}

/**
 * Approved DTR hours per placement, for list views, exports and eligibility.
 * Pending and rejected days don't count until the company supervisor approves them.
 */
export async function hoursByPlacement(placementIds: string[]) {
  const totals = new Map<string, number>();
  if (!placementIds.length) return totals;
  const { data } = await db().from("dtr").select("placement_id, hours").in("placement_id", placementIds).eq("status", "approved");
  for (const row of data ?? []) totals.set(row.placement_id, (totals.get(row.placement_id) ?? 0) + Number(row.hours ?? 0));
  return totals;
}

/** users.user_id of the people responsible for a program: its coordinators plus every admin. */
export async function staffUserIdsFor(programId: string | null) {
  const [{ data: coordinators }, { data: admins }] = await Promise.all([
    programId ? db().from("practicum_coordinator").select("user_id").eq("program_id", programId) : Promise.resolve({ data: [] }),
    db().from("users").select("user_id").eq("role", "admin").eq("status", "active"),
  ]);
  return [...(coordinators ?? []), ...(admins ?? [])].map((r: { user_id: string }) => r.user_id);
}

/** users.user_id of who a notice about one program's student reaches: the program's coordinators, or every admin when it has none (rule in lib/receivers.ts; aike 2026-12-14, walks D1, D2/D4/D6). */
export async function programNoticeReceivers(programId: string | null) {
  const [{ data: coordinators }, { data: admins }] = await Promise.all([
    programId ? db().from("practicum_coordinator").select("user_id").eq("program_id", programId) : Promise.resolve({ data: [] }),
    db().from("users").select("user_id").eq("role", "admin").eq("status", "active"),
  ]);
  const ids = (rows: { user_id: string }[] | null) => (rows ?? []).map((r) => r.user_id);
  return requestReceivers(ids(coordinators), ids(admins));
}

export { getProfile };
