// Copies the SETUP of practicum-dev into the official database (real users; UAT first): departments, programs, the current term, checklist
// with its blank forms, evaluation criteria, real partner companies and their agreements, and (once an
// administrator exists) the skill assessment. Never copies accounts, students, placements, grades or postings.
//
//   npm run setup-live             DRY RUN (default): says what it would copy. Read-only.
//   npm run setup-live -- --apply  copies it. Rows already there are left as they are, so it is safe to run again.
//
// From: .env.local (practicum-dev). To: .env.uat.local (the official project). Blank forms come from
// docs/evidence/institutional/forms-current and are encrypted with its own keys.
import { createClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { parseEnv } from "node:util";
import { decryptBytes, encryptBytes } from "../lib/crypto.ts";
import { DEMO_MARKERS } from "./demo-data-plan.mjs";

const APPLY = process.argv.includes("--apply");
const LIVE_URL = "https://jcdylmttdfpmcfufjtdq.supabase.co";
const REAL_PARTNERS_FROM = "2026-12-19"; // the OSPGE list was loaded that day; every company before it is invented

const stop = (text) => {
  console.error(text);
  process.exit(1);
};
const read = (file) => (fs.existsSync(file) ? parseEnv(fs.readFileSync(file, "utf8")) : stop(`${file} is missing.`));
const dev = read(".env.local");
const uat = read(".env.uat.local");
if (uat.NEXT_PUBLIC_SUPABASE_URL !== LIVE_URL || dev.NEXT_PUBLIC_SUPABASE_URL === LIVE_URL) stop("Refused: .env.uat.local must point to practicum-live and .env.local must not.");
if (!uat.SUPABASE_SECRET_KEY) stop("Paste the practicum-live secret key after SUPABASE_SECRET_KEY= in .env.uat.local first.");
for (const k of ["ENCRYPTION_KEY", "HMAC_KEY"]) {
  if (!/^[0-9a-f]{64}$/i.test(uat[k] ?? "")) stop(`${k} in .env.uat.local is missing or not 64 hex characters.`);
  if (uat[k] === dev[k]) stop(`${k} is the same in both files. The official database needs its own.`);
}
const client = (env) => createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } });
const from = client(dev);
const to = client(uat);
const must = ({ data, error }, what) => (error ? stop(`${what}: ${error.message}`) : data);
process.env.ENCRYPTION_KEY = uat.ENCRYPTION_KEY; // everything sealed here is for the official database
process.env.HMAC_KEY = uat.HMAC_KEY;
const FORMS_DIR = path.resolve(import.meta.dirname, "..", "docs", "evidence", "institutional", "forms-current");
const rows = async (sb, table) => {
  const data = must(await sb.from(table).select("*").limit(1000), `read ${table}`);
  return data.length < 1000 ? data : stop(`${table} has 1000 rows or more; this script reads one page.`);
};

const companies = (await rows(from, "hte_company")).filter((c) => c.created_at >= REAL_PARTNERS_FROM);
if (companies.some((c) => DEMO_MARKERS.companyNames.includes(c.name))) stop("Refused: an invented demo company is among the companies to copy.");
if (companies.some((c) => c.contact_person || c.contact_email || c.contact_number)) stop("Refused: a company has a contact person. Decision A5 covers company names and agreement dates only.");
const companyIds = new Set(companies.map((c) => c.hte_id));
const stages = await rows(from, "pre_deployment_stage");
const admin = must(await to.from("users").select("user_id").eq("role", "admin").order("created_at").limit(1).maybeSingle(), "read administrators");

const plan = [
  ["department", "department_id", await rows(from, "department")],
  ["program", "program_id", await rows(from, "program")],
  ["term", "term_id", (await rows(from, "term")).filter((t) => t.is_current)],
  ["pre_deployment_stage", "stage_id", stages.map((s) => ({ ...s, template_path: null, template_hmac: null, template_name: null, template_mime: null }))],
  ["evaluation_criterion", "criterion_id", (await rows(from, "evaluation_criterion")).filter((c) => c.active)],
  ["hte_company", "hte_id", companies],
  ["moa", "moa_id", (await rows(from, "moa")).filter((m) => companyIds.has(m.hte_id))],
  ["skill_assessment", "assessment_id", admin ? (await rows(from, "skill_assessment")).map((a) => ({ ...a, created_by: admin.user_id })) : []],
];
for (const [table, id, wanted] of plan) {
  const have = new Set((await rows(to, table)).map((r) => r[id]));
  const missing = wanted.filter((r) => !have.has(r[id]));
  if (APPLY && missing.length) must(await to.from(table).insert(missing), `copy ${table}`);
  console.log(`${table.padEnd(22)} ${wanted.length} to have, ${have.size} there before, ${missing.length} ${APPLY ? "copied" : "to copy"}`);
}
if (!admin) console.log("skill_assessment       waits: create the administrator, then run this again.");

const withForm = stages.filter((s) => s.template_path);
const uatStages = new Map((await rows(to, "pre_deployment_stage")).map((s) => [s.stage_id, s]));
let forms = 0;
const noFile = [];
for (const s of withForm) {
  if (uatStages.get(s.stage_id)?.template_path) continue;
  const file = path.join(FORMS_DIR, path.basename(s.template_name));
  if (!fs.existsSync(file)) {
    noFile.push(s.template_name);
    continue;
  }
  const plain = fs.readFileSync(file);
  const { payload, hmac } = encryptBytes(plain);
  forms += 1;
  if (!APPLY) continue;
  const target = `templates/${s.stage_id}/${randomUUID()}.bin`;
  must(await to.storage.from("documents").upload(target, payload, { contentType: "application/octet-stream" }), `upload ${s.template_name}`);
  const back = Buffer.from(await must(await to.storage.from("documents").download(target), `read back ${s.template_name}`).arrayBuffer());
  if (!decryptBytes(back, hmac).equals(plain)) stop(`${s.template_name}: the copy read back differs.`);
  must(await to.from("pre_deployment_stage").update({ template_path: target, template_hmac: hmac, template_name: s.template_name, template_mime: s.template_mime }).eq("stage_id", s.stage_id), `save ${s.template_name}`);
}
console.log(`blank forms            ${withForm.length} to have, ${forms} ${APPLY ? "copied and opened again" : "to copy"}`);
if (noFile.length) console.log(`NOT copied, no such file in forms-current. Upload them in Settings on the official site: ${noFile.join(", ")}`);
console.log(APPLY ? "Done." : "Dry run: nothing was changed.");
