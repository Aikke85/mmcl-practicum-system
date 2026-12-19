// Demo data in time order (PLT-3, for the PLT-4 walkthrough; plan docs/superpowers/plans/2026-12-13-demo-timeline.md).
// Run after `npm run demo-data -- --apply`. Works on the seed's students and on every notice.
//
//   npm run demo-timeline              DRY RUN (default): what it would change. Changes nothing.
//   npm run demo-timeline -- --apply   changes it. Refuses without a backup from today (npm run backup).
//
// 1. Gian (the walkthrough student): mid-training, every phase dated in order, his evaluations removed.
// 2. Bea and Elle (endorsed): pre-practicum approved before their letters. Carlo (pending): no training records.
// 3. Endorsement letters renumbered END-<year>-NNNN in issue order; the counter set to the last number.
// 4. Every notice rebuilt from the records, with the app's own titles and links, dated at the event;
//    the last 7 days unread. Test announcements removed, repeated form sends kept once.
// Safe to run again: it sets the same dates and rebuilds the same notices (read marks of the last 7 days reset).
// Synthetic data only (decision A5).
import { createClient } from "@supabase/supabase-js";
import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { journals, timelineOf, timeRecords } from "./demo-data-plan.mjs";
import { demoPdf } from "./demo-pdf.mjs";
import { encryptBytes, openText, sealText } from "../lib/crypto.ts";
import { addDays, formatDate, todayManila } from "../lib/time.ts";

const APPLY = process.argv.includes("--apply");
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SECRET_KEY. Run it with: npm run demo-timeline");
  process.exit(1);
}
const sb = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
const must = (res, what) => {
  if (res.error) throw new Error(`${what}: ${res.error.message}`);
  return res.data;
};
const today = todayManila();
const at = (date, time = "09:00") => `${date}T${time}:00+08:00`;
const log = [];
const say = (line) => log.push(line);

if (APPLY) {
  const backupRoot = process.env.BACKUP_DIR ?? path.resolve(import.meta.dirname, "..", "..", "backups");
  if (!fs.existsSync(path.join(backupRoot, today, "manifest.json"))) {
    console.error(`REFUSED: no backup from today in ${path.join(backupRoot, today)}. Run npm run backup first.`);
    process.exit(1);
  }
}

// ------------------------------------------------------------------ shared reads

const users = must(await sb.from("users").select("user_id, name, email, role, status"), "read users");
const userById = Object.fromEntries(users.map((u) => [u.user_id, u]));
const userByEmail = Object.fromEntries(users.map((u) => [u.email, u]));
const programs = must(await sb.from("program").select("program_id, code"), "read programs");
const stages = must(await sb.from("pre_deployment_stage").select("stage_id, program_id, phase, stage_number, stage_name, code, template_name, requires_file, auto_key, active"), "read stages").filter((s) => s.active !== false);
const students = must(await sb.from("student").select("student_id, user_id, program_id"), "read students");
const studentById = Object.fromEntries(students.map((s) => [s.student_id, s]));

async function placementOf(email) {
  const student = students.find((s) => s.user_id === userByEmail[email]?.user_id);
  if (!student) throw new Error(`no student ${email}`);
  const p = must(await sb.from("placement").select("*").eq("student_id", student.student_id).order("created_at", { ascending: false }).limit(1).single(), `placement ${email}`);
  return { student, p };
}
const stepsFor = (programId, phases) =>
  stages.filter((st) => (st.program_id === null || st.program_id === programId) && phases.includes(st.phase) && (st.requires_file || !st.auto_key))
    .sort((a, b) => ["pre", "deployment", "monitoring", "evaluation"].indexOf(a.phase) - ["pre", "deployment", "monitoring", "evaluation"].indexOf(b.phase) || a.stage_number - b.stage_number);
const coordinatorUserFor = async (programId) => must(await sb.from("practicum_coordinator").select("user_id").eq("program_id", programId).limit(1).maybeSingle(), "read coordinator")?.user_id
  ?? users.find((u) => u.role === "admin" && u.status === "active").user_id;

/** Approves every listed step, dated from `from` one day apart (each reviewed the next day). Keeps existing uploads. */
async function approveSteps(placementId, steps, from, reviewer, returnedFirst = null) {
  const rows = must(await sb.from("student_stage_submission").select("submission_id, stage_id, status, version, file_url").eq("placement_id", placementId), "read steps");
  let day = from;
  for (const st of steps) {
    const mine = rows.filter((r) => r.stage_id === st.stage_id).sort((a, b) => a.version - b.version);
    if (returnedFirst === st.stage_id && mine.length >= 2) {
      // The first upload was returned, the newer one approved: keep that story, in order.
      const [first, ...rest] = mine;
      say(`  ${st.stage_name}: v${first.version} returned ${day}, v${rest.at(-1).version} approved ${addDays(day, 3)}`);
      if (APPLY) {
        must(await sb.from("student_stage_submission").update({ status: "rejected", submitted_at: at(day, "10:00"), reviewed_at: at(addDays(day, 1), "10:00"), reviewed_by: reviewer }).eq("submission_id", first.submission_id), "return step");
        for (const r of rest) must(await sb.from("student_stage_submission").update({ status: "approved", remarks: null, submitted_at: at(addDays(day, 2), "10:00"), reviewed_at: at(addDays(day, 3), "10:00"), reviewed_by: reviewer }).eq("submission_id", r.submission_id), "approve step");
      }
      day = addDays(day, 4);
      continue;
    }
    if (mine.length) {
      say(`  ${st.stage_name}: approved ${day} (was ${mine.map((r) => r.status).join(", ")})`);
      if (APPLY) for (const r of mine) must(await sb.from("student_stage_submission").update({ status: "approved", submitted_at: at(day, "10:00"), reviewed_at: at(addDays(day, 1), "10:00"), reviewed_by: reviewer }).eq("submission_id", r.submission_id), "redate step");
    } else {
      say(`  ${st.stage_name}: added, approved ${day}${st.requires_file ? " (demo PDF)" : ""}`);
      if (APPLY) {
        const base = { placement_id: placementId, stage_id: st.stage_id, status: "approved", version: 1, submitted_at: at(day, "10:00"), reviewed_at: at(addDays(day, 1), "10:00"), reviewed_by: reviewer };
        if (st.requires_file) {
          const bytes = demoPdf(st.stage_name);
          const { payload, hmac } = encryptBytes(bytes);
          const filePath = `${placementId}/${randomUUID()}.bin`;
          must(await sb.storage.from("documents").upload(filePath, payload, { contentType: "application/octet-stream" }), `upload ${st.stage_name}`);
          Object.assign(base, { file_url: filePath, file_hmac: hmac, file_name: `${st.stage_name.replace(/[^A-Za-z0-9 ]/g, "").trim()}.pdf`, mime_type: "application/pdf", size_bytes: bytes.length });
        }
        must(await sb.from("student_stage_submission").insert(base), `add ${st.stage_name}`);
      }
    }
    day = addDays(day, 1);
  }
}

async function deleteWithFiles(table, placementId, fileColumn) {
  const rows = must(await sb.from(table).select(fileColumn ?? "placement_id").eq("placement_id", placementId), `read ${table}`);
  if (!rows.length) return 0;
  if (APPLY) {
    const files = fileColumn ? rows.map((r) => r[fileColumn]).filter(Boolean) : [];
    if (files.length) must(await sb.storage.from("documents").remove(files), `remove ${table} files`);
    must(await sb.from(table).delete().eq("placement_id", placementId), `delete ${table}`);
  }
  return rows.length;
}

// ------------------------------------------------------------------ 1. Gian

{
  const { student, p } = await placementOf("2099gstudent@live.mcl.edu.ph");
  const start = "2026-10-19";
  const end = "2027-01-15";
  const t = timelineOf("during", start, null, null);
  const dtr = timeRecords(30, "during", start, end, today, null);
  const weeks = journals(30, "during", dtr, null, today);
  const reviewer = await coordinatorUserFor(student.program_id);
  const supervisorUser = p.rep_id ? must(await sb.from("hte_representative").select("user_id").eq("rep_id", p.rep_id).single(), "read supervisor").user_id : null;
  say(`Gian: training ${start} to ${end}, 480 h required, ${dtr.reduce((n, d) => n + d.hours, 0)} h logged to ${dtr.at(-1).date}, ${weeks.length} journals, 1 adviser visit`);
  say(`  qualified ${t.qualified}, pre steps from ${t.steps.pre}, request ${t.requested}, letter ${t.issued}, accepted ${t.answered}, company confirmed ${t.acceptance}, deployment steps from ${t.steps.deployment}`);

  if (APPLY) {
    must(await sb.from("placement").update({
      status: "deployed", start_date: start, end_date: end, required_hours: 480,
      qualified_at: at(t.qualified), qualified_by: p.qualified_by ?? reviewer, acceptance_confirmed_at: at(t.acceptance),
      adviser_eval: null, adviser_eval_notes: null, adviser_eval_at: null, presentation_at: null, presentation_score: null, presentation_comments: null,
      updated_at: new Date().toISOString(),
    }).eq("placement_id", p.placement_id), "update Gian");
    must(await sb.from("student_hte_preference").update({ confirmed_at: at(t.requested, "14:00"), issued_at: at(t.issued), answered_at: at(t.answered, "10:00") }).eq("placement_id", p.placement_id).eq("status", "accepted"), "redate Gian's letter");
  }
  const removed = {
    dtr: await deleteWithFiles("dtr", p.placement_id),
    journals: await deleteWithFiles("daily_journal", p.placement_id),
    visits: await deleteWithFiles("progress_report", p.placement_id, "proof_url"),
    performance: await deleteWithFiles("performance_evaluation", p.placement_id),
    host: await deleteWithFiles("hte_evaluation", p.placement_id),
    grade: await deleteWithFiles("final_grade", p.placement_id),
  };
  say(`  replaced: ${Object.entries(removed).map(([k, n]) => `${n} ${k}`).join(", ")}`);

  // Steps of later phases go (he is still training); pre and deployment are approved in order.
  const later = must(await sb.from("student_stage_submission").select("submission_id, stage_id, file_url").eq("placement_id", p.placement_id), "read Gian's steps")
    .filter((r) => ["monitoring", "evaluation"].includes(stages.find((s) => s.stage_id === r.stage_id)?.phase));
  if (later.length) {
    say(`  removed ${later.length} monitoring or evaluation step(s)`);
    if (APPLY) {
      const files = later.map((r) => r.file_url).filter(Boolean);
      if (files.length) must(await sb.storage.from("documents").remove(files), "remove later files");
      must(await sb.from("student_stage_submission").delete().in("submission_id", later.map((r) => r.submission_id)), "delete later steps");
    }
  }
  // His skill assessment comes before qualifying; earlier takes a week apart before that (2026-12-13).
  const takes = must(await sb.from("assessment_result").select("result_id, result_enc, taken_at").eq("student_id", student.student_id).order("taken_at", { ascending: false }), "read Gian's assessments");
  takes.forEach((r, k) => {
    const takenAt = at(addDays(t.assessment, -7 * k), "08:00");
    say(`  assessment take ${takes.length - k}: ${r.taken_at.slice(0, 10)} -> ${takenAt.slice(0, 10)}`);
    r.next = takenAt;
  });
  if (APPLY) {
    for (const r of takes) {
      const result = JSON.parse(openText(r.result_enc));
      must(await sb.from("assessment_result").update({ taken_at: r.next, result_enc: sealText(JSON.stringify({ ...result, takenAt: r.next })) }).eq("result_id", r.result_id), "redate assessment");
    }
  }
  await approveSteps(p.placement_id, stepsFor(student.program_id, ["pre"]), t.steps.pre, reviewer);
  await approveSteps(p.placement_id, stepsFor(student.program_id, ["deployment"]), t.steps.deployment, reviewer);

  if (APPLY) {
    must(await sb.from("dtr").insert(dtr.map((d) => ({
      placement_id: p.placement_id, date: d.date, time_in: d.time_in, time_out: d.time_out, hours: d.hours, status: d.status, attendance: d.attendance,
      verified: d.status === "approved", review_reason: d.review_reason, reviewed_at: d.status === "pending" ? null : at(d.date, "18:00"), reviewed_by: d.status === "pending" ? null : supervisorUser,
      created_at: at(d.date, "17:05"),
    }))), "insert Gian's time records");
    must(await sb.from("daily_journal").insert(weeks.map((j) => ({
      placement_id: p.placement_id, week_date: j.week_date, content: j.content, status: j.status, adviser_remarks: j.adviser_remarks,
      submitted_at: j.submitted_at, reviewed_at: j.reviewed_at, rep_status: j.rep_status, verified_by_rep: j.rep_status === "approved", rep_reviewed_at: j.rep_reviewed_at,
    }))), "insert Gian's journals");
    if (p.adviser_id) {
      const visit = addDays(start, 30);
      must(await sb.from("progress_report").insert({
        placement_id: p.placement_id, adviser_id: p.adviser_id, visit_date: visit, mode: "on-site",
        remarks: "Met the student and the supervisor; the training plan is on track.",
        supervisor_feedback: "Quick to pick up our tools; needs to speak up more in meetings.",
        company_strengths: "A short orientation and a written training plan from day one.",
        endorse_next_batch: "yes", created_at: at(visit, "17:00"),
      }), "insert Gian's visit");
    }
  }
}

// ------------------------------------------------------------------ 2. Bea, Elle, Carlo

for (const [email, who] of [["2099bstudent@live.mcl.edu.ph", "Bea"], ["2099estudent@live.mcl.edu.ph", "Elle"]]) {
  const { student, p } = await placementOf(email);
  const prefs = must(await sb.from("student_hte_preference").select("preference_id, status, issued_at").eq("placement_id", p.placement_id), `read ${who}'s letters`);
  const firstLetter = prefs.map((x) => x.issued_at?.slice(0, 10)).filter(Boolean).sort()[0];
  if (!firstLetter) continue;
  const stepsFrom = addDays(firstLetter, -29);
  const reviewer = await coordinatorUserFor(student.program_id);
  say(`${who}: qualified ${addDays(stepsFrom, -7)}, pre steps from ${stepsFrom}, requests ${addDays(firstLetter, -5)}, first letter ${firstLetter}`);
  const intent = stepsFor(student.program_id, ["pre"]).find((s) => /intent form$/i.test(s.stage_name) && s.requires_file)?.stage_id ?? null;
  await approveSteps(p.placement_id, stepsFor(student.program_id, ["pre"]), stepsFrom, reviewer, intent);
  if (APPLY) {
    must(await sb.from("placement").update({ qualified_at: at(addDays(stepsFrom, -7)), qualified_by: p.qualified_by ?? reviewer }).eq("placement_id", p.placement_id), `qualify ${who}`);
    for (const x of prefs) {
      // A request still waiting is recent (this week), so the coordinator has one to act on.
      const asked = x.status === "requested" ? addDays(today, -4) : addDays(firstLetter, -5);
      must(await sb.from("student_hte_preference").update({ confirmed_at: at(asked, "14:00") }).eq("preference_id", x.preference_id), `redate ${who}'s request`);
    }
  }
}
{
  const { p } = await placementOf("2099cstudent@live.mcl.edu.ph");
  const n = { dtr: await deleteWithFiles("dtr", p.placement_id), journals: await deleteWithFiles("daily_journal", p.placement_id) };
  say(`Carlo (pending): training dates cleared, ${n.dtr} time record(s) and ${n.journals} journal(s) removed`);
  if (APPLY) must(await sb.from("placement").update({ start_date: null, end_date: null }).eq("placement_id", p.placement_id), "clear Carlo's dates");
}

// ------------------------------------------------------------------ 3. letters in issue order

{
  const letters = must(await sb.from("student_hte_preference").select("preference_id, reference_no, issued_at").not("issued_at", "is", null).not("reference_no", "is", null), "read letters")
    .sort((a, b) => a.issued_at.localeCompare(b.issued_at) || a.preference_id.localeCompare(b.preference_id));
  const counters = {};
  const next = letters.map((l) => {
    const year = Number(l.issued_at.slice(0, 4));
    counters[year] = (counters[year] ?? 0) + 1;
    return { ...l, to: `END-${year}-${String(counters[year]).padStart(4, "0")}` };
  });
  const changed = next.filter((l) => l.to !== l.reference_no);
  say(`Letters: ${letters.length} in issue order, ${changed.length} renumbered; counter ${Object.entries(counters).map(([y, n]) => `${y}: ${n}`).join(", ")}`);
  if (APPLY && changed.length) {
    for (const l of changed) must(await sb.from("student_hte_preference").update({ reference_no: `TMP-${l.preference_id}` }).eq("preference_id", l.preference_id), "free reference");
    for (const l of changed) must(await sb.from("student_hte_preference").update({ reference_no: l.to }).eq("preference_id", l.preference_id), "renumber letter");
  }
  if (APPLY) for (const [year, last_no] of Object.entries(counters)) must(await sb.from("endorsement_counter").upsert({ year: Number(year), last_no }), "set counter");
}

// ------------------------------------------------------------------ 4. notices from the records

{
  // Test announcements go; a form sent more than once is kept once (its first send).
  const announcements = must(await sb.from("announcement").select("announcement_id, title, body, audience, recipients, created_at").order("created_at"), "read announcements");
  const seen = new Set();
  const drop = announcements.filter((a) => {
    if (/\(test\)/i.test(a.title)) return true;
    if (!a.audience?.startsWith("form:")) return false;
    const k = `${a.title}|${a.audience}`;
    if (seen.has(k)) return true;
    seen.add(k);
    return false;
  });
  say(`Announcements: ${drop.length} test or repeated ones removed`);
  if (APPLY && drop.length) must(await sb.from("announcement").delete().in("announcement_id", drop.map((a) => a.announcement_id)), "delete announcements");
  const kept = announcements.filter((a) => !drop.includes(a));
  const adviserForms = must(await sb.from("adviser_form").select("form_id, name"), "read adviser forms");

  const placements = must(await sb.from("placement").select("*"), "read placements");
  const hte = Object.fromEntries(must(await sb.from("hte_company").select("hte_id, name"), "read companies").map((c) => [c.hte_id, c.name]));
  const advisers = Object.fromEntries(must(await sb.from("faculty_adviser").select("adviser_id, user_id"), "read advisers").map((a) => [a.adviser_id, a.user_id]));
  const reps = Object.fromEntries(must(await sb.from("hte_representative").select("rep_id, user_id"), "read supervisors").map((r) => [r.rep_id, r.user_id]));
  const coordinators = must(await sb.from("practicum_coordinator").select("user_id, program_id"), "read coordinators");
  const admins = users.filter((u) => u.role === "admin" && u.status === "active").map((u) => u.user_id);
  const ids = placements.map((p) => p.placement_id);
  const byPlacement = async (table, cols) => {
    const out = [];
    for (let i = 0; i < ids.length; i += 100) out.push(...must(await sb.from(table).select(cols).in("placement_id", ids.slice(i, i + 100)), `read ${table}`));
    return out;
  };
  const subs = await byPlacement("student_stage_submission", "placement_id, stage_id, status, remarks, submitted_at, reviewed_at");
  const prefs = await byPlacement("student_hte_preference", "placement_id, hte_id, status, reference_no, confirmed_at, issued_at, answered_at, remarks");
  const js = await byPlacement("daily_journal", "journal_id, placement_id, week_date, status, adviser_remarks, submitted_at, reviewed_at, rep_status, rep_reason, rep_reviewed_at");
  const dtrs = await byPlacement("dtr", "placement_id, date, status, review_reason, reviewed_at");
  const perf = await byPlacement("performance_evaluation", "placement_id, date_rated");
  const hostEvals = await byPlacement("hte_evaluation", "placement_id, created_at");
  const grades = await byPlacement("final_grade", "placement_id, letter_grade, date_encoded");

  const rows = [];
  const add = (who, when, title, body = null, link = null) => {
    if (!when) return;
    const stamp = when.length === 10 ? at(when) : when;
    if (new Date(stamp) > new Date()) return;
    for (const user_id of new Set(who.filter(Boolean))) rows.push({ user_id, title, body, link, created_at: stamp });
  };
  const of = (list, p) => list.filter((r) => r.placement_id === p.placement_id);

  for (const p of placements) {
    const student = studentById[p.student_id];
    const s = userById[student?.user_id];
    if (!s) continue;
    const name = s.name;
    const staff = [...coordinators.filter((c) => c.program_id === student.program_id).map((c) => c.user_id), ...admins];
    const adviser = advisers[p.adviser_id];
    const supervisor = reps[p.rep_id];
    const company = hte[p.hte_id];
    const P = p.placement_id;

    for (const e of of(prefs, p)) {
      const to = hte[e.hte_id];
      if (e.status !== "withdrawn") add(staff, e.confirmed_at, `Endorsement request from ${name}`, null, "/coordinator/endorsements");
      add([s.user_id], e.issued_at, `Your endorsement letter to ${to} is ready`, e.reference_no ? `Reference ${e.reference_no}` : null, "/student/endorsements");
      if (e.status === "declined_by_school") add([s.user_id], e.answered_at ?? e.confirmed_at, `Your endorsement request to ${to} was not approved`, e.remarks, "/student/endorsements");
      if (e.status === "accepted") add(staff, e.answered_at, `${name} was accepted by ${to}`, null, `/coordinator/students/${P}`);
      if (e.status === "not_accepted") add(staff, e.answered_at, `${name} was not accepted by ${to}`, null, `/coordinator/students/${P}`);
    }
    if (p.acceptance_confirmed_at && company) {
      add([s.user_id], p.acceptance_confirmed_at, `${company} confirmed your acceptance`, null, "/student");
      add([adviser], p.acceptance_confirmed_at, `${company} confirmed the acceptance of ${name}`, null, `/faculty/students/${P}`);
      add(staff, p.acceptance_confirmed_at, `${company} confirmed the acceptance of ${name}`, null, `/coordinator/students/${P}`);
    }
    if (adviser) {
      const firstLetter = of(prefs, p).map((e) => e.issued_at).filter(Boolean).sort()[0];
      const assigned = p.start_date ? addDays(p.start_date, -7) : firstLetter ? addDays(firstLetter.slice(0, 10), 2) : p.created_at;
      add([s.user_id], assigned, "Your practicum adviser was assigned", null, "/student");
      add([adviser], assigned, "A practicum student was assigned to you", null, `/faculty/students/${P}`);
    }
    for (const x of of(subs, p)) {
      const st = stages.find((y) => y.stage_id === x.stage_id);
      if (!st?.requires_file) continue; // ticked steps send no notice in the app
      add(staff, x.submitted_at, `${name} submitted ${st.stage_name}`, null, "/coordinator/requirements");
      if (x.status === "approved") add([s.user_id], x.reviewed_at, `${st.stage_name} was approved`, null, "/student/requirements");
      if (x.status === "rejected") add([s.user_id], x.reviewed_at, `${st.stage_name} was returned for resubmission`, x.remarks, "/student/requirements");
    }
    for (const j of of(js, p)) {
      const week = formatDate(j.week_date);
      if (supervisor) add([supervisor], j.submitted_at, `${name} submitted a weekly journal`, `Week of ${week}`, `/hte/trainees/${P}`);
      else add([adviser], j.submitted_at, `${name} submitted a weekly journal`, `Week of ${week}`, `/faculty/students/${P}`);
      if (j.rep_status === "approved") add([adviser], j.rep_reviewed_at, `${name}'s weekly journal is ready for your review`, `Week of ${week}`, `/faculty/students/${P}#journal-${j.journal_id}`);
      if (j.rep_status === "rejected") add([s.user_id], j.rep_reviewed_at, `Your supervisor rejected your journal for the week of ${week}`, j.rep_reason, "/student/reports");
      if (j.status === "acknowledged") add([s.user_id], j.reviewed_at, `Your journal for the week of ${week} was acknowledged`, j.adviser_remarks, "/student/reports");
      if (j.status === "returned") add([s.user_id], j.reviewed_at, `Your journal for the week of ${week} was returned`, j.adviser_remarks, "/student/reports");
    }
    for (const d of of(dtrs, p).filter((d) => d.status === "rejected")) {
      add([s.user_id], d.reviewed_at, `Your time record for ${formatDate(d.date)} was rejected`, d.review_reason ?? "Check it with your supervisor, then save the day again.", "/student/reports");
    }
    for (const e of of(perf, p)) {
      add([adviser], e.date_rated, `Performance evaluation submitted for ${name}`, null, `/faculty/students/${P}`);
      add(staff, e.date_rated, `Performance evaluation submitted for ${name}`, null, `/coordinator/students/${P}`);
    }
    for (const e of of(hostEvals, p)) {
      add([adviser], e.created_at, `${name} submitted the host evaluation`, null, `/faculty/students/${P}`);
      add(staff, e.created_at, `${name} submitted the host evaluation`, null, `/coordinator/students/${P}`);
    }
    if (p.adviser_eval && p.adviser_eval_at) add(staff, p.adviser_eval_at, `Adviser evaluation for ${name}: ${p.adviser_eval}`, null, `/coordinator/students/${P}`);
    for (const g of of(grades, p)) add([s.user_id], g.date_encoded, `Your practicum grade was encoded: ${g.letter_grade}`, null, "/student");
  }
  for (const a of kept) {
    let link = null;
    if (a.audience?.startsWith("form:")) {
      const name = a.title.replace(/^Form: /, "");
      const form = adviserForms.find((f) => f.name === name);
      const stage = stages.find((st) => `${st.code ? `${st.code} · ` : ""}${st.stage_name}` === name);
      link = form ? `/api/adviser-forms/${form.form_id}` : stage ? `/api/templates/${stage.stage_id}` : null;
    } else if (["advisees", "trainees", "trainee"].includes(a.audience)) link = "/student";
    add(a.recipients ?? [], a.created_at, a.title, a.body, link);
  }

  const fresh = addDays(today, -7);
  for (const r of rows) r.read_at = r.created_at.slice(0, 10) < fresh ? r.created_at : null;
  const old = must(await sb.from("notification").select("notification_id", { count: "exact", head: true }), "count notices");
  const unreadBy = {};
  for (const r of rows.filter((r) => !r.read_at)) {
    const u = userById[r.user_id];
    const k = u ? `${u.name}` : r.user_id;
    unreadBy[k] = (unreadBy[k] ?? 0) + 1;
  }
  say(`Notices: all replaced by ${rows.length} from the records (${rows.filter((r) => !r.read_at).length} unread, since ${fresh})`);
  say(`  unread: ${Object.entries(unreadBy).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join("; ")}`);
  void old;
  if (APPLY) {
    must(await sb.from("notification").delete().not("notification_id", "is", null), "delete notices");
    for (let i = 0; i < rows.length; i += 200) must(await sb.from("notification").insert(rows.slice(i, i + 200)), "insert notices");
  }
  const gian = userByEmail["2099gstudent@live.mcl.edu.ph"]?.user_id;
  say("Gian's notices, oldest first:");
  for (const r of rows.filter((r) => r.user_id === gian).sort((a, b) => a.created_at.localeCompare(b.created_at))) {
    say(`  ${r.created_at.slice(0, 10)} ${r.read_at ? "    " : "NEW "}${r.title}${r.body ? ` (${r.body})` : ""} -> ${r.link ?? "no link"}`);
  }
}

console.log(`Today (Manila): ${today}. ${APPLY ? "APPLIED" : "DRY RUN, nothing changed"}.`);
console.log(log.join("\n"));
if (!APPLY) console.log("\nTo apply: npm run backup, then npm run demo-timeline -- --apply");
