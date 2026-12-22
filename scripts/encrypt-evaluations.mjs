// Converts grades and evaluations saved as plain text into Encrypt-then-MAC tokens (SEC-1).
// Plan: docs/superpowers/plans/2026-12-20-encrypt-grades-evaluations.md
//
//   npm run encrypt-evaluations            -> DRY RUN (default): counts what it would convert. Read-only.
//   npm run encrypt-evaluations -- --apply -> seals each row, reads it back, and only then clears the old columns.
//                                             Refuses unless today's backup exists (npm run backup).
//
// Safe to run again: converted rows are skipped, and a run that stopped halfway is finished.
// Run --apply only after the code that reads the sealed columns is live. Prints no grades.
import { createClient } from "@supabase/supabase-js";
import fs from "node:fs";
import path from "node:path";
import { isDeepStrictEqual } from "node:util";
import { openText } from "../lib/crypto.ts";
import { openRecord, sealRecord } from "../lib/sealed.ts";
import { todayManila } from "../lib/time.ts";

const APPLY = process.argv.includes("--apply");
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SECRET_KEY. Run it with: npm run encrypt-evaluations");
  process.exit(1);
}
if (APPLY) {
  const backupRoot = process.env.BACKUP_DIR ?? path.resolve(import.meta.dirname, "..", "..", "backups");
  if (!fs.existsSync(path.join(backupRoot, todayManila(), "manifest.json"))) {
    console.error("No backup for today. Run `npm run backup` first.");
    process.exit(1);
  }
}
const sb = createClient(url, key, { auth: { persistSession: false } });
const must = (res, what) => {
  if (res.error) throw new Error(`${what}: ${res.error.message}`);
  return res.data;
};

// These keys must be the live site's: rows sealed with other keys would show "Integrity check failed" there.
// On 2026-12-20 one PC's .env.local had keys that opened nothing in the database.
const known = must(await sb.from("assessment_result").select("result_enc").not("result_enc", "is", null).order("taken_at", { ascending: false }).limit(1), "read a sealed record");
try {
  if (!known.length) throw new Error("none");
  openText(known[0].result_enc);
} catch {
  console.error("Refused: ENCRYPTION_KEY and HMAC_KEY in .env.local can't open what the site already saved (or there is nothing to test them on). Use the live site's keys.");
  process.exit(1);
}

const GROUPS = [
  { table: "final_grade", id: "grade_id", enc: "grade_enc", plain: ["letter_grade", "notes"], value: (r) => ({ grade: r.letter_grade, notes: r.notes }) },
  {
    table: "placement",
    id: "placement_id",
    enc: "presentation_enc",
    plain: ["presentation_score", "presentation_comments"],
    value: (r) => ({ score: r.presentation_score === null ? null : Number(r.presentation_score), comments: r.presentation_comments }),
  },
  { table: "placement", id: "placement_id", enc: "adviser_eval_enc", plain: ["adviser_eval", "adviser_eval_notes"], value: (r) => ({ result: r.adviser_eval, notes: r.adviser_eval_notes }) },
  {
    table: "performance_evaluation",
    id: "eval_id",
    enc: "result_enc",
    plain: ["ratings", "score", "remarks"],
    value: (r) => ({ ratings: r.ratings ?? {}, score: Number(r.score ?? 0), remarks: r.remarks }),
  },
];

let problems = 0;
for (const g of GROUPS) {
  const column = `${g.table}.${g.enc}`;
  const problem = (r, text) => {
    console.error(`PROBLEM ${column} ${r[g.id]}: ${text}`);
    problems += 1;
  };
  const holds = (r, token, value) => {
    const opened = openRecord(column, r.placement_id, token);
    return !opened.failed && isDeepStrictEqual(opened.value, value);
  };

  const rows = [];
  for (let from = 0; ; from += 1000) {
    const page = must(await sb.from(g.table).select("*").order(g.id).range(from, from + 999), `read ${g.table}`);
    rows.push(...page);
    if (page.length < 1000) break;
  }
  const todo = rows.filter((r) => g.plain.some((c) => r[c] !== null));
  let converted = 0;
  for (const r of todo) {
    const value = g.value(r);
    let token = r[g.enc];
    if (token === undefined) throw new Error(`${column} does not exist yet. Apply the migration first.`);
    if (token !== null && !holds(r, token, value)) {
      problem(r, "the sealed and the plain values differ. Left as it is.");
      continue;
    }
    if (!APPLY) continue;
    if (token === null) {
      // Only while still unsealed: a save made in the app meanwhile is never overwritten.
      token = sealRecord(column, r.placement_id, value);
      const wrote = must(await sb.from(g.table).update({ [g.enc]: token }).eq(g.id, r[g.id]).is(g.enc, null).select("*"), `seal ${column}`);
      if (wrote.length !== 1) {
        problem(r, "it changed while converting. Run the script again.");
        continue;
      }
      if (!holds(r, wrote[0][g.enc], value) || !isDeepStrictEqual(g.value(wrote[0]), value)) {
        problem(r, "the value read back differs. The plain columns were kept.");
        continue;
      }
    }
    const cleared = must(
      await sb.from(g.table).update(Object.fromEntries(g.plain.map((c) => [c, null]))).eq(g.id, r[g.id]).eq(g.enc, token).select(g.id),
      `clear ${column}`,
    );
    if (cleared.length === 1) converted += 1;
    else problem(r, "it changed while converting. Run the script again.");
  }
  console.log(`${column}: ${rows.length} rows, ${todo.length} with plain values${APPLY ? `, ${converted} converted` : ""}`);
}
console.log(problems ? `${problems} problem(s), see above.` : APPLY ? "Done." : "Dry run: nothing was changed.");
process.exitCode = problems ? 1 : 0;
