// The final-grade rules, shared by the single-student form (encodeGrade) and the class grade sheet
// (saveGradeSheet), so both refuse and allow exactly the same things. Pure: no database.

/** The grading scale is not confirmed (matrix E-2), so the grade stays free text with this cap. */
export const MAX_GRADE = 20;
export const MAX_GRADE_NOTES = 1000;

export type GradeRefusal = "too_long" | "locked" | "not_coordinator";

export type GradeDecision =
  | { kind: "unchanged" }
  | { kind: "set"; grade: string; notes: string | null; isNewGrade: boolean }
  /** `hadGrade`: a grade was removed (the student is told), not only notes on an empty grade. */
  | { kind: "clear"; hadGrade: boolean }
  | { kind: "refused"; reason: GradeRefusal; message: string };

/**
 * What saving a grade would do.
 * - Length: over MAX_GRADE / MAX_GRADE_NOTES is refused (the browser caps it too, a forged request may not).
 * - Owner decision C2 (2026-11-16): a grade can be set or changed only when every required document
 *   is approved. Clearing a grade is always allowed.
 * - Only the program's practicum coordinator (a coordinator account with a coordinator record) encodes it.
 * The checks run in this order, matching encodeGrade before the refactor.
 */
export function decideGrade(input: {
  current: { grade: string | null; notes: string | null };
  next: { grade: string | null; notes: string | null };
  missing: string[];
  canEncode: boolean;
}): GradeDecision {
  const grade = input.next.grade?.trim() || null;
  const notes = input.next.notes?.trim() || null;
  if ((grade?.length ?? 0) > MAX_GRADE) return refuse("too_long", `The final grade can be at most ${MAX_GRADE} characters.`);
  if ((notes?.length ?? 0) > MAX_GRADE_NOTES) return refuse("too_long", `Grade notes can be at most ${MAX_GRADE_NOTES} characters.`);

  const changed = grade !== input.current.grade || notes !== input.current.notes;
  if (!changed) return { kind: "unchanged" };
  if (grade && input.missing.length) {
    return refuse("locked", `The final grade stays locked until every requirement is approved. Still missing: ${input.missing.join(", ")}.`);
  }
  if (!input.canEncode) return refuse("not_coordinator", "Only the program's practicum coordinator can encode the final grade.");
  return grade ? { kind: "set", grade, notes, isNewGrade: grade !== input.current.grade } : { kind: "clear", hadGrade: input.current.grade !== null };
}

function refuse(reason: GradeRefusal, message: string): GradeDecision {
  return { kind: "refused", reason, message };
}
