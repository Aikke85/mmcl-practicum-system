// Attaches the blank school forms aike supplied (docs/evidence/institutional/forms-current/) to their
// checklist items, so students can download them from Requirements (PLT-4, 2026-12-13).
//
//   npm run upload-forms            -> DRY RUN (default): lists each checklist item and the file it would get.
//   npm run upload-forms -- --apply -> encrypts and uploads them (same steps as uploadStageTemplate) and
//                                      replaces any form already attached. Refuses unless today's backup exists.
//
// Items are picked by their code on the whole-school checklist (program_id null). Changes nothing else.
import { createClient } from "@supabase/supabase-js";
import fs from "node:fs";
import path from "node:path";

const APPLY = process.argv.includes("--apply");
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SECRET_KEY. Run it with: npm run upload-forms");
  process.exit(1);
}
const sb = createClient(url, key, { auth: { persistSession: false } });
const must = (res, what) => {
  if (res.error) throw new Error(`${what}: ${res.error.message}`);
  return res.data ?? [];
};

const DIR = path.resolve(import.meta.dirname, "..", "docs", "evidence", "institutional", "forms-current");
// Checklist code -> file. The intent form is OVPAA-016-01 Rev 02 now; the item still carries the IRR's code 030A.
const FORMS = {
  "OVPAA-030A": "OVPAA-016-01-Practicum-Intent-Form-Rev02.pdf",
  "OVPAA-030B": "OVPAA-030B-Practicum-Confirmation-and-Acceptance-Rev00.pdf",
  "OVPAA-030C": "OVPAA-030C-Liability-Waiver-Rev00.pdf",
  "OVPAA-030D": "OVPAA-030D-Training-Plan-Rev00.pdf",
};

const stages = must(
  await sb.from("pre_deployment_stage").select("stage_id, code, stage_name, template_name, template_path").is("program_id", null).in("code", Object.keys(FORMS)),
  "read checklist",
);
const plan = Object.entries(FORMS).map(([code, file]) => {
  const stage = stages.find((s) => s.code === code);
  if (!stage) throw new Error(`No whole-school checklist item with code ${code}.`);
  const full = path.join(DIR, file);
  if (!fs.existsSync(full)) throw new Error(`Missing file ${full}`);
  return { stage, file, full };
});
for (const p of plan) console.log(`  ${p.stage.code}  ${p.stage.stage_name}: ${p.stage.template_name ?? "(no form)"} -> ${p.file}`);

if (!APPLY) {
  console.log("\nEnd of dry run. Nothing was changed. To do it: npm run backup, then npm run upload-forms -- --apply");
  process.exit(0);
}

const { randomUUID } = await import("node:crypto");
const { encryptBytes } = await import("../lib/crypto.ts");
const backupRoot = process.env.BACKUP_DIR ?? path.resolve(import.meta.dirname, "..", "..", "backups");
const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Manila", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
if (!fs.existsSync(path.join(backupRoot, today, "manifest.json"))) {
  console.error(`\nREFUSED: no backup from today in ${path.join(backupRoot, today)}. Run npm run backup first.`);
  process.exit(1);
}
console.log("\nAPPLYING…");
for (const { stage, file, full } of plan) {
  const { payload, hmac } = encryptBytes(fs.readFileSync(full));
  const newPath = `templates/${stage.stage_id}/${randomUUID()}.bin`;
  const up = await sb.storage.from("documents").upload(newPath, payload, { contentType: "application/octet-stream" });
  if (up.error) throw new Error(`upload ${file}: ${up.error.message}`);
  must(
    await sb.from("pre_deployment_stage").update({ template_path: newPath, template_hmac: hmac, template_name: file, template_mime: "application/pdf" }).eq("stage_id", stage.stage_id),
    `save ${file}`,
  );
  if (stage.template_path) await sb.storage.from("documents").remove([stage.template_path]);
  console.log(`  ${stage.code}: ${file} attached.`);
}
console.log("Done.");
