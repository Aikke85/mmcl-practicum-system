"use server";

import { randomUUID } from "crypto";
import { db, getPlacement, profilesByEntity, queryPlacements } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { announce, audit, notify } from "@/lib/audit";
import { encryptBytes } from "@/lib/crypto";
import { INTEGRITY_REFUSAL, sealRecord } from "@/lib/sealed";
import { readUpload } from "@/lib/files";
import { check, done, fail, formatDate, optional, str } from "@/lib/flash";
import { getCurrentTerm, programNoticeReceivers } from "@/lib/practicum";
import { todayManila } from "@/lib/time";
import { isCalendarDate, tooLongProblem } from "@/lib/settings-rules";
import type { Placement, Profile } from "@/lib/types";

async function adviserPlacement(placementId: string, back: string): Promise<{ me: Profile; placement: Placement; student: Profile }> {
  const me = await requireRole("faculty");
  const placement = await getPlacement(placementId);
  if (!placement || !me.adviser_id || placement.adviser_id !== me.adviser_id) fail(back, "That student is not assigned to you.");
  const student = (await profilesByEntity("student", [placement.student_id])).get(placement.student_id);
  if (!student) fail(back, "Student record not found.");
  return { me, placement, student };
}

export async function reviewJournal(form: FormData) {
  const placementId = str(form, "placement_id");
  const back = `/faculty/students/${placementId}`;
  const { me, placement, student } = await adviserPlacement(placementId, back);
  const decision = str(form, "decision");
  const remarks = optional(form, "remarks");
  if (decision !== "acknowledged" && decision !== "returned") fail(back, "Choose acknowledge or return.");
  if (decision === "returned" && !remarks) fail(back, "Add a remark explaining what to fix.");
  // Overnight sweep 2026-12-11: the boxes' limits are checked on the server too.
  const longRemarks = tooLongProblem([["Remarks", remarks, 1000]]);
  if (longRemarks) fail(back, longRemarks);

  const journalId = str(form, "journal_id");
  const { data: journal } = await db().from("daily_journal").select("status, rep_status, week_date").eq("journal_id", journalId).eq("placement_id", placement.id).maybeSingle();
  if (!journal) fail(back, "Journal not found.");
  if (journal.status !== "submitted") fail(back, "That journal was already reviewed.");
  // Working decision (A3, 2026-11-06): when the student has an company supervisor, the
  // supervisor approves the week before the adviser acknowledges it. Otherwise a
  // supervisor rejection after the acknowledgement left the student unable to fix it.
  if (decision === "acknowledged" && placement.supervisor_id && journal.rep_status !== "approved") {
    fail(back, "Wait for the company supervisor to approve this week before acknowledging it. You can still return it with remarks.");
  }
  const { error } = await db()
    .from("daily_journal")
    .update({ status: decision, adviser_remarks: remarks, reviewed_at: new Date().toISOString() })
    .eq("journal_id", journalId)
    .eq("placement_id", placement.id);
  if (error) fail(back, error.message);
  await audit(me, `journal.${decision}`, "daily_journal", journalId);
  // Adviser walk A5: the notice names the week, so the student knows which one.
  const week = formatDate(journal.week_date);
  await notify([student.id], decision === "acknowledged" ? `Your journal for the week of ${week} was acknowledged` : `Your journal for the week of ${week} was returned`, remarks ?? undefined, "/student/reports");
  done(back, decision === "acknowledged" ? "Journal acknowledged." : "Journal returned to the student.");
}

export async function logVisit(form: FormData) {
  const placementId = str(form, "placement_id");
  const back = `/faculty/students/${placementId}`;
  const { me, placement } = await adviserPlacement(placementId, back);
  const visitDate = str(form, "visit_date");
  const mode = str(form, "mode");
  const observations = str(form, "observations");
  const endorse = str(form, "endorse_next_batch") || "undecided";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(visitDate)) fail(back, "Enter the visit date.");
  if (!isCalendarDate(visitDate)) fail(back, "Enter a real visit date, like 2026-12-01.");
  // Adviser walk A6: a visit is logged after it happens (same rule as the time record and the journal).
  if (visitDate > todayManila()) fail(back, "The visit date can't be in the future. Log the visit after it happens.");
  if (!["on-site", "online", "phone"].includes(mode)) fail(back, "Choose how the visit was done.");
  if (observations.length < 10) fail(back, "Write your observations.");
  if (!["yes", "no", "undecided"].includes(endorse)) fail(back, "Choose a recommendation.");
  const longField = tooLongProblem([["Observations", observations, 4000], ["Supervisor feedback", optional(form, "supervisor_feedback"), 4000], ["Company strengths", optional(form, "company_strengths"), 4000]]);
  if (longField) fail(back, longField);

  // Optional proof of visit (photo, screenshot or recording link document), stored encrypted.
  let proof: { proof_url: string; proof_hmac: string; proof_name: string } | null = null;
  const file = form.get("proof");
  if (file instanceof File && file.size > 0) {
    const upload = await readUpload(file, ["pdf", "jpg", "png", "doc", "docx"], "The proof must be a PDF, JPG, PNG, or Word file.");
    if (upload.error !== null) fail(back, upload.error);
    const { payload, hmac } = encryptBytes(upload.bytes);
    const path = `${placement.id}/visit-${randomUUID()}.bin`;
    const { error } = await db().storage.from("documents").upload(path, payload, { contentType: "application/octet-stream" });
    if (error) fail(back, `Upload failed: ${error.message}`);
    proof = { proof_url: path, proof_hmac: hmac, proof_name: file.name.slice(0, 200) };
  }

  const { data, error: insertError } = await db()
    .from("progress_report")
    .insert({
      placement_id: placement.id,
      adviser_id: me.adviser_id,
      visit_date: visitDate,
      mode,
      remarks: observations,
      supervisor_feedback: optional(form, "supervisor_feedback"),
      company_strengths: optional(form, "company_strengths"),
      endorse_next_batch: endorse,
      ...(proof ?? {}),
    })
    .select("report_id")
    .single();
  if (insertError) {
    if (proof) await db().storage.from("documents").remove([proof.proof_url]);
    fail(back, `Could not save the visit: ${insertError.message}`);
  }
  await audit(me, "visit.log", "progress_report", data?.report_id, { mode, endorse_next_batch: endorse });
  done(back, "Visit logged.");
}

export async function submitAdviserEvaluation(form: FormData) {
  const placementId = str(form, "placement_id");
  const back = `/faculty/students/${placementId}`;
  const { me, placement, student } = await adviserPlacement(placementId, back);
  if (placement.integrity_failed.includes("adviser_eval")) fail(back, INTEGRITY_REFUSAL);
  const result = str(form, "adviser_eval");
  if (result !== "P" && result !== "F" && result !== "C") fail(back, "Choose Pass, Fail, or Continuing.");
  const longNotes = tooLongProblem([["Notes", optional(form, "adviser_eval_notes"), 2000]]);
  if (longNotes) fail(back, longNotes);

  const saved = await db()
    .from("placement")
    .update({
      adviser_eval_enc: sealRecord("placement.adviser_eval_enc", placement.id, { result, notes: optional(form, "adviser_eval_notes") }),
      adviser_eval: null,
      adviser_eval_notes: null,
      adviser_eval_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq("placement_id", placement.id);
  check(saved, back);
  await audit(me, "adviser_evaluation.submit", "placement", placement.id, undefined, { result, previous: placement.adviser_eval });
  await notify(await programNoticeReceivers(student.program_id), `Adviser evaluation submitted for ${student.full_name}`, undefined, `/coordinator/students/${placement.id}`);
  done(back, "Evaluation submitted to the coordinator.");
}

/** Announcement to the adviser's own advisees for the current term. */
export async function postAdviseeAnnouncement(form: FormData) {
  const me = await requireRole("faculty");
  const back = "/faculty/announcements";
  const title = str(form, "title");
  if (!title) fail(back, "Write a title.");
  const longField = tooLongProblem([["Title", title, 150], ["Message", optional(form, "body"), 2000]]);
  if (longField) fail(back, longField);
  const term = await getCurrentTerm();
  if (!term || !me.adviser_id) fail(back, "No current term, or your adviser record is incomplete.");
  const placements = await queryPlacements({ termId: term.id, adviserId: me.adviser_id! });
  const students = await profilesByEntity("student", placements.map((p) => p.student_id));
  const userIds = Array.from(students.values()).map((p) => p.id);
  if (!userIds.length) fail(back, "You have no advisees this term.");
  const error = await announce(me, title, optional(form, "body"), "advisees", userIds, "/student");
  if (error) fail(back, error);
  await audit(me, "announcement.advisees", "announcement", null, { title, recipients: userIds.length });
  done(back, `Sent to ${userIds.length} advisee${userIds.length === 1 ? "" : "s"}.`);
}
