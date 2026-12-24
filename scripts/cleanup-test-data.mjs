// Removes the test leftovers (UAT retest of 2026-11-16 and earlier runs) from the dev database,
// which is also what the live site shows. Plan: docs/superpowers/plans/2026-12-08-live-data-cleanup.md
// (PLT-4, findings F1 and F2 in docs/defense/demo-walkthrough.md).
//
//   npm run cleanup-test-data            -> DRY RUN (default): lists every row it would delete. Read-only.
//   npm run cleanup-test-data -- --apply -> deletes them, then puts a synthetic sample blank form on the
//                                           Practicum Intent Form in place of the RETEST one.
//                                           Refuses unless today's backup exists (npm run backup).
//
// Every row is picked by an exact name, email or title from the 2026-12-08 inventory, or by a link to
// those rows. Creates nothing else. audit_log rows are kept. Synthetic data only (decision A5).
import { createClient } from "@supabase/supabase-js";

const APPLY = process.argv.includes("--apply");
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SECRET_KEY. Run it with: npm run cleanup-test-data");
  process.exit(1);
}
const sb = createClient(url, key, { auth: { persistSession: false } });
const must = (res, what) => {
  if (res.error) throw new Error(`${what}: ${res.error.message}`);
  return res.data ?? [];
};

// ---------------------------------------------------------------- the exact names from the inventory
const EMAILS = [
  "2099tnstudent@live.mcl.edu.ph", "retest.created@example.com", "retest.one@example.com", "retest.two@example.com",
  "2099test.walkthrough@live.mcl.edu.ph", // student walkthrough 2026-12-08 (Walkthrough Student (test), 2099-9901)
  "2099test.walkthrough2@live.mcl.edu.ph", // student walkthrough 2026-12-09 (Walkthrough Student 2 (test), 2099-9902)
  "2099test.walkthrough3@live.mcl.edu.ph", // coordinator walkthrough 2026-12-09 (Walkthrough Coordinator Student (test), 2099-9903)
  "2099test.walkthrough4@live.mcl.edu.ph", // adviser walkthrough 2026-12-09 (Walkthrough Adviser Student (test), 2099-9904)
  "2099test.walkthrough5@live.mcl.edu.ph", // coordinator hand walk 2026-12-09 (Walkthrough Coordinator Student 5 (test), 2099-9905)
  "2099test.importa@live.mcl.edu.ph", // coordinator hand walk 2026-12-09, CSV import (Import Test A (test), 2099-9906)
  "2099test.walkthrough6@live.mcl.edu.ph", // coordinator fixes retest 2026-12-09 (Walkthrough Coordinator Student 6 (test), 2099-9907)
  "2099test.walkthrough-adv6@live.mcl.edu.ph", // adviser hand walk 2026-12-10 (Walkthrough Adviser Student 6 (test), 2099-9908)
  "2099test.walkthrough-hte1@live.mcl.edu.ph", // supervisor hand walk 2026-12-10 (Walkthrough Supervisor Student (test), 2099-9909)
];
const COMPANIES = ["RETEST Admin Company (synthetic)", "RETEST OSPGE Company (synthetic)", "Laguna Tech Startup Inc. (test)", "Walkthrough OSPGE Company (test)"]; // the last: OSPGE hand walk 2026-12-10
const DEPARTMENT_CODE = "RTST";
const TERM = "RETEST Term 2099";
const SECTION = "RETEST";
const ANNOUNCEMENTS = ["RETEST announcement to advisers", "RETEST adviser announcement", "RETEST day 2 adviser announcement"];
const GIAN = "fa96ba1f-de93-4a76-87ce-516a4475c58c"; // seed student Gian's placement
const INTENT_FORM = "Practicum Intent Form";
const SAMPLE_NAME = "Practicum-Intent-Form-sample.pdf";

// ---------------------------------------------------------------- collect
const users = must(await sb.from("users").select("user_id,name,email").in("email", EMAILS), "users");
const userIds = users.map((u) => u.user_id);
const students = userIds.length ? must(await sb.from("student").select("student_id").in("user_id", userIds), "students") : [];
const studentIds = students.map((s) => s.student_id);
const placements = studentIds.length ? must(await sb.from("placement").select("placement_id").in("student_id", studentIds), "placements") : [];
const pIds = placements.map((p) => p.placement_id);
const testSubs = pIds.length ? must(await sb.from("student_stage_submission").select("submission_id,file_url").in("placement_id", pIds), "uploads") : [];
const assessments = studentIds.length ? must(await sb.from("assessment_result").select("result_id").in("student_id", studentIds), "assessments") : [];

const companies = must(await sb.from("hte_company").select("hte_id,name").in("name", COMPANIES), "companies");
const hteIds = companies.map((c) => c.hte_id);
const companyLinks = async (table, cols) => (hteIds.length ? must(await sb.from(table).select(cols).in("hte_id", hteIds), table) : []);
const moas = await companyLinks("moa", "moa_id");
const postings = await companyLinks("internship_posting", "posting_id,title");
const companyPrefs = await companyLinks("student_hte_preference", "preference_id,placement_id,reference_no,recipient_name");
const companyPlacements = await companyLinks("placement", "placement_id");
const companyReps = await companyLinks("hte_representative", "rep_id");

const departments = must(await sb.from("department").select("department_id,code,name").eq("code", DEPARTMENT_CODE), "department");
const deptPrograms = departments.length ? must(await sb.from("program").select("program_id").in("department_id", departments.map((d) => d.department_id)), "programs") : [];
const terms = must(await sb.from("term").select("term_id,name,is_current").eq("name", TERM).eq("is_current", false), "term");
const termUse = terms.length ? must(await sb.from("placement").select("placement_id").in("term_id", terms.map((t) => t.term_id)), "term placements") : [];
const sections = must(await sb.from("section").select("section_id,name").eq("name", SECTION), "section");
const sectionUse = sections.length ? must(await sb.from("placement").select("placement_id").in("section_id", sections.map((s) => s.section_id)), "section placements") : [];
const sectionOthers = sectionUse.filter((p) => !pIds.includes(p.placement_id));
const sectionStudents = must(await sb.from("student").select("student_id").eq("section", SECTION), "section students").filter((s) => !studentIds.includes(s.student_id));

const announcements = must(await sb.from("announcement").select("announcement_id,title").in("title", ANNOUNCEMENTS), "announcements");
const notifRetest = must(await sb.from("notification").select("notification_id,user_id,title").or("title.ilike.%RETEST%,body.ilike.%RETEST%"), "notifications");
const notifLinked = [];
for (const id of pIds) notifLinked.push(...must(await sb.from("notification").select("notification_id,user_id,title").like("link", `%${id}%`), "notifications by link"));
const notifOwn = userIds.length ? must(await sb.from("notification").select("notification_id,user_id,title").in("user_id", userIds), "notifications of test users") : [];
const notifications = [...new Map([...notifRetest, ...notifLinked, ...notifOwn].map((n) => [n.notification_id, n])).values()];

const gianJournals = must(await sb.from("daily_journal").select("journal_id,week_date").eq("placement_id", GIAN).ilike("content", "RETEST%"), "Gian journals");
const gianPrefs = must(await sb.from("student_hte_preference").select("preference_id,recipient_name,reference_no").eq("placement_id", GIAN).ilike("recipient_name", "RETEST%"), "Gian letters");
const gianSubs = must(await sb.from("student_stage_submission").select("submission_id,file_name,file_url").eq("placement_id", GIAN).ilike("file_name", "RETEST%"), "Gian uploads");
const visits = must(await sb.from("progress_report").select("report_id,visit_date,proof_url").ilike("remarks", "RETEST%"), "visits");
const intent = must(await sb.from("pre_deployment_stage").select("stage_id,stage_name,template_name,template_path").eq("stage_name", INTENT_FORM), "intent form");
const retestForm = intent.filter((s) => s.template_name?.startsWith("RETEST"));

// ---------------------------------------------------------------- report
const line = (label, list, show = () => "") => {
  console.log(`${label}: ${list.length}`);
  for (const r of list.slice(0, 8)) { const s = show(r); if (s) console.log(`  - ${s}`); }
  if (list.length > 8) console.log(`  … and ${list.length - 8} more`);
};
console.log(`TEST DATA CLEANUP (${APPLY ? "APPLY" : "dry run, nothing is written"})\n`);
line("1. Test accounts", users, (u) => `${u.name} <${u.email}>`);
line("   their student rows", students);
line("2. their placements", placements);
line("   their uploads (files in storage too)", testSubs);
line("   their assessment results", assessments);
line("3. Section RETEST", sections);
line("4-5. Test companies", companies, (c) => c.name);
line("   their MOAs", moas);
line("   their postings", postings, (p) => p.title);
line("   letters to them", companyPrefs, (p) => `${p.reference_no ?? "no ref"} to ${p.recipient_name}`);
line("6. Department RTST", departments, (d) => d.name);
line("   Term RETEST Term 2099 (not current)", terms);
line("7. RETEST announcements", announcements, (a) => a.title);
line("8. Notifications (RETEST, linked to a test placement, or of a test account)", notifications, (n) => n.title);
line("9. Gian's RETEST journals", gianJournals, (j) => j.week_date);
line("   Gian's RETEST letter requests", gianPrefs, (p) => `${p.recipient_name} ${p.reference_no ?? ""}`);
line("   Gian's RETEST uploads", gianSubs, (s) => s.file_name);
line("   RETEST visits (proof files too)", visits, (v) => v.visit_date);
line("10. RETEST blank form on the Practicum Intent Form", retestForm, (s) => s.template_name);

// Stop if something outside the list still depends on a row we would delete.
const blockers = [];
if (companyPlacements.length) blockers.push(`${companyPlacements.length} placement(s) at a test company`);
if (companyReps.length) blockers.push(`${companyReps.length} supervisor(s) at a test company`);
if (companyPrefs.some((p) => p.placement_id !== GIAN && !pIds.includes(p.placement_id))) blockers.push("a letter to a test company from a student outside the list");
if (deptPrograms.length) blockers.push(`${deptPrograms.length} program(s) in department RTST`);
if (termUse.length) blockers.push(`${termUse.length} placement(s) in RETEST Term 2099`);
if (sectionOthers.length || sectionStudents.length) blockers.push("a student outside the list in section RETEST");
if (intent.length !== 1) blockers.push(`expected 1 "${INTENT_FORM}" item, found ${intent.length}`);
if (blockers.length) {
  console.error(`\nSTOPPED: ${blockers.join("; ")}. Nothing was deleted.`);
  process.exit(1);
}
console.log(`\nAfterwards: "${INTENT_FORM}" gets ${SAMPLE_NAME} (synthetic sample, not the official OVPAA-030A form).`);
console.log("Kept: audit_log, the demo and seed accounts and their own data, Gian's grade P.");

if (!APPLY) {
  console.log("\nEnd of dry run. Nothing was changed. To do it: npm run backup, then npm run cleanup-test-data -- --apply");
  process.exit(0);
}

// ================================================================= APPLY
const fs = await import("node:fs");
const path = await import("node:path");
const { randomUUID } = await import("node:crypto");
const { encryptBytes } = await import("../lib/crypto.ts");

const backupRoot = process.env.BACKUP_DIR ?? path.resolve(import.meta.dirname, "..", "..", "backups");
const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Manila", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
if (!fs.existsSync(path.join(backupRoot, today, "manifest.json"))) {
  console.error(`\nREFUSED: no backup from today in ${path.join(backupRoot, today)}. Run npm run backup first.`);
  process.exit(1);
}
console.log("\nAPPLYING…");
const ids = (list, k) => list.map((r) => r[k]);
const del = async (table, col, values, what) => {
  if (!values.length) return;
  must(await sb.from(table).delete().in(col, values), `delete ${what ?? table}`);
};
const removeFiles = async (paths) => {
  const p = paths.filter(Boolean);
  if (p.length) {
    const { error } = await sb.storage.from("documents").remove(p);
    if (error) console.warn(`  warning: could not remove ${p.length} file(s): ${error.message}`);
  }
};

// Notifications and announcements first (they only point at other rows).
await del("notification", "notification_id", ids(notifications, "notification_id"), "notifications");
await del("announcement", "announcement_id", ids(announcements, "announcement_id"), "announcements");

// Test students: files, then everything under their placements, then the people.
await removeFiles(ids(testSubs, "file_url"));
if (pIds.length) {
  for (const t of ["dtr", "daily_journal", "progress_report", "performance_evaluation", "hte_evaluation", "final_grade", "student_stage_submission", "student_hte_preference", "training_plan", "student_status_log"]) {
    await del(t, "placement_id", pIds);
  }
  await del("placement", "placement_id", pIds, "placements");
}
await del("assessment_result", "student_id", studentIds, "assessments");
await del("student", "student_id", studentIds, "students");
for (const u of users) {
  must(await sb.from("users").delete().eq("user_id", u.user_id), `delete user ${u.email}`);
  const { error } = await sb.auth.admin.deleteUser(u.user_id);
  if (error) console.warn(`  warning: sign-in account of ${u.email}: ${error.message}`);
}

// Gian's retest rows.
await del("daily_journal", "journal_id", ids(gianJournals, "journal_id"), "Gian's journals");
await del("student_hte_preference", "preference_id", ids(gianPrefs, "preference_id"), "Gian's letters");
await removeFiles(ids(gianSubs, "file_url"));
await del("student_stage_submission", "submission_id", ids(gianSubs, "submission_id"), "Gian's uploads");
await removeFiles(ids(visits, "proof_url"));
await del("progress_report", "report_id", ids(visits, "report_id"), "visits");

// Companies, with their letters (Gian's END-2026-0003), MOAs and postings.
await del("student_hte_preference", "preference_id", ids(companyPrefs, "preference_id"), "letters to test companies");
await del("internship_posting", "posting_id", ids(postings, "posting_id"), "postings");
await del("moa", "moa_id", ids(moas, "moa_id"), "MOAs");
if (hteIds.length) await sb.from("assessment_result").update({ recommended_hte_id: null }).in("recommended_hte_id", hteIds);
await del("hte_company", "hte_id", hteIds, "companies");

// Settings rows.
await del("section", "section_id", ids(sections, "section_id"), "section");
await del("term", "term_id", ids(terms, "term_id"), "term");
await del("department", "department_id", ids(departments, "department_id"), "department");

// Blank form: the synthetic sample replaces the RETEST one (same steps as uploadStageTemplate).
const pdf = (lines) => {
  const content = lines.map((t, i) => `BT /F1 ${i ? 12 : 16} Tf 72 ${720 - i * 28} Td (${t.replace(/[()\\]/g, "")}) Tj ET`).join("\n");
  const objs = ["<< /Type /Catalog /Pages 2 0 R >>", "<< /Type /Pages /Kids [3 0 R] /Count 1 >>", "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>", `<< /Length ${content.length} >>\nstream\n${content}\nendstream`, "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>"];
  let out = "%PDF-1.4\n";
  const offs = [];
  objs.forEach((o, i) => { offs.push(out.length); out += `${i + 1} 0 obj\n${o}\nendobj\n`; });
  const x = out.length;
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n` + offs.map((o) => String(o).padStart(10, "0") + " 00000 n \n").join("") + `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${x}\n%%EOF\n`;
  return Buffer.from(out);
};
const stage = intent[0];
if (retestForm.length === 0) {
  console.log(`  deleted the rows listed above; "${INTENT_FORM}" blank form left as it is.`);
  process.exit(0);
}
const { payload, hmac } = encryptBytes(pdf(["Practicum Intent Form - sample blank form", "Synthetic sample for the system demo.", "This is not the official OVPAA-030A form."]));
const newPath = `templates/${stage.stage_id}/${randomUUID()}.bin`;
const up = await sb.storage.from("documents").upload(newPath, payload, { contentType: "application/octet-stream" });
if (up.error) throw new Error(`upload sample form: ${up.error.message}`);
must(await sb.from("pre_deployment_stage").update({ template_path: newPath, template_hmac: hmac, template_name: SAMPLE_NAME, template_mime: "application/pdf" }).eq("stage_id", stage.stage_id), "save sample form");
if (stage.template_path) await removeFiles([stage.template_path]);

console.log(`  deleted the rows listed above; "${INTENT_FORM}" now has ${SAMPLE_NAME}.`);
console.log("Done. Run the dry run again: every count must be 0 (and 0 for the blank form).");
