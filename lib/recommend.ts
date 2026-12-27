import { db } from "@/lib/db";
import { IntegrityError, openText } from "@/lib/crypto";
import { alignment, compareFit, type Alignment } from "@/lib/alignment";
import type { Assessment, Company } from "@/lib/types";

export type AssessmentResult = {
  scores: Record<string, number>; // cluster -> average level 1-5
  answers: Record<string, number>; // item id -> level 1-5
  takenAt: string;
};

export type LatestAssessment =
  | { state: "none" }
  | { state: "tampered"; takenAt: string }
  | { state: "ok"; result: AssessmentResult };

/** The newest skill assessment instrument for a program (skill_assessment.criteria holds the items). */
export async function getAssessmentForProgram(programId: string | null): Promise<Assessment | null> {
  if (!programId) return null;
  const { data } = await db()
    .from("skill_assessment")
    .select("*")
    .eq("program_id", programId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (!data) return null;
  const criteria = (data.criteria ?? {}) as { items?: Assessment["items"]; source?: string };
  return { id: data.assessment_id, program_id: data.program_id, title: data.title, items: criteria.items ?? [], source: criteria.source ?? null };
}

/** Loads the newest result (by student.student_id), verifying its HMAC before decrypting it. */
export async function getLatestAssessment(studentId: string | null): Promise<LatestAssessment> {
  if (!studentId) return { state: "none" };
  const { data } = await db()
    .from("assessment_result")
    .select("result_enc, taken_at")
    .eq("student_id", studentId)
    .order("taken_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (!data?.result_enc) return { state: "none" };
  try {
    return { state: "ok", result: JSON.parse(openText(data.result_enc as string)) as AssessmentResult };
  } catch (error) {
    if (error instanceof IntegrityError) return { state: "tampered", takenAt: data.taken_at as string };
    throw error;
  }
}

/**
 * The top three of a ranked list (aike, 2026-12-13): the only companies labelled, as "Top match 1-3",
 * on both the Skill assessment and the Companies pages. Companies that list no skills are left out.
 */
export function topMatches(recs: Recommendation[]): Recommendation[] {
  return recs.filter((r) => r.match !== null).slice(0, 3);
}

export type AssessmentRetake = { id: string; reason: string; openedBy: string; openedAt: string; usedAt: string | null };

/** Reopens by the coordinator (ASM-5), newest first; the open one, if any, has usedAt null. */
export async function listRetakes(studentId: string | null): Promise<AssessmentRetake[]> {
  if (!studentId) return [];
  const { data } = await db().from("assessment_retake").select("retake_id, reason, opened_by, opened_at, used_at").eq("student_id", studentId).order("opened_at", { ascending: false });
  return ((data ?? []) as { retake_id: string; reason: string; opened_by: string; opened_at: string; used_at: string | null }[]).map((r) => ({
    id: r.retake_id,
    reason: r.reason,
    openedBy: r.opened_by,
    openedAt: r.opened_at,
    usedAt: r.used_at,
  }));
}

/** How many times the student has taken the assessment (every take is kept). */
export async function countTakes(studentId: string | null): Promise<number> {
  if (!studentId) return 0;
  const { count } = await db().from("assessment_result").select("result_id", { count: "exact", head: true }).eq("student_id", studentId);
  return count ?? 0;
}

export { alignment, compareFit, type Alignment } from "@/lib/alignment";

export type Recommendation = { company: Company } & Alignment;

/**
 * Lists companies with an active MOA, best fit first (see compareFit). Uses the
 * rule-based alignment in lib/alignment.ts.
 */
export function recommend(scores: Record<string, number>, companies: Company[]): Recommendation[] {
  return companies
    .filter((c) => c.moa_status === "active")
    .map((company) => ({ company, ...alignment(scores, company.competency_requirements) }))
    .sort((a, b) => compareFit(a, b) || a.company.name.localeCompare(b.company.name));
}
