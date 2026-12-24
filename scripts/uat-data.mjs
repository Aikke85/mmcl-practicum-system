// UAT data planner (Day 4 of docs/status/uat-plan.md).
//
//   npm run uat-data           -> DRY RUN (default): reads the database and prints
//                                 (a) every leftover test row it would delete, and
//                                 (b) every UAT account and record it would create.
//   npm run uat-data -- --apply -> does it: deletes the leftovers listed in (a), then creates (b).
//                                 Refuses unless today's backup exists (npm run backup) and the UAT accounts
//                                 don't exist yet. The testers' shared password is generated here and written
//                                 only to ../backups/uat-accounts-<date>.txt (outside the repo, never committed).
//
// Synthetic data only (decision A5). Names are invented; school-style emails use the reserved year
// 2099 (docs/architecture/decision-record-a1-a5.md, A5); supervisors use @example.com.
// Read-only in dry-run mode: it only SELECTs.
import { createClient } from "@supabase/supabase-js";

const APPLY = process.argv.includes("--apply");

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SECRET_KEY. Run it with: npm run uat-data");
  process.exit(1);
}
const sb = createClient(url, key, { auth: { persistSession: false } });
const count = async (table, build) => {
  const { count: n, error } = await build(sb.from(table).select("*", { count: "exact", head: true }));
  return error ? `error: ${error.message}` : n;
};
const rows = async (table, cols, build) => {
  const { data, error } = await build(sb.from(table).select(cols));
  if (error) throw new Error(`${table}: ${error.message}`);
  return data;
};

// ---------------------------------------------------------------- (a) leftovers to delete
console.log("UAT DATA PLAN (dry run, nothing is written)\n");
console.log("(a) LEFTOVER TEST DATA THAT WOULD BE DELETED\n");

const testUsers = await rows("users", "user_id,name,email,role,status", (q) =>
  q.or("email.ilike.retest.%,email.ilike.uat.%,name.ilike.RETEST%,name.ilike.UAT-TEST%,name.ilike.Retest %,name.ilike.Test New Student%"),
);
console.log(`Accounts (${testUsers.length}):`);
for (const u of testUsers) console.log(`  - ${u.name} <${u.email}> ${u.role}, ${u.status}`);

const testUserIds = testUsers.map((u) => u.user_id);
const { data: testStudents } = testUserIds.length ? await sb.from("student").select("student_id").in("user_id", testUserIds) : { data: [] };
const testPlacements = testStudents.length ? await rows("placement", "placement_id", (q) => q.in("student_id", testStudents.map((s) => s.student_id))) : [];
const pIds = testPlacements.map((p) => p.placement_id);
if (pIds.length) {
  console.log(`  their placements and everything under them (${pIds.length} placements):`);
  for (const t of ["student_stage_submission", "dtr", "daily_journal", "progress_report", "student_hte_preference", "hte_evaluation", "performance_evaluation", "final_grade"]) {
    console.log(`    ${t}: ${await count(t, (q) => q.in("placement_id", pIds))}`);
  }
}

const GIAN = "fa96ba1f-de93-4a76-87ce-516a4475c58c";
const sections = [
  ["Companies named RETEST / UAT-TEST", "hte_company", "hte_id,name", (q) => q.or("name.ilike.RETEST%,name.ilike.UAT-TEST%")],
  ["Postings named RETEST / UAT-TEST", "internship_posting", "posting_id,title", (q) => q.or("title.ilike.RETEST%,title.ilike.UAT-TEST%")],
  ["Departments RTST / UAT-TEST", "department", "department_id,code,name", (q) => q.or("code.eq.RTST,name.ilike.%RETEST%,name.ilike.UAT-TEST%")],
  ["Terms RETEST / UAT-TEST (not current)", "term", "term_id,name,is_current", (q) => q.or("name.ilike.RETEST%,name.ilike.UAT-TEST%")],
  ["Evaluation criteria UAT-TEST", "evaluation_criterion", "criterion_id,label", (q) => q.ilike("label", "UAT-TEST%")],
  ["Announcements RETEST / UAT-TEST", "announcement", "announcement_id,title", (q) => q.or("title.ilike.%RETEST%,title.ilike.%UAT-TEST%")],
  ["Notifications RETEST / UAT-TEST", "notification", "notification_id,title", (q) => q.or("title.ilike.%RETEST%,title.ilike.%UAT-TEST%,body.ilike.%RETEST%")],
  ["Gian's RETEST time records (Sep 2026)", "dtr", "dtr_id,date,hours,status", (q) => q.eq("placement_id", GIAN).gte("date", "2026-09-01")],
  ["Gian's RETEST journals", "daily_journal", "journal_id,week_date,content", (q) => q.eq("placement_id", GIAN).ilike("content", "%RETEST%")],
  ["Gian's RETEST endorsement requests", "student_hte_preference", "preference_id,recipient_name,status,reference_no", (q) => q.eq("placement_id", GIAN).ilike("recipient_name", "%RETEST%")],
  ["Gian's RETEST uploads", "student_stage_submission", "submission_id,file_name,status", (q) => q.eq("placement_id", GIAN).ilike("file_name", "%RETEST%")],
  ["RETEST visits", "progress_report", "report_id,visit_date,remarks", (q) => q.ilike("remarks", "%RETEST%")],
];
for (const [label, table, cols, build] of sections) {
  const found = await rows(table, cols, build);
  console.log(`${label} (${found.length})`);
  for (const r of found.slice(0, 12)) console.log(`  - ${Object.values(r).slice(1).join(" · ")}`);
  if (found.length > 12) console.log(`  … and ${found.length - 12} more`);
}
const { data: tmpl } = await sb.from("pre_deployment_stage").select("stage_name,template_name").not("template_name", "is", null);
console.log(`Blank forms attached to checklist items (${tmpl.length}): ${tmpl.map((t) => `${t.stage_name} = ${t.template_name}`).join("; ") || "none"}`);
console.log("  (a RETEST blank form would be removed; real forms from the team are uploaded in Settings)");
console.log("\nKept as they are: the 6 demo accounts and their original seeded records, all audit_log rows, and Gian's grade \"P\" (owner decision Q3).");

// ---------------------------------------------------------------- (b) what would be created
console.log("\n(b) UAT DATA THAT WOULD BE CREATED (all synthetic)\n");
const { data: bsit } = await sb.from("program").select("program_id,code,required_hours").eq("code", "BSIT").single();
const { data: term } = await sb.from("term").select("name").eq("is_current", true).single();
console.log(`Program BSIT, current term "${term?.name}". Required hours on BSIT: ${bsit?.required_hours ?? "not set"} (UAT placements would use 300 h, the value on the demo placements; aike to confirm).`);
console.log("Password: one shared UAT password, typed by aike when --apply runs (never stored in the repo).\n");

const accounts = [
  ["Student Intern", "Ana Cruz Dela Peña", "2099acdelapena@live.mcl.edu.ph", "Not placed yet: takes the assessment, picks a company, requests a letter"],
  ["Student Intern", "Ben Santos Ramos", "2099bsramos@live.mcl.edu.ph", "Letter issued, waiting for the company's answer"],
  ["Student Intern", "Cara Lim Villanueva", "2099clvillanueva@live.mcl.edu.ph", "Deployed, week 5: days and a journal waiting for the supervisor, one document returned"],
  ["Student Intern", "Dan Reyes Aquino", "2099draquino@live.mcl.edu.ph", "Deployed, near the end: one document waiting for the coordinator"],
  ["Student Intern", "Ella Mendoza Tan", "2099emtan@live.mcl.edu.ph", "Finished: all documents approved, adviser gave P, waiting for the final grade"],
  ["Practicum Adviser", "Prof. Liza Garcia Uy", "2099lguy@live.mcl.edu.ph", "Adviser of Cara, Dan, Ella: journals to acknowledge, a visit to log"],
  ["Practicum Coordinator", "Marco Bautista Diaz", "2099mbdiaz@live.mcl.edu.ph", "BSIT: a letter request, documents to review, a grade to encode"],
  ["Company Supervisor", "Grace Ocampo", "uat.grace@example.com", "At UAT company 1 (Cara, Dan): days and a journal to review, an evaluation to give"],
  ["Company Supervisor", "Paolo Navarro", "uat.paolo@example.com", "At UAT company 2 (Ella): evaluation already given"],
  ["OSPGE Staff", "Rina Castillo Lopez", "2099rclopez@live.mcl.edu.ph", "Adds a company, renews an expiring MOA, posts an internship"],
  ["Administrator", "Admin UAT Tester", "2099uatadmin@live.mcl.edu.ph", "Settings: upload the real blank forms and assessment questions"],
];
console.log(`Accounts (${accounts.length}):`);
for (const [role, name, email, story] of accounts) console.log(`  - ${role.padEnd(22)} ${name.padEnd(26)} ${email.padEnd(36)} ${story}`);

console.log(`
Companies and MOAs (created as the OSPGE would):
  - UAT Bayview Software Inc. (synthetic), Santa Rosa: MOA active to 2028, needs Software 3 + Data 2, 2 open postings
  - UAT Lakeside Networks Corp. (synthetic), Calamba: MOA active, expiring in 30 days (shows "Expiring soon"), 1 open posting
  - UAT Hilltop Media (synthetic), Biñan: MOA pending (students don't see it until active)

Placements (current term, BSIT, 300 h):
  - Ana:  pending, no company yet, no assessment
  - Ben:  endorsed, letter issued to Bayview (uses one reference number)
  - Cara: deployed at Bayview, supervisor Grace, adviser Liza; 20 approved days (8 h each) + 3 days waiting;
          4 weekly journals (2 acknowledged, 1 waiting for Grace, 1 waiting for Liza); pre-practicum documents approved,
          Liability Waiver returned with a remark
  - Dan:  deployed at Bayview, supervisor Grace, adviser Liza; 36 approved days; all documents approved except the
          Practicum Report, waiting for the coordinator
  - Ella: completed at Lakeside, supervisor Paolo, adviser Liza; 300 h approved; all documents approved (placeholder
          PDFs marked "UAT sample"); performance evaluation and rating of the company given; adviser P; no final grade yet

Uploaded files: small generated one-page PDFs reading "UAT sample – not a real document", encrypted like real uploads.
Every created row is traceable (names start with "UAT", emails uat.* or 2099…, files "UAT sample"), so --apply can remove them all.`);

// ---------------------------------------------------------------- what's needed from the team
const { data: assess } = await sb.from("skill_assessment").select("title,criteria").limit(5);
console.log("\nCONTENT CHECK");
for (const a of assess ?? []) console.log(`  Skill assessment "${a.title}": ${a.criteria?.items?.length ?? 0} items, source: ${a.criteria?.source ?? "not recorded"}`);

if (!APPLY) {
  console.log("\nEnd of dry run. Nothing was changed. To do it: npm run backup, then npm run uat-data -- --apply");
  process.exit(0);
}

// ================================================================= APPLY
const fs = await import("node:fs");
const path = await import("node:path");
const { randomBytes, randomUUID } = await import("node:crypto");
const { encryptBytes } = await import("../lib/crypto.ts");
const { sealRecord } = await import("../lib/sealed.ts");

// Safety 1: a backup from today must exist (Supabase Free has no automatic backups).
const backupRoot = process.env.BACKUP_DIR ?? path.resolve(import.meta.dirname, "..", "..", "backups");
const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Manila", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
if (!fs.existsSync(path.join(backupRoot, today, "manifest.json"))) {
  console.error(`\nREFUSED: no backup from today in ${path.join(backupRoot, today)}. Run npm run backup first.`);
  process.exit(1);
}
// Safety 2: don't run twice.
const uatEmails = accounts.map((a) => a[2]);
const { data: already } = await sb.from("users").select("email").in("email", uatEmails);
if (already.length) {
  console.error(`\nREFUSED: UAT accounts already exist (${already.map((u) => u.email).join(", ")}).`);
  process.exit(1);
}
const must = (res, what) => {
  if (res.error) throw new Error(`${what}: ${res.error.message}`);
  return res.data;
};
console.log("\nAPPLYING…");

// ---- delete leftovers (the same queries as section a)
const removeFiles = async (paths) => {
  const p = paths.filter(Boolean);
  if (p.length) await sb.storage.from("documents").remove(p);
  return p.length;
};
if (pIds.length) {
  const subs = must(await sb.from("student_stage_submission").select("file_url").in("placement_id", pIds), "read uploads");
  const visits = must(await sb.from("progress_report").select("proof_url").in("placement_id", pIds), "read visits");
  await removeFiles([...subs.map((s) => s.file_url), ...visits.map((v) => v.proof_url)]);
  for (const id of pIds) await sb.from("notification").delete().like("link", `%${id}%`);
  for (const t of ["dtr", "daily_journal", "progress_report", "performance_evaluation", "hte_evaluation", "final_grade", "student_stage_submission", "student_hte_preference", "training_plan", "student_status_log"]) {
    must(await sb.from(t).delete().in("placement_id", pIds), `delete ${t}`);
  }
  must(await sb.from("placement").delete().in("placement_id", pIds), "delete placements");
}
if (testStudents.length) {
  must(await sb.from("assessment_result").delete().in("student_id", testStudents.map((s) => s.student_id)), "delete assessments");
  must(await sb.from("student").delete().in("student_id", testStudents.map((s) => s.student_id)), "delete students");
}
for (const u of testUsers) {
  await sb.from("hte_representative").delete().eq("user_id", u.user_id);
  must(await sb.from("users").delete().eq("user_id", u.user_id), `delete user ${u.email}`);
  await sb.auth.admin.deleteUser(u.user_id);
}
console.log(`  deleted ${testUsers.length} test accounts and ${pIds.length} placements`);

const retestCompanies = must(await sb.from("hte_company").select("hte_id").or("name.ilike.RETEST%,name.ilike.UAT-TEST%"), "read companies").map((c) => c.hte_id);
if (retestCompanies.length) {
  must(await sb.from("internship_posting").delete().in("hte_id", retestCompanies), "delete postings");
  must(await sb.from("moa").delete().in("hte_id", retestCompanies), "delete MOAs");
  await sb.from("assessment_result").update({ recommended_hte_id: null }).in("recommended_hte_id", retestCompanies);
  must(await sb.from("hte_company").delete().in("hte_id", retestCompanies), "delete companies");
}
must(await sb.from("internship_posting").delete().or("title.ilike.RETEST%,title.ilike.UAT-TEST%"), "delete postings by title");
must(await sb.from("department").delete().or("code.eq.RTST,name.ilike.%RETEST%,name.ilike.UAT-TEST%"), "delete departments");
must(await sb.from("term").delete().or("name.ilike.RETEST%,name.ilike.UAT-TEST%").eq("is_current", false), "delete terms");
must(await sb.from("evaluation_criterion").delete().ilike("label", "UAT-TEST%"), "delete criteria");
must(await sb.from("announcement").delete().or("title.ilike.%RETEST%,title.ilike.%UAT-TEST%"), "delete announcements");
must(await sb.from("notification").delete().or("title.ilike.%RETEST%,title.ilike.%UAT-TEST%,body.ilike.%RETEST%"), "delete notifications");
const gianSubs = must(await sb.from("student_stage_submission").select("submission_id,file_url").eq("placement_id", GIAN).ilike("file_name", "%RETEST%"), "read Gian uploads");
await removeFiles(gianSubs.map((s) => s.file_url));
if (gianSubs.length) must(await sb.from("student_stage_submission").delete().in("submission_id", gianSubs.map((s) => s.submission_id)), "delete Gian uploads");
must(await sb.from("daily_journal").delete().eq("placement_id", GIAN).ilike("content", "%RETEST%"), "delete Gian journals");
must(await sb.from("student_hte_preference").delete().eq("placement_id", GIAN).ilike("recipient_name", "%RETEST%"), "delete Gian endorsements");
const visits = must(await sb.from("progress_report").select("report_id,proof_url").ilike("remarks", "%RETEST%"), "read visits");
await removeFiles(visits.map((v) => v.proof_url));
if (visits.length) must(await sb.from("progress_report").delete().in("report_id", visits.map((v) => v.report_id)), "delete visits");
const tmplRows = must(await sb.from("pre_deployment_stage").select("stage_id,template_path").ilike("template_name", "RETEST%"), "read test forms");
for (const t of tmplRows) {
  await removeFiles([t.template_path]);
  must(await sb.from("pre_deployment_stage").update({ template_path: null, template_hmac: null, template_name: null, template_mime: null }).eq("stage_id", t.stage_id), "clear test form");
}
console.log("  deleted RETEST companies, postings, department, term, announcements, notifications, Gian's test rows and the test blank form");

// ---- create
const password = `UAT-${randomBytes(3).toString("hex")}-${randomBytes(3).toString("hex")}`;
const { data: termRow } = await sb.from("term").select("term_id").eq("is_current", true).single();
const PROGRAM = bsit.program_id;
const ids = {};

async function createAccount(role, name, email, extra = {}) {
  const { data, error } = await sb.auth.admin.createUser({ email, password, email_confirm: true });
  if (error) throw new Error(`create ${email}: ${error.message}`);
  const uid = data.user.id;
  must(await sb.from("users").insert({ user_id: uid, name, email, role, status: "active" }), `users ${email}`);
  if (role === "student") return { uid, ...must(await sb.from("student").insert({ user_id: uid, program_id: PROGRAM, student_number: extra.no, section: "BSIT-4A", year_level: 4 }).select("student_id").single(), `student ${email}`) };
  if (role === "faculty") return { uid, ...must(await sb.from("faculty_adviser").insert({ user_id: uid, program_id: PROGRAM, max_load: 5 }).select("adviser_id").single(), `adviser ${email}`) };
  if (role === "coordinator") return { uid, ...must(await sb.from("practicum_coordinator").insert({ user_id: uid, program_id: PROGRAM }).select("coordinator_id").single(), `coordinator ${email}`) };
  if (role === "hte") return { uid, ...must(await sb.from("hte_representative").insert({ user_id: uid, hte_id: extra.company, position: extra.position }).select("rep_id").single(), `supervisor ${email}`) };
  if (role === "admin") must(await sb.from("admin").insert({ user_id: uid }), `admin ${email}`);
  return { uid };
}

// Companies, MOAs, postings
const addDays = (iso, n) => { const d = new Date(`${iso}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const companies = [
  ["bayview", { name: "UAT Bayview Software Inc. (synthetic)", industry: "Software development", address: "Bayview Tech Park", city: "Santa Rosa, Laguna", competency_requirements: { software: 3, data: 2 }, skill_tags: ["JavaScript", "SQL", "Git"], slots: 4 }, { status: "active", date_signed: "2026-01-15", expiry_date: "2028-01-15" }],
  ["lakeside", { name: "UAT Lakeside Networks Corp. (synthetic)", industry: "Network services", address: "Lakeside Ave", city: "Calamba, Laguna", competency_requirements: { network: 3 }, skill_tags: ["Networking", "Linux"], slots: 2 }, { status: "active", date_signed: "2024-12-20", expiry_date: addDays(today, 30) }],
  ["hilltop", { name: "UAT Hilltop Media (synthetic)", industry: "Digital media", address: "Hilltop Road", city: "Biñan, Laguna", competency_requirements: { communication: 3 }, skill_tags: ["Design", "Video"], slots: 2 }, { status: "pending", date_signed: null, expiry_date: null }],
];
for (const [k, row, moa] of companies) {
  ids[k] = must(await sb.from("hte_company").insert(row).select("hte_id").single(), `company ${row.name}`).hte_id;
  must(await sb.from("moa").insert({ hte_id: ids[k], ...moa, notes: "UAT synthetic MOA" }), `moa ${row.name}`);
}
for (const [k, title] of [["bayview", "UAT Web Development Intern"], ["bayview", "UAT QA and Testing Intern"], ["lakeside", "UAT Network Operations Intern"]]) {
  must(await sb.from("internship_posting").insert({ hte_id: ids[k], title, description: "Synthetic posting for UAT.", skill_tags: [], competency_requirements: {}, program_id: PROGRAM, ojt_type: "on-site", slots: 2, status: "open", closes_on: addDays(today, 45) }), `posting ${title}`);
}

// People
const made = {};
for (const [role, name, email] of accounts) {
  const key = name.split(" ")[0].replace("Prof.", "Liza").toLowerCase();
  const roleKey = { "Student Intern": "student", "Practicum Adviser": "faculty", "Practicum Coordinator": "coordinator", "Company Supervisor": "hte", "OSPGE Staff": "ospge", Administrator: "admin" }[role];
  const extra = roleKey === "student" ? { no: `2099-UAT-${String(Object.keys(made).length + 1).padStart(3, "0")}` } : roleKey === "hte" ? { company: name.startsWith("Grace") ? ids.bayview : ids.lakeside, position: "Engineering Lead (synthetic)" } : {};
  made[key === "admin" ? "admin" : key] = await createAccount(roleKey, name, email, extra);
}
const { ana, ben, cara, dan, ella, liza, marco, grace, paolo } = made;

// Placements
const weekdays = (start, n) => { const out = []; let d = start; while (out.length < n) { const wd = new Date(`${d}T00:00:00Z`).getUTCDay(); if (wd >= 1 && wd <= 5) out.push(d); d = addDays(d, 1); } return out; };
async function placement(student, fields) {
  return must(await sb.from("placement").insert({ student_id: student.student_id, term_id: termRow.term_id, coordinator_id: marco.coordinator_id, required_hours: 300, ...fields }).select("placement_id").single(), "placement").placement_id;
}
const P = {
  ana: await placement(ana, { status: "pending" }),
  ben: await placement(ben, { status: "endorsed", adviser_id: liza.adviser_id }),
  cara: await placement(cara, { status: "deployed", hte_id: ids.bayview, adviser_id: liza.adviser_id, rep_id: grace.rep_id, position: "Web Development Intern", ojt_type: "on-site", start_date: "2026-10-12", end_date: "2027-01-29", acceptance_confirmed_at: "2026-10-09T09:00:00+08:00" }),
  dan: await placement(dan, { status: "deployed", hte_id: ids.bayview, adviser_id: liza.adviser_id, rep_id: grace.rep_id, position: "QA Intern", ojt_type: "hybrid", start_date: "2026-09-07", end_date: "2026-11-27", acceptance_confirmed_at: "2026-09-04T09:00:00+08:00" }),
  ella: await placement(ella, { status: "completed", hte_id: ids.lakeside, adviser_id: liza.adviser_id, rep_id: paolo.rep_id, position: "Network Operations Intern", ojt_type: "on-site", start_date: "2026-08-03", end_date: "2026-10-02", acceptance_confirmed_at: "2026-07-31T09:00:00+08:00", adviser_eval_at: "2026-10-05T10:00:00+08:00" }),
};
must(await sb.from("placement").update({ adviser_eval_enc: sealRecord("placement.adviser_eval_enc", P.ella, { result: "P", notes: "UAT synthetic: completed all tasks." }) }).eq("placement_id", P.ella), "Ella's adviser evaluation");

// Ben: a letter issued to Bayview (uses one reference number)
const { data: ref } = await sb.rpc("next_endorsement_reference");
must(await sb.from("student_hte_preference").insert({ placement_id: P.ben, hte_id: ids.bayview, rank: 1, source: "student", recipient_name: "Maria Santos (synthetic)", recipient_position: "HR Manager", company_address: "Bayview Tech Park, Santa Rosa, Laguna", status: "issued", reference_no: ref, issued_at: new Date().toISOString(), issued_by: marco.uid }), "Ben's letter");

// Time records (08:00-17:00 = 8 h with the lunch rule)
async function days(pid, dates, status) {
  const rows = dates.map((date) => ({ placement_id: pid, date, time_in: "08:00", time_out: "17:00", hours: 8, status, verified: status === "approved", attendance: "present", reviewed_at: status === "approved" ? new Date(`${date}T18:00:00+08:00`).toISOString() : null }));
  for (let i = 0; i < rows.length; i += 100) must(await sb.from("dtr").insert(rows.slice(i, i + 100)), "dtr");
}
const caraDays = weekdays("2026-10-12", 23);
await days(P.cara, caraDays.slice(0, 20), "approved");
await days(P.cara, caraDays.slice(20), "pending");
await days(P.dan, weekdays("2026-09-07", 36), "approved");
await days(P.ella, weekdays("2026-08-03", 38), "approved");

// Journals (Cara)
const journal = (week_date, status, rep_status, text) => ({ placement_id: P.cara, week_date, content: `UAT synthetic journal. ${text}`, status, rep_status, verified_by_rep: rep_status === "approved", submitted_at: new Date(`${addDays(week_date, 4)}T17:00:00+08:00`).toISOString() });
must(await sb.from("daily_journal").insert([
  journal("2026-10-12", "acknowledged", "approved", "Mon: onboarding. Tue: set up the dev environment. Wed-Fri: fixed two small UI bugs."),
  journal("2026-10-19", "acknowledged", "approved", "Built the login form with validation; reviewed code with the team lead."),
  journal("2026-10-26", "submitted", "pending", "Wrote unit tests for the cart module and joined daily stand-ups."),
  journal("2026-11-02", "submitted", "approved", "Paired on the order history page; presented progress at the sprint demo."),
]), "journals");

// Documents: generated one-page PDFs, encrypted like real uploads
const pdf = (text) => {
  const content = `BT /F1 16 Tf 72 720 Td (${text.replace(/[()\\]/g, "")}) Tj ET`;
  const objs = ["<< /Type /Catalog /Pages 2 0 R >>", "<< /Type /Pages /Kids [3 0 R] /Count 1 >>", "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>", `<< /Length ${content.length} >>\nstream\n${content}\nendstream`, "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>"];
  let out = "%PDF-1.4\n"; const offs = [];
  objs.forEach((o, i) => { offs.push(out.length); out += `${i + 1} 0 obj\n${o}\nendobj\n`; });
  const x = out.length;
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n` + offs.map((o) => String(o).padStart(10, "0") + " 00000 n \n").join("") + `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${x}\n%%EOF\n`;
  return Buffer.from(out);
};
const stages = must(await sb.from("pre_deployment_stage").select("stage_id,stage_name,phase,program_id").eq("active", true).eq("requires_file", true), "stages").filter((s) => !s.program_id || s.program_id === PROGRAM);
async function doc(pid, stage, status, remarks) {
  const { payload, hmac } = encryptBytes(pdf(`UAT sample - not a real document: ${stage.stage_name}`));
  const file = `${pid}/${randomUUID()}.bin`;
  const up = await sb.storage.from("documents").upload(file, payload, { contentType: "application/octet-stream" });
  if (up.error) throw new Error(`upload: ${up.error.message}`);
  must(await sb.from("student_stage_submission").insert({ placement_id: pid, stage_id: stage.stage_id, version: 1, file_url: file, file_name: `UAT-sample-${stage.stage_name.replace(/[^A-Za-z0-9]+/g, "-").slice(0, 40)}.pdf`, mime_type: "application/pdf", size_bytes: payload.length, file_hmac: hmac, status, remarks: remarks ?? null, reviewed_by: status === "pending" ? null : marco.uid, reviewed_at: status === "pending" ? null : new Date().toISOString() }), `doc ${stage.stage_name}`);
}
for (const s of stages) {
  if (s.phase === "pre") await doc(P.cara, s, "approved");
  if (s.stage_name === "Practicum Confirmation and Acceptance Form") await doc(P.cara, s, "approved");
  if (s.stage_name === "Liability Waiver") await doc(P.cara, s, "rejected", "The guardian's signature is missing on page 2. Please upload the signed copy.");
  if (s.stage_name === "Training Plan") await doc(P.cara, s, "approved");
  await doc(P.dan, s, s.stage_name.startsWith("Practicum Report") ? "pending" : "approved");
  await doc(P.ella, s, "approved");
}

// Ella: both evaluations
const perf = must(await sb.from("evaluation_criterion").select("criterion_id").eq("kind", "performance").eq("active", true), "criteria");
const host = must(await sb.from("evaluation_criterion").select("criterion_id").eq("kind", "host").eq("active", true), "criteria");
const ratings = (list, v) => Object.fromEntries(list.map((c) => [c.criterion_id, v]));
must(await sb.from("performance_evaluation").insert({ placement_id: P.ella, rep_id: paolo.rep_id, result_enc: sealRecord("performance_evaluation.result_enc", P.ella, { ratings: ratings(perf, 5), score: 5, remarks: "UAT synthetic: reliable and quick to learn." }), date_rated: "2026-10-02" }), "performance evaluation");
must(await sb.from("hte_evaluation").insert({ placement_id: P.ella, evaluator_id: ella.uid, ratings: ratings(host, 4), rating: 4, comments: "UAT synthetic: supportive team." }), "host evaluation");

// Account list for aike (outside the repo)
const listFile = path.join(backupRoot, `uat-accounts-${today}.txt`);
fs.writeFileSync(listFile, [`UAT tester accounts (${today}). Shared password: ${password}`, "", ...accounts.map(([role, name, email, story]) => `${role}\t${name}\t${email}\t${story}`), "", "Synthetic data only. Delete this file after sending the accounts to the testers."].join("\n"));
console.log(`  created ${accounts.length} accounts, 3 companies, 3 postings, 5 placements, time records, journals, documents and evaluations`);
console.log(`  letter ${ref} issued for Ben`);
console.log(`\nDone. The account list and the shared password are in ${listFile} (not printed here).`);
