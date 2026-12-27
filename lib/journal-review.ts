/**
 * Whether a weekly journal is waiting for the adviser (working decision A3, 2026-11-06): when the
 * student has a company supervisor, the supervisor approves the week first. A week the supervisor
 * rejected is back with the student. Used by the adviser dashboard count and the student page's
 * to-do list, so both agree (adviser walkthrough finding A2, 2026-12-09).
 */
export function adviserCanReview(journal: { status: string; rep_status: string }, hasSupervisor: boolean): boolean {
  if (journal.status !== "submitted" || journal.rep_status === "rejected") return false;
  return !hasSupervisor || journal.rep_status === "approved";
}
