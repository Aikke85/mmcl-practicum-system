// Profile page for staff and company supervisors (DUR-16). Pure helpers, unit-tested in tests/profile.test.ts.

/** At most 40 characters: digits, spaces and + ( ) - only. */
const CONTACT_PATTERN = /^[0-9+()\-\s]{1,40}$/;

/**
 * Cleans a contact number typed on the profile page.
 * Returns the trimmed number, null for an empty field (clears it), or "invalid".
 */
export function normalizeContactNumber(raw: string | null | undefined): string | null | "invalid" {
  const value = (raw ?? "").trim().replace(/\s+/g, " ");
  if (!value) return null;
  if (!CONTACT_PATTERN.test(value) || !/[0-9]/.test(value)) return "invalid";
  return value;
}

type AccountInput = {
  role: string;
  roleLabel: string;
  full_name: string;
  email: string;
  position: string | null;
  programName: string | null;
  companyName: string | null;
};

/** The read-only "Your account" rows, per role. */
export function accountFacts(p: AccountInput): [string, string][] {
  const rows: [string, string][] = [
    ["Name", p.full_name],
    ["Email", p.email],
    ["Role", p.roleLabel],
  ];
  if (p.role === "faculty" || p.role === "coordinator") rows.push(["Program", p.programName ?? "Not recorded"]);
  else if (p.role === "admin" || p.role === "ospge") rows.push(["Program", "Every program"]);
  else if (p.role === "hte") {
    rows.push(["Company", p.companyName ?? "Not recorded"]);
    rows.push(["Position", p.position ?? "Not recorded"]);
  }
  return rows;
}
