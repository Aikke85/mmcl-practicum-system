// Which students get a practicum record in a term (DUR-24). No database calls, so it is unit tested.
// "Finished" = a placement in any term with status Completed (aike, 2026-12-07). Not completed and
// Withdrawn students still get a new record, so they can retake.

export function finishedStudentIds(placements: { student_id: string; status: string }[]): Set<string> {
  return new Set(placements.filter((p) => p.status === "completed").map((p) => p.student_id));
}

/** Active students with no record in the term yet and not finished. */
export function studentsNeedingPlacement<S extends { student_id: string; user_id: string }>(
  students: S[],
  { active, has, finished }: { active: Set<string>; has: Set<string>; finished: Set<string> },
): S[] {
  return students.filter((s) => active.has(s.user_id) && !has.has(s.student_id) && !finished.has(s.student_id));
}
