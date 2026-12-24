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

/**
 * Coordinator walk 2026-12-11: the browser stops these fields at a length; the server says the same in
 * plain words when that check is skipped. Returns the first problem, or null.
 */
export function tooLongProblem(fields: [label: string, value: string | null | undefined, max: number][]): string | null {
  for (const [label, value, max] of fields) if ((value ?? "").length > max) return `${label} must be ${max.toLocaleString("en-US")} characters or fewer.`;
  return null;
}

/** A real calendar day as YYYY-MM-DD (2026-02-31 is not). */
export function isCalendarDate(s: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

/** A date and time from a datetime-local field (YYYY-MM-DDTHH:MM), with a real day and time. */
export function isDateTimeLocal(s: string) {
  const m = s.match(/^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})(:\d{2}(\.\d+)?)?$/);
  return Boolean(m && isCalendarDate(m[1]) && Number(m[2]) < 24 && Number(m[3]) < 60);
}

/** Coordinator walk C1: a plain check before the sign-in service sees the address (it answered "invalid format"). */
export function emailProblem(email: string): string | null {
  return /^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(email) ? null : "Enter an email address like name@live.mcl.edu.ph.";
}

/**
 * Settings text fields and their server-side limits, equal to each form field's maxLength in
 * app/coordinator/settings/page.tsx (MF1, 2026-12-14; owner rule CLAUDE.md 16: server limits match the form).
 * [form field name, label in the message, limit]
 */
export const SETTINGS_FIELDS = {
  department: [["code", "Department code", 20], ["name", "Department name", 200]],
  program: [
    ["code", "Program code", 20], ["name", "Program name", 200], ["hours_source", "Source of the required hours", 300],
    ["max_preferred_hte_source", "Source of the request limit", 300], ["phase_lock_source", "Source of the phase lock", 300],
  ],
  term: [["name", "Term name", 80]],
  stage: [
    ["title", "Title", 200], ["code", "Code", 40], ["responsible", "Responsible", 150], ["description", "Description", 500],
    ["source", "Source", 300], ["verification", "Verification", 200],
  ],
  criterion: [["section", "The section", 120], ["label", "The criterion", 300], ["source", "Source", 300]],
  assessment: [["title", "Assessment title", 200], ["items", "Assessment items", 8000], ["source", "Source of the items", 300]],
} as const satisfies Record<string, readonly (readonly [string, string, number])[]>;

/** The first Settings field of this form that is over its limit, as a message; null when all fit. */
export function settingsTooLong(kind: keyof typeof SETTINGS_FIELDS, value: (field: string) => string | null | undefined): string | null {
  return tooLongProblem(SETTINGS_FIELDS[kind].map(([name, label, max]) => [label, value(name), max]));
}
