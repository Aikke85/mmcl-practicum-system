// Which documents a student must upload and which are still missing. Pure (no database), so the
// student's Requirements page, the grade lock and the coordinator's Students sheet share one rule.
import type { Stage, Submission } from "@/lib/types";

/** Stages that apply to a program: shared ones plus program-specific ones, in phase order. */
export function stagesForProgram(stages: Stage[], programId: string | null) {
  const order = ["pre", "deployment", "monitoring", "evaluation"];
  return stages
    .filter((s) => s.active && (s.program_id === null || s.program_id === programId))
    .sort((a, b) => order.indexOf(a.phase) - order.indexOf(b.phase) || a.sort - b.sort);
}

export type RequirementState = {
  requirement: Stage;
  latest: Submission | null;
  history: Submission[];
};

/** The required documents (stages with a file) for a program, each with its submissions, newest version first. */
export function requirementStates(stages: Stage[], submissions: Submission[], programId: string | null): RequirementState[] {
  const sorted = [...submissions].sort((a, b) => b.version - a.version);
  return stagesForProgram(stages, programId)
    .filter((s) => s.requires_file)
    .map((requirement) => {
      const history = sorted.filter((s) => s.stage_id === requirement.id);
      return { requirement, history, latest: history[0] ?? null };
    });
}

/**
 * Required documents (the same list the student's Requirements page shows) whose latest
 * submission is not approved yet. The final grade stays locked while any are missing
 * (owner decision C2, 2026-11-16).
 */
export function missingRequirements(requirements: RequirementState[]): Stage[] {
  return requirements.filter((r) => r.latest?.status !== "approved").map((r) => r.requirement);
}

/** Counts for a list view: how many required documents, how many approved, and which are missing. */
export function documentProgress(requirements: RequirementState[]) {
  const missing = missingRequirements(requirements);
  return { required: requirements.length, approved: requirements.length - missing.length, missing };
}
