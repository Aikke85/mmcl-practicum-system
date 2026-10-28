import { db } from "@/lib/db";
import { IntegrityError, openText } from "@/lib/crypto";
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

export type Recommendation = {
  company: Company;
  match: number | null; // percent, null when the company documents no requirements
  meetsAll: boolean;
  gaps: { cluster: string; required: number; actual: number }[];
};

/**
 * Rule-based, non-AI alignment: for every cluster a company documents, the
 * student's level is compared with the required minimum. The match is the
 * average of min(actual / required, 1). Companies the student fully meets
 * rank first, then by match. Only companies with an active MOA are listed.
 */
export function recommend(scores: Record<string, number>, companies: Company[]): Recommendation[] {
  return companies
    .filter((c) => c.moa_status === "active")
    .map((company) => ({ company, ...alignment(scores, company.competency_requirements) }))
    .sort(
      (a, b) =>
        Number(b.meetsAll) - Number(a.meetsAll) || (b.match ?? -1) - (a.match ?? -1) || a.company.name.localeCompare(b.company.name),
    );
}

/** Match of a skill profile against one set of documented requirements ({"<cluster>": <min level>}). */
export function alignment(scores: Record<string, number>, requirements: Record<string, number> | null | undefined): Omit<Recommendation, "company"> {
  const entries = Object.entries(requirements ?? {}).filter(([, v]) => Number(v) > 0);
  if (!entries.length) return { match: null, meetsAll: false, gaps: [] };
  const gaps: Recommendation["gaps"] = [];
  let total = 0;
  for (const [cluster, required] of entries) {
    const actual = scores[cluster] ?? 0;
    total += Math.min(actual / Number(required), 1);
    if (actual < Number(required)) gaps.push({ cluster, required: Number(required), actual });
  }
  return { match: Math.round((total / entries.length) * 100), meetsAll: gaps.length === 0, gaps };
}
