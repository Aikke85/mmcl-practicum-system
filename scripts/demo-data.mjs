// Defense demo data (PLT-3, roadmap package 9; plan docs/superpowers/plans/2026-12-08-package-9-demo-data.md).
//
//   npm run demo-data               DRY RUN (default): what exists now and what would be added. Changes nothing.
//   npm run demo-data -- --apply    adds the demo records. Refuses without a backup from today (npm run backup)
//                                   and refuses if any demo record already exists.
//   npm run demo-data -- --remove   deletes exactly what --apply added (also after a failed, partial apply).
//
// The records are planned in scripts/demo-data-plan.mjs (tested by tests/demo-data.test.ts). Synthetic only
// (decision A5). The seed's own demo records (Gian, Bea, Carlo, Dana, Elle and their companies) are never touched.
// Files and encrypted fields use the app's own lib/crypto.ts, so they open in the app like real uploads.
import { createClient } from "@supabase/supabase-js";
import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { buildDemoPlan, DEMO_MARKERS, PAST_TERM } from "./demo-data-plan.mjs";
import { DEMO_PASSWORD } from "./demo-password.mjs";
import { encryptBytes, sealText } from "../lib/crypto.ts";
import { todayManila } from "../lib/time.ts";

const MODE = process.argv.includes("--apply") ? "apply" : process.argv.includes("--remove") ? "remove" : "dry";
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SECRET_KEY. Run it with: npm run demo-data");
  process.exit(1);
}
const sb = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
const must = (res, what) => {
  if (res.error) throw new Error(`${what}: ${res.error.message}`);
  return res.data;
};
const today = todayManila();
const plan = buildDemoPlan(today);
const chunks = (list, size = 200) => Array.from({ length: Math.ceil(list.length / size) }, (_, i) => list.slice(i * size, (i + 1) * size));
const insertMany = async (table, rows) => {
  for (const part of chunks(rows)) must(await sb.from(table).insert(part), `insert ${table}`);
};

// ------------------------------------------------------------------ what exists now

async function findDemo() {
  const users = must(await sb.from("users").select("user_id, email, role").or("email.like.2099demo.*,email.like.demo.*"), "read users")
    .filter((u) => DEMO_MARKERS.userEmail.test(u.email));
  const userIds = users.map((u) => u.user_id);
  const students = userIds.length ? must(await sb.from("student").select("student_id, user_id").in("user_id", userIds), "read students") : [];
  const studentIds = students.map((s) => s.student_id);
  const placements = studentIds.length ? must(await sb.from("placement").select("placement_id").in("student_id", studentIds), "read placements") : [];
  const companies = must(await sb.from("hte_company").select("hte_id, name").in("name", DEMO_MARKERS.companyNames), "read companies");
  const term = must(await sb.from("term").select("term_id").eq("name", PAST_TERM.name).maybeSingle(), "read term");
  return { users, userIds, studentIds, placementIds: placements.map((p) => p.placement_id), companyIds: companies.map((c) => c.hte_id), pastTermId: term?.term_id ?? null };
}

function summary(found) {
  const s = plan.students;
  console.log(`Today (Manila): ${today}`);
  console.log(`Existing demo records: ${found.users.length} accounts, ${found.placementIds.length} placements, ${found.companyIds.length} companies, past term ${found.pastTermId ? "yes" : "no"}`);
  console.log(`The plan adds: ${plan.staff.length} staff and supervisors, ${s.length} students (${["pre", "during", "finished", "past"].map((k) => `${s.filter((x) => x.stage === k).length} ${k}`).join(", ")}),`);
  console.log(`  ${plan.companies.length} companies, ${plan.postings.length} postings, ${s.reduce((n, x) => n + x.dtr.length, 0)} time records, ${s.reduce((n, x) => n + x.journals.length, 0)} journals, ${s.reduce((n, x) => n + x.visits.length, 0)} visits, ${plan.announcements.length} announcements.`);
}

// ------------------------------------------------------------------ apply

async function createAccount(email, name, role, roleTable, roleRow) {
  const created = await sb.auth.admin.createUser({ email, password: DEMO_PASSWORD, email_confirm: true });
  if (created.error) throw new Error(`auth user ${email}: ${created.error.message}`);
  const userId = created.data.user.id;
  must(await sb.from("users").insert({ user_id: userId, name, email, role, status: "active" }), `users ${email}`);
  if (!roleTable) return { userId, roleId: null };
  const idColumn = { student: "student_id", faculty_adviser: "adviser_id", practicum_coordinator: "coordinator_id", hte_representative: "rep_id" }[roleTable];
  const row = must(await sb.from(roleTable).insert({ user_id: userId, ...roleRow }).select(idColumn).single(), `${roleTable} ${email}`);
  return { userId, roleId: row[idColumn] };
}

/** A one-page PDF that says what it is. */
function demoPdf(title) {
  const text = `Synthetic demo document: ${title}`.replace(/[()\\]/g, "");
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
    null,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ];
  const stream = `BT /F1 14 Tf 60 780 Td (${text}) Tj 0 -24 Td (Defense demo data. Not a real record.) Tj ET`;
  objects[3] = `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`;
  let out = "%PDF-1.4\n";
  const offsets = objects.map((body, i) => {
    const at = out.length;
    out += `${i + 1} 0 obj\n${body}\nendobj\n`;
    return at;
  });
  const xref = out.length;
  out += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("")}`;
  out += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(out, "latin1");
}

async function apply(found) {
  // Safety 1: a backup from today (Supabase Free has no automatic backups).
  const backupRoot = process.env.BACKUP_DIR ?? path.resolve(import.meta.dirname, "..", "..", "backups");
  if (!fs.existsSync(path.join(backupRoot, today, "manifest.json"))) {
    console.error(`\nREFUSED: no backup from today in ${path.join(backupRoot, today)}. Run npm run backup first.`);
    process.exit(1);
  }
  // Safety 2: never twice.
  if (found.users.length || found.companyIds.length || found.pastTermId) {
    console.error("\nREFUSED: already applied (demo accounts, companies or the past term exist). To start over: npm run demo-data -- --remove");
    process.exit(1);
  }
  console.log("\nAPPLYING…");

  // Reference data, read from the live database.
  const programs = must(await sb.from("program").select("program_id, code"), "read programs");
  const pid = Object.fromEntries(programs.map((p) => [p.code, p.program_id]));
  const current = must(await sb.from("term").select("term_id").eq("is_current", true).single(), "read current term");
  const stages = must(await sb.from("pre_deployment_stage").select("stage_id, program_id, phase, stage_name, requires_file, auto_key, active"), "read stages").filter((s) => s.active !== false);
  const criteria = must(await sb.from("evaluation_criterion").select("criterion_id, kind, label, active"), "read criteria").filter((c) => c.active !== false);
  const assessments = must(await sb.from("skill_assessment").select("assessment_id, program_id, criteria, created_at").order("created_at", { ascending: false }), "read assessments");
  const ospge = must(await sb.from("users").select("user_id").eq("role", "ospge").eq("status", "active").limit(1).maybeSingle(), "read OSPGE");
  const admin = must(await sb.from("users").select("user_id").eq("role", "admin").eq("status", "active").limit(1).single(), "read admin");

  const pastTerm = must(await sb.from("term").insert({ name: PAST_TERM.name, starts_on: PAST_TERM.starts_on, ends_on: PAST_TERM.ends_on, is_current: false }).select("term_id").single(), "past term");
  const termId = { current: current.term_id, past: pastTerm.term_id };

  const sectionId = {};
  for (const s of plan.sections) {
    const existing = must(await sb.from("section").select("section_id").eq("program_id", pid[s.program]).eq("term_id", current.term_id).eq("name", s.name).maybeSingle(), `read section ${s.name}`);
    sectionId[s.name] = existing?.section_id ?? must(await sb.from("section").insert({ program_id: pid[s.program], term_id: current.term_id, name: s.name }).select("section_id").single(), `section ${s.name}`).section_id;
  }

  // Companies, MOAs and postings.
  const companyId = {};
  for (const { moa, ...c } of plan.companies) {
    companyId[c.name] = must(await sb.from("hte_company").insert(c).select("hte_id").single(), `company ${c.name}`).hte_id;
    must(await sb.from("moa").insert({ hte_id: companyId[c.name], ...moa }), `moa ${c.name}`);
  }
  await insertMany("internship_posting", plan.postings.map(({ company, program, ...p }) => ({ ...p, hte_id: companyId[company], program_id: program ? pid[program] : null, created_by: ospge?.user_id ?? admin.user_id })));

  // Staff and supervisors.
  const person = {}; // email -> { userId, roleId }
  for (const s of plan.staff) {
    if (s.role === "coordinator") person[s.email] = await createAccount(s.email, s.name, s.role, "practicum_coordinator", { program_id: pid[s.program] });
    else if (s.role === "faculty") person[s.email] = await createAccount(s.email, s.name, s.role, "faculty_adviser", { program_id: pid[s.program], max_load: s.max_load });
    else person[s.email] = await createAccount(s.email, s.name, s.role, "hte_representative", { hte_id: companyId[s.company], position: s.position });
  }
  // A program's coordinator: the demo one, else the existing one (BSIT: the seed's coordinator).
  const coordinatorFor = {};
  for (const code of Object.keys(pid)) {
    const demo = plan.staff.find((s) => s.role === "coordinator" && s.program === code);
    if (demo) coordinatorFor[code] = person[demo.email];
    else {
      const row = must(await sb.from("practicum_coordinator").select("coordinator_id, user_id").eq("program_id", pid[code]).limit(1).maybeSingle(), `read ${code} coordinator`);
      if (row) coordinatorFor[code] = { userId: row.user_id, roleId: row.coordinator_id };
    }
  }

  // Letters get real reference numbers (END-<year>-NNNN), in the order they were issued, continuing the app's
  // counter, so a letter issued live in the demo takes the next number (finding F11).
  const referenceFor = {};
  const issued = plan.students.filter((s) => s.endorsement?.issued_at).sort((a, b) => a.endorsement.issued_at.localeCompare(b.endorsement.issued_at) || a.email.localeCompare(b.email));
  const counters = Object.fromEntries(must(await sb.from("endorsement_counter").select("year, last_no"), "read endorsement counter").map((c) => [c.year, c.last_no]));
  for (const s of issued) {
    const year = Number(s.endorsement.issued_at.slice(0, 4));
    counters[year] = (counters[year] ?? 0) + 1;
    referenceFor[s.email] = `END-${year}-${String(counters[year]).padStart(4, "0")}`;
  }
  for (const [year, last_no] of Object.entries(counters)) must(await sb.from("endorsement_counter").upsert({ year: Number(year), last_no }), `endorsement counter ${year}`);

  const studentUser = {};
  let files = 0;
  for (const s of plan.students) {
    const acct = await createAccount(s.email, s.name, "student", "student", { program_id: pid[s.program], student_number: s.studentNumber, section: s.section, year_level: 4 });
    studentUser[s.email] = acct.userId;
    const p = s.placement;
    const coord = coordinatorFor[s.program] ?? null;
    const reviewer = coord?.userId ?? admin.user_id;
    const sup = p.supervisor ? person[p.supervisor] : null;
    const adviser = p.adviser ? person[p.adviser] : null;
    const row = {
      student_id: acct.roleId,
      term_id: termId[s.term],
      status: p.status,
      hte_id: p.company ? companyId[p.company] : null,
      adviser_id: adviser?.roleId ?? null,
      coordinator_id: coord?.roleId ?? null,
      rep_id: sup?.roleId ?? null,
      position: p.position,
      ojt_type: p.ojt_type,
      start_date: p.start_date,
      end_date: p.end_date,
      required_hours: p.required_hours,
      acceptance_confirmed_at: p.acceptance_confirmed ? `${p.start_date}T09:00:00+08:00` : null,
      section_id: s.term === "current" ? sectionId[s.section] : null,
      qualified_at: p.qualified ? `${s.term === "past" ? "2026-03-02" : "2026-07-01"}T09:00:00+08:00` : null,
      qualified_by: p.qualified ? reviewer : null,
      ...(s.grade
        ? { adviser_eval: s.grade.adviser_eval, adviser_eval_notes: "Met the practicum objectives.", adviser_eval_at: `${p.end_date}T15:00:00+08:00`, presentation_at: `${p.end_date}T10:00:00+08:00`, presentation_score: s.grade.presentation_score, presentation_comments: "Clear presentation of the work done." }
        : {}),
    };
    const placementId = must(await sb.from("placement").insert(row).select("placement_id").single(), `placement ${s.email}`).placement_id;

    if (s.endorsement) {
      const e = s.endorsement;
      const company = plan.companies.find((c) => c.name === e.company);
      must(await sb.from("student_hte_preference").insert({
        placement_id: placementId, hte_id: companyId[e.company], rank: 1, source: "student", status: e.status,
        recipient_name: company.contact_person, recipient_position: company.contact_position, company_address: `${company.address}, ${company.city}`,
        reference_no: referenceFor[s.email] ?? null, issued_at: e.issued_at, issued_by: e.issued_at ? reviewer : null, answered_at: e.answered_at, remarks: e.remarks,
        ...(e.status === "accepted" ? { confirmed_at: e.issued_at } : {}), // otherwise the column default
      }), `endorsement ${s.email}`);
    }

    await insertMany("dtr", s.dtr.map((d) => ({
      placement_id: placementId, date: d.date, time_in: d.time_in, time_out: d.time_out, hours: d.hours, status: d.status, attendance: d.attendance,
      verified: d.status === "approved", review_reason: d.review_reason, reviewed_at: d.status === "pending" ? null : `${d.date}T18:00:00+08:00`, reviewed_by: d.status === "pending" ? null : sup?.userId ?? null,
      created_at: `${d.date}T17:05:00+08:00`,
    })));
    await insertMany("daily_journal", s.journals.map((j) => ({
      placement_id: placementId, week_date: j.week_date, content: j.content, status: j.status, adviser_remarks: j.adviser_remarks,
      submitted_at: `${j.week_date}T08:00:00+08:00`, reviewed_at: j.status === "submitted" ? null : `${j.week_date}T16:00:00+08:00`,
      rep_status: j.rep_status, verified_by_rep: j.rep_status === "approved", rep_reviewed_at: j.rep_status === "pending" ? null : `${j.week_date}T12:00:00+08:00`,
    })));
    await insertMany("progress_report", s.visits.map((v) => ({ placement_id: placementId, adviser_id: adviser.roleId, ...v, created_at: `${v.visit_date}T17:00:00+08:00` })));

    // Checklist: every document of the planned phases approved (with an encrypted demo PDF), plain steps ticked.
    const mine = stages.filter((st) => (st.program_id === null || st.program_id === pid[s.program]) && s.phases.includes(st.phase) && (st.requires_file || !st.auto_key));
    for (const st of mine) {
      const at = `${s.placement.start_date ?? "2026-11-16"}T10:00:00+08:00`;
      const base = { placement_id: placementId, stage_id: st.stage_id, status: "approved", version: 1, submitted_at: at, reviewed_at: at, reviewed_by: reviewer };
      if (!st.requires_file) {
        must(await sb.from("student_stage_submission").insert(base), `step ${st.stage_name}`);
        continue;
      }
      const bytes = demoPdf(st.stage_name);
      const { payload, hmac } = encryptBytes(bytes);
      const filePath = `${placementId}/${randomUUID()}.bin`;
      must(await sb.storage.from("documents").upload(filePath, payload, { contentType: "application/octet-stream" }), `upload ${st.stage_name}`);
      files++;
      must(await sb.from("student_stage_submission").insert({ ...base, file_url: filePath, file_hmac: hmac, file_name: `${st.stage_name.replace(/[^A-Za-z0-9 ]/g, "").trim()}.pdf`, mime_type: "application/pdf", size_bytes: bytes.length }), `document ${st.stage_name}`);
    }

    if (s.evaluation) {
      const ev = s.evaluation;
      const perf = Object.fromEntries(criteria.filter((c) => c.kind === "performance").map((c) => [c.criterion_id, ev.performance]));
      const host = Object.fromEntries(criteria.filter((c) => c.kind === "host").map((c) => [c.criterion_id, /recommend/i.test(c.label) ? ev.recommend : ev.host]));
      const avg = (r) => Math.round((Object.values(r).reduce((a, b) => a + b, 0) / Math.max(1, Object.values(r).length)) * 100) / 100;
      must(await sb.from("performance_evaluation").insert({ placement_id: placementId, rep_id: sup.roleId, ratings: perf, score: avg(perf), remarks: ev.performanceRemarks, date_rated: p.end_date }), `performance ${s.email}`);
      must(await sb.from("hte_evaluation").insert({ placement_id: placementId, evaluator_id: acct.userId, ratings: host, rating: avg(host), comments: ev.hostComments, created_at: `${p.end_date}T16:00:00+08:00` }), `host evaluation ${s.email}`);
    }
    if (s.grade) {
      must(await sb.from("final_grade").insert({ placement_id: placementId, coordinator_id: coord.roleId, letter_grade: s.grade.letter, date_encoded: `${p.end_date}T17:00:00+08:00` }), `grade ${s.email}`);
    }
    if (s.assessment) {
      const instrument = assessments.find((a) => a.program_id === pid[s.program]);
      const items = instrument?.criteria?.items ?? [];
      if (instrument && items.length) {
        const answers = Object.fromEntries(items.map((it) => [it.id, Math.min(5, Math.max(1, Math.round(s.assessment[it.cluster] ?? 3)))]));
        const scores = {};
        for (const cluster of new Set(items.map((it) => it.cluster))) {
          const vals = items.filter((it) => it.cluster === cluster).map((it) => answers[it.id]);
          scores[cluster] = Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 100) / 100;
        }
        const takenAt = `${p.start_date}T08:00:00+08:00`;
        must(await sb.from("assessment_result").insert({ student_id: acct.roleId, assessment_id: instrument.assessment_id, taken_at: takenAt, result_enc: sealText(JSON.stringify({ scores, answers, takenAt })) }), `assessment ${s.email}`);
      }
    }
  }

  // Announcements, to the demo people each author reaches, with their in-app notifications.
  for (const a of plan.announcements) {
    // An author is a demo staff member, or (coordinatorOf) a program's existing coordinator.
    const author = a.coordinatorOf ? { program: a.coordinatorOf } : plan.staff.find((x) => x.email === a.author);
    const authorId = a.coordinatorOf ? coordinatorFor[a.coordinatorOf]?.userId : person[a.author].userId;
    if (!authorId) throw new Error(`announcement ${a.title}: no author`);
    const current = plan.students.filter((s) => s.term === "current");
    const reach =
      a.audience === "advisees" ? current.filter((s) => s.placement.adviser === a.author)
      : a.audience === "trainees" ? current.filter((s) => s.placement.supervisor === a.author)
      : current.filter((s) => s.program === author.program);
    const recipients = reach.map((s) => studentUser[s.email]);
    if (a.audience === "everyone") recipients.push(...plan.staff.filter((x) => x.role === "faculty" && x.program === author.program).map((x) => person[x.email].userId));
    must(await sb.from("announcement").insert({ author_id: authorId, title: a.title, body: a.body, audience: a.audience, recipients }), `announcement ${a.title}`);
    await insertMany("notification", recipients.map((user_id) => ({ user_id, title: a.title, body: a.body, link: a.audience === "everyone" ? null : "/student" })));
  }
  console.log(`Done: ${plan.staff.length + plan.students.length} accounts, ${plan.students.length} placements, ${plan.companies.length} companies, ${files} encrypted documents.`);
  console.log("Every demo account uses the demo password of scripts/seed.mjs.");
}

// ------------------------------------------------------------------ remove

async function remove(found) {
  console.log("\nREMOVING…");
  const { userIds, studentIds, placementIds, companyIds } = found;
  const touched = [];

  if (placementIds.length) {
    const subs = must(await sb.from("student_stage_submission").select("file_url").in("placement_id", placementIds), "read uploads");
    const proofs = must(await sb.from("progress_report").select("proof_url").in("placement_id", placementIds), "read visit proofs");
    const paths = [...subs.map((s) => s.file_url), ...proofs.map((p) => p.proof_url)].filter(Boolean);
    for (const part of chunks(paths, 100)) must(await sb.storage.from("documents").remove(part), "remove files");
    for (const t of ["dtr", "daily_journal", "progress_report", "performance_evaluation", "hte_evaluation", "final_grade", "student_stage_submission", "student_hte_preference", "training_plan", "student_status_log"]) {
      for (const part of chunks(placementIds)) must(await sb.from(t).delete().in("placement_id", part), `delete ${t}`);
    }
    must(await sb.from("placement").delete().in("placement_id", placementIds), "delete placements");
  }
  if (studentIds.length) {
    must(await sb.from("assessment_result").delete().in("student_id", studentIds), "delete assessments");
    must(await sb.from("student").delete().in("student_id", studentIds), "delete students");
  }

  // Other records that point at a demo person or company (for example made by an e2e run) lose only that link.
  if (userIds.length) {
    const advisers = must(await sb.from("faculty_adviser").select("adviser_id").in("user_id", userIds), "read advisers").map((r) => r.adviser_id);
    const coordinators = must(await sb.from("practicum_coordinator").select("coordinator_id").in("user_id", userIds), "read coordinators").map((r) => r.coordinator_id);
    const reps = must(await sb.from("hte_representative").select("rep_id").in("user_id", userIds), "read supervisors").map((r) => r.rep_id);
    const unlink = async (table, column, ids) => {
      if (!ids.length) return;
      const rows = must(await sb.from(table).update({ [column]: null }).in(column, ids).select(column), `unlink ${table}.${column}`);
      if (rows.length) touched.push(`${rows.length} ${table}.${column}`);
    };
    await unlink("placement", "adviser_id", advisers);
    await unlink("placement", "coordinator_id", coordinators);
    await unlink("placement", "rep_id", reps);
    await unlink("placement", "qualified_by", userIds);
    await unlink("dtr", "reviewed_by", userIds);
    await unlink("student_stage_submission", "reviewed_by", userIds);
    await unlink("student_hte_preference", "issued_by", userIds);
    for (const [table, column] of [["progress_report", "adviser_id"], ["final_grade", "coordinator_id"], ["performance_evaluation", "rep_id"]]) {
      const ids = column === "adviser_id" ? advisers : column === "coordinator_id" ? coordinators : reps;
      if (ids.length) {
        const rows = must(await sb.from(table).delete().in(column, ids).select(column), `delete ${table}`);
        if (rows.length) touched.push(`${rows.length} ${table} rows by demo staff`);
      }
    }
    must(await sb.from("hte_evaluation").delete().in("evaluator_id", userIds), "delete host evaluations");
    for (const t of ["hte_representative", "faculty_adviser", "practicum_coordinator"]) must(await sb.from(t).delete().in("user_id", userIds), `delete ${t}`);
    // Announcements and notifications go with their user (on delete cascade); the plan's announcements by
    // an existing coordinator do not, so they go by title.
    const kept = plan.announcements.filter((a) => a.coordinatorOf).map((a) => a.title);
    if (kept.length) {
      const rows = must(await sb.from("announcement").delete().in("title", kept).select("announcement_id"), "delete coordinator announcements");
      if (rows.length) touched.push(`${rows.length} announcements by an existing coordinator`);
    }
    must(await sb.from("users").delete().in("user_id", userIds), "delete users");
    for (const id of userIds) {
      const res = await sb.auth.admin.deleteUser(id);
      if (res.error && !/not found/i.test(res.error.message)) throw new Error(`delete auth user ${id}: ${res.error.message}`);
    }
  }

  if (companyIds.length) {
    const otherReps = must(await sb.from("hte_representative").select("rep_id").in("hte_id", companyIds), "read other supervisors");
    if (otherReps.length) throw new Error(`${otherReps.length} supervisor account(s) not made by this script belong to a demo company. Move or delete them, then run --remove again.`);
    const prefs = must(await sb.from("student_hte_preference").delete().in("hte_id", companyIds).select("preference_id"), "delete endorsements to demo companies");
    if (prefs.length) touched.push(`${prefs.length} endorsement requests to demo companies`);
    const placed = must(await sb.from("placement").update({ hte_id: null }).in("hte_id", companyIds).select("placement_id"), "unlink placements");
    if (placed.length) touched.push(`${placed.length} placement.hte_id`);
    must(await sb.from("assessment_result").update({ recommended_hte_id: null }).in("recommended_hte_id", companyIds), "unlink recommendations");
    must(await sb.from("internship_posting").delete().in("hte_id", companyIds), "delete postings");
    must(await sb.from("moa").delete().in("hte_id", companyIds), "delete MOAs");
    must(await sb.from("hte_company").delete().in("hte_id", companyIds), "delete companies");
  }

  // The new sections and the past term, only when nothing else uses them.
  const sections = must(await sb.from("section").select("section_id, name").in("name", DEMO_MARKERS.newSections), "read sections");
  for (const s of sections) {
    const used = must(await sb.from("placement").select("placement_id").eq("section_id", s.section_id).limit(1), "read section use");
    if (!used.length) must(await sb.from("section").delete().eq("section_id", s.section_id), `delete section ${s.name}`);
    else touched.push(`section ${s.name} kept (still used)`);
  }
  if (found.pastTermId) {
    const used = must(await sb.from("placement").select("placement_id").eq("term_id", found.pastTermId).limit(1), "read term use");
    if (!used.length) must(await sb.from("term").delete().eq("term_id", found.pastTermId), "delete past term");
    else touched.push("past term kept (still used)");
  }
  console.log(`Removed ${userIds.length} accounts, ${placementIds.length} placements, ${companyIds.length} companies.`);
  if (touched.length) console.log(`Also changed outside the demo records: ${touched.join("; ")}.`);
}

// ------------------------------------------------------------------ run

const found = await findDemo();
summary(found);
if (MODE === "apply") await apply(found);
else if (MODE === "remove") await remove(found);
else console.log("\nEnd of dry run. Nothing was changed. To add: npm run backup, then npm run demo-data -- --apply");
