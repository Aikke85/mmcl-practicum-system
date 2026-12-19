// Student practicum list (CSV) upload: parsing and the preview's checks. No database access here,
// so every rule is unit tested (tests/student-list.test.ts). Saving lives in app/coordinator/actions.ts.

export const LIST_COLUMNS = ["student_number", "school_email", "first_name", "last_name", "program_code", "year_level", "section"] as const;
export const REQUIRED_COLUMNS = ["student_number", "school_email", "first_name", "last_name", "program_code"] as const;
export const MAX_LIST_ROWS = 500;

export const TEMPLATE_CSV = `${LIST_COLUMNS.join(",")}\n2099-999999,2099jdelacruz@live.mcl.edu.ph,Juan,Dela Cruz,BSIT,4,BSIT-4A\n`;

export type ListRow = Record<(typeof LIST_COLUMNS)[number], string> & { line: number };

/** Splits CSV text into rows of cells. Handles quotes ("a, b"), doubled quotes and CRLF. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  const src = text.replace(/^﻿/, "");
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"' && src[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"' && cell === "") quoted = true;
    else if (ch === ",") {
      row.push(cell);
      cell = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && src[i + 1] === "\n") i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else cell += ch;
  }
  if (cell !== "" || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c.trim() !== ""));
}

/** Rows keyed by column name. Returns an error when a required column is missing. */
export function readList(text: string): { rows: ListRow[]; error: string | null } {
  const table = parseCsv(text);
  if (!table.length) return { rows: [], error: "The file is empty." };
  const header = table[0].map((h) => h.trim().toLowerCase().replace(/\s+/g, "_"));
  const missing = REQUIRED_COLUMNS.filter((c) => !header.includes(c));
  if (missing.length) return { rows: [], error: `The first line must name the columns. Missing: ${missing.join(", ")}. Use the template.` };
  if (table.length - 1 > MAX_LIST_ROWS) return { rows: [], error: `Upload up to ${MAX_LIST_ROWS} students at a time.` };
  const rows = table.slice(1).map((cells, i) => {
    const row = { line: i + 2 } as ListRow;
    for (const col of LIST_COLUMNS) {
      const at = header.indexOf(col);
      row[col] = at >= 0 ? (cells[at] ?? "").trim() : "";
    }
    row.school_email = row.school_email.toLowerCase();
    return row;
  });
  return { rows, error: null };
}

export type ExistingStudent = {
  user_id: string;
  student_id: string;
  email: string;
  student_number: string;
  name: string;
  program_id: string | null;
  year_level: number | null;
  /** On the list for the chosen term (and not removed). */
  listed: boolean;
};

export type ListContext = {
  /** Programs by code (upper case) → id. */
  programs: Map<string, string>;
  /** The coordinator's own program, or null for an admin (any program). */
  ownProgramId: string | null;
  /** Section names (lower case) per program id, for the chosen term. */
  sections: Map<string, Set<string>>;
  studentsByEmail: Map<string, ExistingStudent>;
  studentsByNumber: Map<string, ExistingStudent>;
  /** Emails used by accounts that are not students. */
  otherRoleEmails: Set<string>;
  schoolDomains: string[];
};

export type Verdict = "new" | "updated" | "unchanged" | "duplicate" | "invalid";
export type CheckedRow = { line: number; row: ListRow; verdict: Verdict; reason: string; existing?: ExistingStudent; programId?: string; name: string; yearLevel: number | null };

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** The preview: each row's verdict, with a reason for anything that is not plainly new. */
export function checkList(rows: ListRow[], ctx: ListContext): CheckedRow[] {
  const seenEmail = new Map<string, number>();
  const seenNumber = new Map<string, number>();
  return rows.map((row) => {
    const name = `${row.first_name} ${row.last_name}`.replace(/\s+/g, " ").trim();
    const base = { line: row.line, row, name, yearLevel: null as number | null };
    const invalid = (reason: string): CheckedRow => ({ ...base, verdict: "invalid", reason });

    const missing = REQUIRED_COLUMNS.filter((c) => !row[c]);
    if (missing.length) return invalid(`Missing ${missing.join(", ")}`);
    if (!EMAIL.test(row.school_email)) return invalid("Not an email address");
    if (!ctx.schoolDomains.includes(row.school_email.split("@")[1])) return invalid(`Not a school email (must end with @${ctx.schoolDomains.join(" or @")})`);
    if (row.school_email.length > 200) return invalid("Email is longer than 200 characters");
    if (row.student_number.length > 40) return invalid("Student number is longer than 40 characters");
    if (name.length > 150) return invalid("Name is longer than 150 characters");
    const programId = ctx.programs.get(row.program_code.toUpperCase());
    if (!programId) return invalid(`No program with code "${row.program_code}"`);
    if (ctx.ownProgramId && programId !== ctx.ownProgramId) return invalid("Not your program");
    let yearLevel: number | null = null;
    if (row.year_level) {
      yearLevel = Number(row.year_level);
      if (!Number.isInteger(yearLevel) || yearLevel < 1 || yearLevel > 6) return invalid("Year level must be a whole number from 1 to 6");
    }
    if (row.section && !ctx.sections.get(programId)?.has(row.section.toLowerCase())) return invalid(`No section "${row.section}" in ${row.program_code.toUpperCase()} this term (add it on the Sections page)`);

    const dupLine = seenEmail.get(row.school_email) ?? seenNumber.get(row.student_number);
    if (dupLine) return { ...base, verdict: "duplicate", reason: `Same student as line ${dupLine}; only the first is used`, yearLevel };
    seenEmail.set(row.school_email, row.line);
    seenNumber.set(row.student_number, row.line);

    if (ctx.otherRoleEmails.has(row.school_email)) return invalid("This email belongs to a staff or supervisor account");
    const byEmail = ctx.studentsByEmail.get(row.school_email);
    const byNumber = ctx.studentsByNumber.get(row.student_number);
    if (byNumber && byNumber.email !== row.school_email) return invalid(`Student number already belongs to ${byNumber.email}`);
    if (!byEmail) return { ...base, verdict: "new", reason: "", programId, yearLevel };
    if (byEmail.student_number !== row.student_number) return invalid(`This email already has student number ${byEmail.student_number}`);
    if (byEmail.program_id && byEmail.program_id !== programId) return invalid("This student is registered in another program");

    const changes: string[] = [];
    if (byEmail.name !== name) changes.push(`name "${byEmail.name}" → "${name}"`);
    if (yearLevel !== null && byEmail.year_level !== yearLevel) changes.push(`year level ${byEmail.year_level ?? "none"} → ${yearLevel}`);
    if (!byEmail.listed) changes.push("added to this term's list");
    if (!changes.length) return { ...base, verdict: "unchanged", reason: "Already on the list with these details", existing: byEmail, programId, yearLevel };
    return { ...base, verdict: "updated", reason: changes.join("; "), existing: byEmail, programId, yearLevel };
  });
}

export function countVerdicts(rows: CheckedRow[]) {
  const counts: Record<Verdict, number> = { new: 0, updated: 0, unchanged: 0, duplicate: 0, invalid: 0 };
  for (const r of rows) counts[r.verdict] += 1;
  return counts;
}
