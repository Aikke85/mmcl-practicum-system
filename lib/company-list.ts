// Partner company list (CSV) upload for the OSPGE (DUR-14): reading and the preview's checks. No database
// access here, so every rule is unit tested (tests/company-list.test.ts). Saving lives in app/companies-actions.ts.
import { parseCsv } from "./student-list.ts";
import { coordinateProblem, slotsProblem } from "./company-rules.ts";
import { emailProblem, isCalendarDate, tooLongProblem } from "./settings-rules.ts";

export const COMPANY_REQUIRED = ["company_name", "nature_of_engagement", "moa_expiry_date"] as const;
/** Optional columns: [column, label, limit]. Limits equal the company form's (components/practicum/CompanyForm.tsx). */
const TEXT_COLUMNS = [
  ["industry", "Industry", 120],
  ["address", "Address", 300],
  ["city", "City", 120],
  ["contact_person", "Contact person", 150],
  ["contact_position", "Contact position", 150],
  ["contact_email", "Contact email", 200],
  ["contact_number", "Contact number", 40],
  ["description", "Description", 2000],
] as const;
type TextColumn = (typeof TEXT_COLUMNS)[number][0];
type Column = (typeof COMPANY_REQUIRED)[number] | TextColumn | "latitude" | "longitude" | "slots" | "skills";
const COMPANY_COLUMNS: Column[] = [...COMPANY_REQUIRED, ...TEXT_COLUMNS.map(([c]) => c), "latitude", "longitude", "slots", "skills"];
export const MAX_COMPANY_ROWS = 500;
export const UPON_TERMINATION = "Upon termination";

export const COMPANY_TEMPLATE_CSV = [
  "company_name,nature_of_engagement,moa_expiry_date,industry,address,city,latitude,longitude,contact_person,contact_position,contact_email,contact_number,slots,skills,description",
  'Sample Software Inc.,Internship,2028-03-14,Software,"1 Sample Street, Barangay Uno",Cabuyao,14.2471,121.1367,Juan Dela Cruz,HR Manager,hr@example.com,0900 000 0000,5,"web, sql",Delete these sample rows before uploading',
  '"Sample Foods, Inc.","Internship, Research",Upon termination,,,,,,,,,,,,',
  "",
].join("\r\n");

export type CompanyRow = Record<Column, string> & { line: number };
/** The company columns a row sets. Only filled cells are here, so a blank cell never erases anything. */
export type CompanyFields = Partial<Record<TextColumn, string>> & { lat?: number; lng?: number; slots?: number; skill_tags?: string[] };
export type MoaRecord = { id: string; status: string; date_signed: string | null; expiry_date: string | null };
export type ExistingCompany = { id: string; name: string; moa: MoaRecord | null; fields: Record<string, unknown> };
export type CompanyVerdict = "new" | "updated" | "unchanged" | "not_internship" | "duplicate" | "invalid";
export type CheckedCompany = {
  line: number;
  name: string;
  nature: string;
  expiry: string;
  verdict: CompanyVerdict;
  reason: string;
  companyId?: string;
  fields?: CompanyFields;
  /** The MOA to write: a new one (id null), or a change to the recorded one. Null when the recorded MOA stays. */
  moa?: { id: string | null; expiry_date: string | null } | null;
};

const squash = (s: string) => s.replace(/\s+/g, " ").trim();
/** Company names compare without case and extra spaces (same rule as sameName in lib/company-rules.ts). */
const nameKey = (s: string) => squash(s).toLowerCase();

/** Rows keyed by column name. Returns an error when a required column is missing. */
export function readCompanyList(text: string): { rows: CompanyRow[]; error: string | null } {
  const table = parseCsv(text);
  if (!table.length) return { rows: [], error: "The file is empty." };
  const header = table[0].map((h) => h.trim().toLowerCase().replace(/\s+/g, "_"));
  const missing = COMPANY_REQUIRED.filter((c) => !header.includes(c));
  if (missing.length) return { rows: [], error: `The first line must name the columns. Missing: ${missing.join(", ")}. Use the template.` };
  if (table.length === 1) return { rows: [], error: "The file has no companies under the column names." };
  if (table.length - 1 > MAX_COMPANY_ROWS) return { rows: [], error: `Upload up to ${MAX_COMPANY_ROWS} companies at a time.` };
  const rows = table.slice(1).map((cells, i) => {
    const row = { line: i + 2 } as CompanyRow;
    for (const col of COMPANY_COLUMNS) {
      const at = header.indexOf(col);
      row[col] = at >= 0 ? (cells[at] ?? "").trim() : "";
    }
    row.company_name = squash(row.company_name);
    return row;
  });
  return { rows, error: null };
}

/** What to do with the recorded MOA. A later recorded date is never replaced by an earlier one from a file. */
function moaStep(recorded: MoaRecord | null, expiry: string | null): { moa: CheckedCompany["moa"]; change?: string; note?: string; problem?: string } {
  const shown = (d: string | null) => d ?? "no expiry";
  if (!recorded) return { moa: { id: null, expiry_date: expiry }, change: `Memorandum of Agreement added (${expiry ? `expires ${expiry}` : "no expiry"})` };
  if (expiry && recorded.date_signed && expiry < recorded.date_signed) return { moa: null, problem: `The expiry date is before the recorded signing date (${recorded.date_signed})` };
  const write = { id: recorded.id, expiry_date: expiry };
  if (recorded.status === "pending") return { moa: write, change: `Agreement pending → active (${shown(expiry)})` };
  if (recorded.expiry_date === expiry) return { moa: null };
  if (recorded.expiry_date && (!expiry || expiry > recorded.expiry_date)) return { moa: write, change: `Agreement expiry ${recorded.expiry_date} → ${shown(expiry)}` };
  return { moa: null, note: `The recorded agreement (${shown(recorded.expiry_date)}) was kept; change it on the Memorandum of Agreement page if the file is right` };
}

/** The preview: each row's verdict, with a reason for anything that is not plainly new. */
export function checkCompanyList(rows: CompanyRow[], existing: ExistingCompany[], today: string): CheckedCompany[] {
  const byName = new Map(existing.map((c) => [nameKey(c.name), c]));
  const seen = new Map<string, number>();
  return rows.map((row) => {
    const base = { line: row.line, name: row.company_name, nature: row.nature_of_engagement, expiry: row.moa_expiry_date };
    const invalid = (reason: string): CheckedCompany => ({ ...base, verdict: "invalid", reason });

    const missing = COMPANY_REQUIRED.filter((c) => !row[c]);
    if (missing.length) return invalid(`Missing ${missing.join(", ")}`);
    if (COMPANY_COLUMNS.some((c) => row[c].includes("\uFFFD"))) return invalid('Some letters are unreadable. In Excel, save the file as "CSV UTF-8"');
    const longField = tooLongProblem([
      ["Company name", row.company_name, 200],
      ...TEXT_COLUMNS.map(([c, label, max]): [string, string, number] => [label, row[c], max]),
      ["Skills", row.skills, 600],
    ]);
    if (longField) return invalid(longField);
    const expiry = row.moa_expiry_date.toLowerCase() === UPON_TERMINATION.toLowerCase() ? null : row.moa_expiry_date;
    if (expiry && !isCalendarDate(expiry)) return invalid(`Write the agreement's expiry date like 2027-03-14, or "${UPON_TERMINATION}". Excel may have changed it`);

    const key = nameKey(row.company_name);
    const dupLine = seen.get(key);
    if (dupLine) return { ...base, verdict: "duplicate", reason: `Same company as line ${dupLine}; only the first is used` };
    seen.set(key, row.line);

    if (!/\binternships?\b/i.test(row.nature_of_engagement)) return { ...base, verdict: "not_internship", reason: "The partnership does not include Internship, so it is not added" };

    const numbers: Record<"latitude" | "longitude" | "slots", number | null> = { latitude: null, longitude: null, slots: null };
    for (const col of ["latitude", "longitude", "slots"] as const) {
      if (!row[col]) continue;
      const n = Number(row[col]);
      if (!Number.isFinite(n)) return invalid(`${col} must be a number`);
      numbers[col] = n;
    }
    const numberProblem = coordinateProblem(numbers.latitude, numbers.longitude) ?? slotsProblem(numbers.slots);
    if (numberProblem) return invalid(numberProblem);
    if (row.contact_email && emailProblem(row.contact_email)) return invalid("Contact email is not an email address");

    const fields: CompanyFields = {};
    for (const [c] of TEXT_COLUMNS) if (row[c]) fields[c] = row[c];
    if (numbers.latitude !== null && numbers.longitude !== null) {
      fields.lat = numbers.latitude;
      fields.lng = numbers.longitude;
    }
    if (numbers.slots !== null) fields.slots = numbers.slots;
    const skills = new Map<string, string>();
    for (const s of row.skills.split(",")) {
      const tag = s.trim().slice(0, 40);
      if (tag && !skills.has(tag.toLowerCase())) skills.set(tag.toLowerCase(), tag);
    }
    if (skills.size) fields.skill_tags = Array.from(skills.values()).slice(0, 20);

    const expired = expiry && expiry < today ? "The Memorandum of Agreement has expired, so students will not see this company" : "";
    const found = byName.get(key);
    if (!found) return { ...base, verdict: "new", reason: expired, fields, moa: { id: null, expiry_date: expiry } };

    const step = moaStep(found.moa, expiry);
    if (step.problem) return invalid(step.problem);
    const changed = Object.fromEntries(Object.entries(fields).filter(([k, v]) => JSON.stringify(found.fields[k] ?? null) !== JSON.stringify(v))) as CompanyFields;
    const labels: Record<string, string> = { lat: "latitude", lng: "longitude", skill_tags: "skills" };
    const changes = Object.keys(changed).map((k) => labels[k] ?? k.replace(/_/g, " "));
    const reason = [changes.length ? `Changes ${changes.join(", ")}` : "", step.change ?? "", step.note ?? "", step.moa ? expired : ""].filter(Boolean).join("; ");
    if (!changes.length && !step.moa) return { ...base, verdict: "unchanged", reason: reason || "Already recorded with these details", companyId: found.id };
    return { ...base, verdict: "updated", reason, companyId: found.id, fields: changed, moa: step.moa };
  });
}

export function countCompanies(rows: CheckedCompany[]) {
  const counts: Record<CompanyVerdict, number> = { new: 0, updated: 0, unchanged: 0, not_internship: 0, duplicate: 0, invalid: 0 };
  for (const r of rows) counts[r.verdict] += 1;
  return counts;
}
