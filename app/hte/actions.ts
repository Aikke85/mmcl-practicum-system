"use server";

import { db, getCompany, getPlacement, listCriteria, profilesByEntity, queryPlacements } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { announce, audit, notify } from "@/lib/audit";
import { check, done, fail, formatDate, num, optional, str } from "@/lib/flash";
import { getCurrentTerm, programNoticeReceivers } from "@/lib/practicum";
import { INTEGRITY_REFUSAL, openRecord, sealRecord } from "@/lib/sealed";
import { todayManila } from "@/lib/time";
import { isCalendarDate, tooLongProblem } from "@/lib/settings-rules";
import type { Placement, Profile } from "@/lib/types";
import type { FormState } from "@/lib/form-state";
import { validate } from "@/lib/validate";
import { supervisorDayReviewSchema, supervisorReviewSchema } from "@/lib/schemas";

async function supervisorPlacement(placementId: string): Promise<{ me: Profile; placement: Placement; student: Profile; adviserUserId: string | null }> {
  const me = await requireRole("hte");
  const placement = await getPlacement(placementId);
  if (!placement || !me.rep_id || placement.supervisor_id !== me.rep_id || placement.status === "withdrawn") {
    fail("/hte", "That trainee is not assigned to you.");
  }
  const [students, advisers] = await Promise.all([profilesByEntity("student", [placement.student_id]), profilesByEntity("faculty", [placement.adviser_id])]);
  const student = students.get(placement.student_id);
  if (!student) fail("/hte", "Trainee record not found.");
  return { me, placement, student, adviserUserId: advisers.get(placement.adviser_id ?? "")?.id ?? null };
}

/**
 * Announcement from the company supervisor to their own trainees this term (DUR-22, aike 2026-12-07):
 * to all of them, or to one ("to" is "all" or a placement id). One-way, like every announcement.
 */
export async function postTraineeAnnouncement(form: FormData) {
  const me = await requireRole("hte");
  const back = "/hte/announcements";
  const title = str(form, "title");
  const to = str(form, "to") || "all";
  if (!title) fail(back, "Write a title.");
  // Overnight sweep 2026-12-11: the boxes' limits are checked on the server too.
  const longField = tooLongProblem([["Title", title, 150], ["Message", optional(form, "body"), 2000]]);
  if (longField) fail(back, longField);
  const term = await getCurrentTerm();
  if (!term || !me.rep_id) fail(back, "No current term, or your supervisor record is incomplete.");
  const placements = (await queryPlacements({ termId: term.id, repId: me.rep_id! })).filter((p) => p.status !== "withdrawn");
  const chosen = to === "all" ? placements : placements.filter((p) => p.id === to);
  if (to !== "all" && chosen.length === 0) fail(back, "That trainee is not assigned to you.");
  const students = await profilesByEntity("student", chosen.map((p) => p.student_id));
  const userIds = Array.from(students.values()).map((p) => p.id);
  if (!userIds.length) fail(back, "You have no trainees this term.");
  const error = await announce(me, title, optional(form, "body"), to === "all" ? "trainees" : "trainee", userIds, "/student");
  if (error) fail(back, error);
  await audit(me, "announcement.trainees", "announcement", null, { title, recipients: userIds.length, one: to !== "all" });
  done(back, to === "all" ? `Sent to ${userIds.length} trainee${userIds.length === 1 ? "" : "s"}.` : `Sent to ${Array.from(students.values())[0].full_name}.`);
}

export async function confirmAcceptance(form: FormData) {
  const { me, placement, student, adviserUserId } = await supervisorPlacement(str(form, "placement_id"));
  check(await db().from("placement").update({ acceptance_confirmed_at: new Date().toISOString(), updated_at: new Date().toISOString() }).eq("placement_id", placement.id), "/hte");
  await audit(me, "placement.acceptance_confirmed", "placement", placement.id);
  // Supervisor walk H3 (2026-12-10): name the company, speak to the student directly, and link each role to the student.
  const company = (await getCompany(me.company_id))?.name ?? "The company";
  await notify([student.id], `${company} confirmed your acceptance`, undefined, "/student");
  await notify([adviserUserId], `${company} confirmed the acceptance of ${student.full_name}`, undefined, `/faculty/students/${placement.id}`);
  await notify(await programNoticeReceivers(student.program_id), `${company} confirmed the acceptance of ${student.full_name}`, undefined, `/coordinator/students/${placement.id}`);
  done("/hte", `Acceptance of ${student.full_name} confirmed.`);
}

export async function verifyTimeRecords(form: FormData) {
  const placementId = str(form, "placement_id");
  const back = `/hte/trainees/${placementId}`;
  const { me, placement } = await supervisorPlacement(placementId);
  const ids = form.getAll("dtr_id").map(String).filter(Boolean);
  const undo = str(form, "undo") === "1";
  if (!ids.length) fail(back, "Select at least one day.");
  const { error } = await db()
    .from("dtr")
    .update({
      verified: !undo,
      status: undo ? "pending" : "approved",
      review_reason: null,
      reviewed_at: undo ? null : new Date().toISOString(),
      reviewed_by: undo ? null : me.id,
    })
    .in("dtr_id", ids)
    .eq("placement_id", placement.id);
  if (error) fail(back, error.message);
  await audit(me, undo ? "dtr.unverify" : "dtr.verify", "dtr", null, { days: ids.length });
  done(back, undo ? "Verification removed." : `${ids.length} day${ids.length > 1 ? "s" : ""} approved.`);
}

/** Approves or rejects one DTR day, with an attendance mark. A rejection needs a reason (C1). */
export async function reviewTimeRecord(form: FormData) {
  const placementId = str(form, "placement_id");
  const back = `/hte/trainees/${placementId}`;
  const { me, placement, student } = await supervisorPlacement(placementId);
  const id = str(form, "dtr_id");
  const decision = str(form, "decision");
  if (decision !== "approved" && decision !== "rejected" && decision !== "pending") fail(back, "Choose approve or reject.");
  const attendance = optional(form, "attendance");
  if (attendance && !["present", "late", "absent"].includes(attendance)) fail(back, "Choose a valid attendance mark.");
  const reason = optional(form, "reason");
  // Owner decision C1 (2026-11-16): a rejection must say why.
  if (decision === "rejected" && !reason) fail(back, "Give a reason for rejecting this day, so the student knows what to fix.");
  // Same limit as the form's reason field (HF3, 2026-12-14).
  const longReason = tooLongProblem([["The reason", reason, 300]]);
  if (longReason) fail(back, longReason);

  const { data: row } = await db().from("dtr").select("date").eq("dtr_id", id).eq("placement_id", placement.id).maybeSingle();
  if (!row) fail(back, "That time record was not found.");
  const { error } = await db()
    .from("dtr")
    .update({
      status: decision,
      verified: decision === "approved",
      review_reason: decision === "pending" ? null : reason,
      reviewed_at: decision === "pending" ? null : new Date().toISOString(),
      reviewed_by: decision === "pending" ? null : me.id,
      ...(attendance ? { attendance } : {}),
    })
    .eq("dtr_id", id);
  if (error) fail(back, error.message);
  await audit(me, `dtr.${decision}`, "dtr", id, { attendance, reason: Boolean(reason) });
  if (decision === "rejected") {
    await notify([student.id], `Your time record for ${formatDate(row.date)} was rejected`, reason ?? "Check it with your supervisor, then save the day again.", "/student/reports");
  }
  done(`${back}#dtr-${id}`, decision === "pending" ? "Decision removed." : `Time record ${decision}.`);
}

/** Marks a day late or absent. An absence with no logged time is recorded as a 0-hour day. */
export async function recordAttendance(form: FormData) {
  const placementId = str(form, "placement_id");
  const back = `/hte/trainees/${placementId}`;
  const { me, placement, student } = await supervisorPlacement(placementId);
  const date = str(form, "date");
  const attendance = str(form, "attendance");
  const note = optional(form, "note");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) fail(back, "Pick the date.");
  if (!isCalendarDate(date)) fail(back, "Pick a real date, like 2026-12-01.");
  const longNote = tooLongProblem([["The note", note, 300]]);
  if (longNote) fail(back, longNote);
  if (attendance !== "late" && attendance !== "absent") fail(back, "Choose late or absent.");

  if (date > todayManila()) fail(back, "You can't mark a day that hasn't happened yet.");

  const { data: existing } = await db().from("dtr").select("dtr_id").eq("placement_id", placement.id).eq("date", date).maybeSingle();
  let error: { message: string } | null = null;
  if (existing && attendance === "absent") {
    // An absence on a logged day: the day no longer counts toward hours.
    ({ error } = await db()
      .from("dtr")
      .update({
        attendance,
        attendance_note: note,
        hours: 0,
        time_in: null,
        time_out: null,
        status: "approved",
        verified: true,
        reviewed_at: new Date().toISOString(),
        reviewed_by: me.id,
      })
      .eq("dtr_id", existing.dtr_id));
  } else if (existing) {
    // Late: keep the hours and the review; the note is separate from any rejection reason.
    ({ error } = await db().from("dtr").update({ attendance, attendance_note: note }).eq("dtr_id", existing.dtr_id));
  } else if (attendance === "absent") {
    ({ error } = await db().from("dtr").insert({
      placement_id: placement.id,
      date,
      hours: 0,
      attendance: "absent",
      status: "approved",
      verified: true,
      attendance_note: note,
      reviewed_at: new Date().toISOString(),
      reviewed_by: me.id,
    }));
  } else {
    fail(back, "The trainee has no time record for that day. Ask them to log it first, then mark it late.");
  }
  if (error) fail(back, error.message);
  await audit(me, `attendance.${attendance}`, "placement", placement.id, { date });
  await notify([student.id], `Your supervisor marked ${formatDate(date)} as ${attendance}`, note ?? undefined, "/student/reports");
  done(back, `${formatDate(date)} marked ${attendance}.`);
}

/** Supervisor decision on a weekly journal: approve, reject with an optional reason, or undo. */
export async function verifyJournal(form: FormData) {
  const placementId = str(form, "placement_id");
  const back = `/hte/trainees/${placementId}`;
  const { me, placement, student, adviserUserId } = await supervisorPlacement(placementId);
  const id = str(form, "journal_id");
  const decision = str(form, "undo") === "1" ? "pending" : str(form, "decision") || "approved";
  if (!["approved", "rejected", "pending"].includes(decision)) fail(back, "Choose approve or reject.");
  const reason = decision === "pending" ? null : optional(form, "reason");
  // Owner decision C1 (2026-11-16): a rejection must say why.
  if (decision === "rejected" && !reason) fail(back, "Give a reason for rejecting this journal, so the student knows what to fix.");
  const longReason = tooLongProblem([["The reason", reason, 500]]);
  if (longReason) fail(back, longReason);
  const { data: journal } = await db().from("daily_journal").select("status, week_date").eq("journal_id", id).eq("placement_id", placement.id).maybeSingle();
  if (!journal) fail(back, "Journal not found.");
  if (journal.status === "acknowledged") fail(back, "The adviser already acknowledged this week, so it can't be changed here. Contact the adviser.");
  const { error } = await db()
    .from("daily_journal")
    .update({
      verified_by_rep: decision === "approved",
      rep_status: decision,
      rep_reason: reason,
      rep_reviewed_at: decision === "pending" ? null : new Date().toISOString(),
    })
    .eq("journal_id", id)
    .eq("placement_id", placement.id);
  if (error) fail(back, error.message);
  await audit(me, `journal.rep_${decision}`, "daily_journal", id);
  // Supervisor walk H2 (2026-12-10): name the week, like the adviser's notice (A5).
  if (decision === "rejected") await notify([student.id], `Your supervisor rejected your journal for the week of ${formatDate(journal.week_date)}`, reason ?? undefined, "/student/reports");
  // Adviser walk A4 (2026-12-10): the adviser acts only after this approval, so this is when they are told.
  if (decision === "approved" && journal.status === "submitted") {
    await notify([adviserUserId], `${student.full_name}'s weekly journal is ready for your review`, `Week of ${formatDate(journal.week_date)}`, `/faculty/students/${placement.id}#journal-${id}`);
  }
  done(`${back}#journal-${id}`, decision === "pending" ? "Decision removed." : `Journal ${decision}.`);
}

/**
 * Approve or reject one day or one journal from a form with useActionState. The schema checks
 * the decision and that a rejection has a reason (C1); a problem comes back next to the reason
 * field. A valid form goes on to the same action as before, which saves and redirects.
 */
export async function reviewDayForm(_prev: FormState, form: FormData): Promise<FormState> {
  await requireRole("hte");
  const checked = validate(supervisorDayReviewSchema, form);
  if (checked.state) return checked.state;
  await reviewTimeRecord(form);
  return {};
}

export async function reviewJournalForm(_prev: FormState, form: FormData): Promise<FormState> {
  await requireRole("hte");
  const checked = validate(supervisorReviewSchema, form);
  if (checked.state) return checked.state;
  await verifyJournal(form);
  return {};
}

export async function submitPerformanceEvaluation(form: FormData) {
  const placementId = str(form, "placement_id");
  const back = `/hte/trainees/${placementId}`;
  const { me, placement, student, adviserUserId } = await supervisorPlacement(placementId);
  const criteria = await listCriteria("performance", true);
  const ratings: Record<string, number> = {};
  for (const c of criteria) {
    const v = num(form, `c_${c.id}`);
    if (v === null || !Number.isInteger(v) || v < 1 || v > 5) fail(back, "Rate every item with a whole number from 1 to 5.");
    ratings[c.id] = v;
  }
  const values = Object.values(ratings);
  const average = Math.round((values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0) * 100) / 100;
  // Student walk S1/S6, same form: whole numbers only (above) and comments up to 4,000 characters.
  if ((optional(form, "comments") ?? "").length > 4000) fail(back, "Comments must be 4,000 characters or fewer.");
  const result_enc = sealRecord("performance_evaluation.result_enc", placement.id, { ratings, score: average, remarks: optional(form, "comments") });
  const row = { placement_id: placement.id, rep_id: me.rep_id, result_enc, ratings: null, score: null, remarks: null, date_rated: todayManila() };
  const { data: existing, error: readError } = await db().from("performance_evaluation").select("eval_id, result_enc, score").eq("placement_id", placement.id).maybeSingle();
  if (readError) fail(back, readError.message);
  if (existing && (openRecord("performance_evaluation.result_enc", placement.id, existing.result_enc).failed || ((existing.result_enc ?? null) === null && (existing.score ?? null) === null))) {
    fail(back, INTEGRITY_REFUSAL);
  }
  const { error } = existing
    ? await db().from("performance_evaluation").update(row).eq("eval_id", existing.eval_id)
    : await db().from("performance_evaluation").insert(row);
  if (error) fail(back, error.message);
  await audit(me, "evaluation.performance", "placement", placement.id, undefined, { average });
  // Supervisor walk H3 (2026-12-10): link each role to the student, where the evaluation shows.
  const title = `Performance evaluation submitted for ${student.full_name}`;
  await notify([adviserUserId], title, undefined, `/faculty/students/${placement.id}`);
  await notify(await programNoticeReceivers(student.program_id), title, undefined, `/coordinator/students/${placement.id}`);
  done(back, "Performance evaluation submitted. The adviser and coordinator can see it now.");
}
