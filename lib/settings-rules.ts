// Checks on the admin's Settings forms (admin hand walk 2026-12-10, findings Ad1 to Ad6;
// docs/changes/2026-12-10-admin-hand-walk.md). Plain functions with no imports, so the unit tests can load them.

/** Codes and names compare without case and extra spaces: " bsit " is "BSIT". */
export function sameText(a: string, b: string) {
  const norm = (s: string) => s.trim().replace(/\s+/g, " ").toLowerCase();
  return norm(a) === norm(b);
}

/** Ad1, Ad2, Ad5: true when another row (not the one being edited) already uses this code or name. */
export function taken(value: string, rows: { id: string; value: string }[], editingId?: string | null) {
  return rows.some((r) => r.id !== editingId && sameText(r.value, value));
}

/**
 * Ad3, Ad4: a whole number inside a range, or blank when allowed. The upper limits only keep the
 * number inside what the database can store; they are not practicum rules (CLAUDE.md section 6).
 * Returns the problem, or null when fine.
 */
export function wholeNumberProblem(n: number | null, label: string, min: number, max: number, blankAllowed = true): string | null {
  if (n === null) return blankAllowed ? null : `${label} is required.`;
  if (!Number.isInteger(n) || n < min || n > max) return `${label} must be a whole number from ${min} to ${max}.`;
  return null;
}

/** Ad3: a term that ends before it starts. Dates are YYYY-MM-DD, so they compare as text. */
export function termDatesProblem(startsOn: string | null, endsOn: string | null): string | null {
  if (startsOn && endsOn && endsOn < startsOn) return "The term must end on or after the day it starts.";
  return null;
}
