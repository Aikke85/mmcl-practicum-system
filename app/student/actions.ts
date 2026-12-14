"use server";

import { randomUUID } from "crypto";
import { revalidatePath } from "next/cache";
import { db, getCompany, getProgram, listCriteria, listStages, profilesByEntity } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { audit, notify } from "@/lib/audit";
import { encryptBytes, sealOptional, sealText } from "@/lib/crypto";
import { check, done, fail, formatDate, num, optional, str } from "@/lib/flash";
import { ensureCurrentPlacement, loadPlacementBundle, programNoticeReceivers } from "@/lib/practicum";
import { stepLocks } from "@/lib/phases";
import { PHASE_LABEL } from "@/lib/constants";
import { getAssessmentForProgram, recommend, getLatestAssessment, listRetakes } from "@/lib/recommend";
import { canTakeAssessment } from "@/lib/assessment-rules";
import { criterionSections } from "@/lib/company-ratings";
import { listCompanies } from "@/lib/db";
import { readUpload } from "@/lib/files";
import { addDays, dtrHours, mondayOf, todayManila } from "@/lib/time";
import type { Placement, Profile } from "@/lib/types";
import type { FormState } from "@/lib/form-state";
import { fieldError, formError, validate } from "@/lib/validate";
import { dtrSchema, endorsementSchema, journalSchema } from "@/lib/schemas";


async function studentContext(back: string): Promise<{ me: Profile; placement: Placement }> {
  const me = await requireRole("student");
  const placement = await ensureCurrentPlacement(me);
  if (!placement) fail(back, "No active term is set up yet, or your student record is incomplete. Contact your coordinator.");
  return { me, placement };
}

/** users.user_id of the placement's adviser and company supervisor. */
async function assignedUserIds(placement: Placement) {
  const [advisers, reps] = await Promise.all([
    profilesByEntity("faculty", [placement.adviser_id]),
    profilesByEntity("hte", [placement.supervisor_id]),
  ]);
  return { adviser: advisers.get(placement.adviser_id ?? "")?.id ?? null, supervisor: reps.get(placement.supervisor_id ?? "")?.id ?? null };
}

export async function saveProfile(form: FormData) {
  const me = await requireRole("student");
  // Student walk S2: the browser limits these fields; the server now does too, with a plain message.
  const limits: [string, string, number][] = [["phone", "Phone number", 40], ["guardian", "Parent or guardian", 300]];
  // A refused save goes back to the boxes, not the saved view (aike, 2026-12-13).
  for (const [key, label, max] of limits) if (str(form, key).length > max) fail("/student/profile?edit=1", `${label} must be ${max} characters or fewer.`);
  const saved = await db()
    .from("student")
    .update({
      phone_enc: sealOptional(str(form, "phone")),
      // Home address is no longer collected: nobody used it (aike, 2026-12-13). Saving clears an old one.
      address_enc: null,
      guardian_enc: sealOptional(str(form, "guardian")),
      // Section is set by the school (it appears on the SIP report), so students no longer edit it here.
    })
    .eq("student_id", me.student_id);
  check(saved, "/student/profile");
  await audit(me, "profile.update", "student", me.student_id);
  done("/student/profile", "Contact details saved.");
}

export async function submitAssessment(form: FormData) {
  const me = await requireRole("student");
  const back = "/student/assessment";
  const program = await getProgram(me.program_id);
  const assessment = program?.sba_eligible ? await getAssessmentForProgram(me.program_id) : null;
  if (!assessment || !assessment.items.length) fail(back, "Your program has no assessment yet.");
  // ASM-5: one take; another only when the coordinator has reopened it.
  const [latest, retakes] = await Promise.all([getLatestAssessment(me.student_id), listRetakes(me.student_id)]);
  const openRetake = retakes.find((r) => !r.usedAt) ?? null;
  if (!canTakeAssessment({ latest: latest.state, openRetake: Boolean(openRetake) })) fail(back, "You have already taken the skill assessment. Ask your coordinator if something went wrong.");

  const answers: Record<string, number> = {};
  const sums: Record<string, { total: number; count: number }> = {};
  for (const item of assessment.items) {
    const value = num(form, `item_${item.id}`);
    if (value === null || !Number.isInteger(value) || value < 1 || value > 5) fail(back, "Answer every item before submitting. Each answer is a whole number from 1 to 5.");
    answers[item.id] = value;
    sums[item.cluster] ??= { total: 0, count: 0 };
    sums[item.cluster].total += value;
    sums[item.cluster].count += 1;
  }
  const scores = Object.fromEntries(Object.entries(sums).map(([k, v]) => [k, Math.round((v.total / v.count) * 100) / 100]));
  const top = recommend(scores, await listCompanies()).find((r) => r.match !== null);

  // The result is stored only as Encrypt-then-MAC ciphertext; score stays empty on purpose.
  const result_enc = sealText(JSON.stringify({ scores, answers, takenAt: new Date().toISOString() }));
  check(
    await db().from("assessment_result").insert({
      student_id: me.student_id,
      assessment_id: assessment.id,
      recommended_hte_id: top?.company.id ?? null,
      result_enc,
    }),
    back,
  );
  if (openRetake) check(await db().from("assessment_retake").update({ used_at: new Date().toISOString() }).eq("retake_id", openRetake.id), back);
  await audit(me, "assessment.submit", "assessment_result", me.student_id, { clusters: Object.keys(scores).length, retake: Boolean(openRetake) });
  done("/student/companies", "Assessment saved. Your company recommendations are updated.");
}

/** Endorsement request. Used with useActionState: problems come back next to the field. */
export async function requestEndorsement(_prev: FormState, form: FormData): Promise<FormState> {
  const back = "/student/endorsements";
  const { me, placement } = await studentContext(back);
  const checked = validate(endorsementSchema, form);
  if (checked.state) return checked.state;

  // A listed company comes as company_id; "Other company" as a typed name. The location is typed or
  // filled in from the partner company's address, and the student may correct it (aike, 2026-12-13).
  let companyId = checked.data.choice === "__other" ? null : (checked.data.company_id ?? null);
  const typedName = checked.data.choice === "__other" ? (checked.data.company_name ?? "") : "";
  let companyAddress = checked.data.company_address ?? null;
  const recipient = checked.data.recipient_name;

  // PRE-14 (aike, 2026-12-13): a placed student asks only after the coordinator opens it again.
  if (placement.company_id && !placement.new_endorsement_allowed) {
    return formError(form, "You're already placed. Ask your coordinator to open a new request if your placement changes.");
  }

  // Check the limits before anything is written, so a refused request leaves nothing behind.
  const program = await getProgram(me.program_id);
  const limit = program?.max_preferred_hte ?? 3;
  const { data: existing } = await db().from("student_hte_preference").select("rank, status, hte_id").eq("placement_id", placement.id);
  const openRows = (existing ?? []).filter((e) => e.status === "requested" || e.status === "issued");
  if (openRows.length >= limit) return formError(form, `You can have at most ${limit} open endorsement requests. Report the company's answer to an earlier one first.`);

  if (companyId) {
    const company = await getCompany(companyId);
    if (!company) return fieldError(form, "choice", "Choose a company from the list");
    companyAddress = companyAddress ?? ([company.address, company.city].filter(Boolean).join(", ") || null);
  } else {
    // A company not on the partner list is recorded without an MOA so the OSPGE can follow it up.
    // The same name proposed again reuses that record instead of adding a duplicate company.
    // Case-insensitive exact match: escape % and _ so a typed name can't act as a pattern.
    const { data: same } = await db().from("hte_company").select("hte_id").ilike("name", typedName.replace(/[\\%_]/g, "\\$&")).limit(1);
    if (same?.length) {
      companyId = same[0].hte_id as string;
    } else {
      const { data, error } = await db().from("hte_company").insert({ name: typedName, address: companyAddress }).select("hte_id").single();
      if (error || !data) return formError(form, `Could not save the company: ${error?.message ?? "unknown error"}`);
      companyId = data.hte_id as string;
      await audit(me, "company.proposed", "hte_company", companyId, { name: typedName });
    }
  }

  if (openRows.some((e) => e.hte_id === companyId)) return fieldError(form, "choice", "You already have an open request for this company");
  const rank = Math.max(0, ...(existing ?? []).map((e) => Number(e.rank))) + 1;

  const { data: created, error } = await db()
    .from("student_hte_preference")
    .insert({
      placement_id: placement.id,
      hte_id: companyId,
      rank,
      source: optional(form, "source") === "sba_recommended" ? "sba_recommended" : "student",
      recipient_name: recipient,
      recipient_position: optional(form, "recipient_position"),
      company_address: companyAddress,
      status: "requested",
    })
    .select("preference_id")
    .single();
  if (error) return error.code === "23505" ? fieldError(form, "choice", "You already have an open request for this company") : formError(form, `Could not send the request: ${error.message}`);
  await audit(me, "endorsement.request", "student_hte_preference", created?.preference_id);
  await notify(await programNoticeReceivers(me.program_id), `Endorsement request from ${me.full_name}`, typedName || undefined, "/coordinator/endorsements");
  done(back, "Endorsement request sent to your coordinator.");
}

/** A student cancels a request the coordinator hasn't acted on yet, which frees an open-request slot. */
export async function withdrawEndorsement(form: FormData) {
  const back = "/student/endorsements";
  const { me, placement } = await studentContext(back);
  const id = str(form, "endorsement_id");
  const { data: withdrawn, error } = await db()
    .from("student_hte_preference")
    .update({ status: "withdrawn" })
    .eq("preference_id", id)
    .eq("placement_id", placement.id)
    .eq("status", "requested")
    .select("preference_id");
  if (error) fail(back, `Could not withdraw the request: ${error.message}`);
  if (!withdrawn?.length) fail(back, "Only requests still waiting for the coordinator can be withdrawn.");
  await audit(me, "endorsement.withdraw", "student_hte_preference", id);
  done(back, "Request withdrawn.");
}

export async function reportEndorsementOutcome(form: FormData) {
  const back = "/student/endorsements";
  const { me, placement } = await studentContext(back);
  const id = str(form, "endorsement_id");
  const outcome = str(form, "outcome");
  if (outcome !== "accepted" && outcome !== "not_accepted") fail(back, "Choose an outcome.");

  const { data: e } = await db().from("student_hte_preference").select("*").eq("preference_id", id).eq("placement_id", placement.id).maybeSingle();
  if (!e || e.status !== "issued") fail(back, "Only issued endorsements can be updated.");

  check(await db().from("student_hte_preference").update({ status: outcome, answered_at: new Date().toISOString() }).eq("preference_id", id).eq("status", "issued"), back);
  if (outcome === "accepted" && !placement.company_id) {
    check(await db().from("placement").update({ hte_id: e.hte_id, updated_at: new Date().toISOString() }).eq("placement_id", placement.id), back);
  }
  const company = await getCompany(e.hte_id);
  await audit(me, `endorsement.${outcome}`, "student_hte_preference", id);
  await notify(
    await programNoticeReceivers(me.program_id),
    outcome === "accepted" ? `${me.full_name} was accepted by ${company?.name}` : `${me.full_name} was not accepted by ${company?.name}`,
    undefined,
    `/coordinator/students/${placement.id}`,
  );
  done(back, outcome === "accepted" ? "Great news. Your coordinator has been notified." : "Noted. You can request another endorsement.");
}

/** Document upload. Used with useActionState: problems come back next to the file picker. */
export async function uploadSubmission(_prev: FormState, form: FormData): Promise<FormState> {
  const back = "/student/requirements";
  const { me, placement } = await studentContext(back);
  const stageId = str(form, "requirement_id");
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) return fieldError(form, "file", "Choose the file to upload");

  const stage = (await listStages()).find((s) => s.id === stageId);
  if (!stage || !stage.active || !stage.requires_file || (stage.program_id && stage.program_id !== me.program_id)) {
    return formError(form, "That requirement does not apply to you.");
  }

  // Same check as the hidden upload form, enforced here too.
  const bundle = await loadPlacementBundle(placement.id);
  // Waterfall (aike 2026-12-12): every step of the earlier phases, not only their documents.
  const blocking = bundle && stepLocks(bundle.steps, bundle.program?.phase_lock ?? false).get(stage.phase);
  if (blocking) return formError(form, `This document opens after you finish ${PHASE_LABEL[blocking]}.`);

  const { data: last } = await db()
    .from("student_stage_submission")
    .select("version, status")
    .eq("placement_id", placement.id)
    .eq("stage_id", stageId)
    .order("version", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (last?.status === "approved") return formError(form, "This document is already approved.");
  if (last?.status === "pending") return formError(form, "Your last upload is still waiting for review. You can upload a new version if it is returned.");

  // The type comes from the file's own bytes, not the browser.
  const upload = await readUpload(file, ["pdf", "jpg", "png", "doc", "docx"]);
  if (upload.error !== null) return fieldError(form, "file", upload.error);

  // Encrypt-then-MAC the file before it leaves the server.
  const { payload, hmac } = encryptBytes(upload.bytes);
  const path = `${placement.id}/${randomUUID()}.bin`;
  const { error: uploadError } = await db().storage.from("documents").upload(path, payload, { contentType: "application/octet-stream" });
  if (uploadError) return formError(form, `Upload failed: ${uploadError.message}. Try again.`);

  const { data: created, error: insertError } = await db()
    .from("student_stage_submission")
    .insert({
      placement_id: placement.id,
      stage_id: stageId,
      version: (last?.version ?? 0) + 1,
      file_url: path,
      file_name: file.name.slice(0, 200),
      mime_type: upload.mime,
      size_bytes: file.size,
      file_hmac: hmac,
      note: optional(form, "note"),
      status: "pending",
    })
    .select("submission_id")
    .single();
  if (insertError) {
    // Don't leave an orphaned file behind when the record can't be saved (for example a double click).
    await db().storage.from("documents").remove([path]);
    return formError(form, insertError.code === "23505" ? "That file was already uploaded. Refresh the page to see it." : `Could not save the upload: ${insertError.message}`);
  }
  await audit(me, "submission.upload", "student_stage_submission", created?.submission_id, { requirement: stage.title });
  await notify(await programNoticeReceivers(me.program_id), `${me.full_name} submitted ${stage.title}`, undefined, "/coordinator/requirements");
  revalidatePath(back);
  done(back, `${stage.title} uploaded and waiting for review.`);
}

/**
 * Daily Time Record entry (OVPAA-030H). Hours come from time in and out when both are given.
 * Used with useActionState: a problem comes back as a message next to the field (GOV.UK pattern),
 * a save redirects with ?ok= as before.
 */
export async function addTimeRecord(_prev: FormState, form: FormData): Promise<FormState> {
  const back = "/student/reports";
  const { me, placement } = await studentContext(back);
  if (!placement.company_id) return formError(form, "You can log time once you are placed with a company.");
  const checked = validate(dtrSchema, form);
  if (checked.state) return checked.state;
  const { date, time_in: timeIn = null, time_out: timeOut = null } = checked.data;
  if (date > todayManila()) return fieldError(form, "date", "The date must be today or in the past");
  if (placement.start_date && date < placement.start_date) return fieldError(form, "date", `The date must be on or after your training start, ${formatDate(placement.start_date)}`);
  if (placement.end_date && date > placement.end_date) return fieldError(form, "date", `The date must be on or before your training end, ${formatDate(placement.end_date)}`);
  let hours = checked.data.hours ?? null;
  if (timeIn && timeOut) {
    hours = dtrHours(timeIn, timeOut); // lunch break rule lives in lib/time.ts
    if (hours <= 0) return fieldError(form, "time_out", "The day must be longer than 1 hour. The 1-hour lunch break is always taken off");
  }
  if (hours === null) return fieldError(form, "time_in", "Enter time in and time out");

  const { data: existing } = await db().from("dtr").select("dtr_id, verified, status").eq("placement_id", placement.id).eq("date", date).maybeSingle();
  if (existing?.verified || existing?.status === "approved") return fieldError(form, "date", "That day was already approved by your supervisor, so it can't be changed");
  // One row per day: saving again (including a rejected day) updates it and sends it back for review.
  // The upsert on (placement_id, date) means a double click can't create a second row.
  const { data: saved, error } = await db()
    .from("dtr")
    .upsert(
      { placement_id: placement.id, date, time_in: timeIn, time_out: timeOut, hours, status: "pending", verified: false, review_reason: null, reviewed_at: null, reviewed_by: null },
      { onConflict: "placement_id,date" },
    )
    .select("dtr_id")
    .single();
  if (error) return formError(form, `Could not save the time record: ${error.message}`);
  await audit(me, "dtr.save", "dtr", saved?.dtr_id ?? null, { date, hours });
  done(back, `Time record for ${formatDate(date)} saved (${hours} h).`);
}

/** Weekly submission of the daily journal (OVPAA-030G). Used with useActionState, like addTimeRecord. */
export async function submitJournal(_prev: FormState, form: FormData): Promise<FormState> {
  const back = "/student/reports";
  const { me, placement } = await studentContext(back);
  if (!placement.company_id) return formError(form, "You can submit journals once you are placed with a company.");
  const checked = validate(journalSchema, form);
  if (checked.state) return checked.state;
  const { content } = checked.data;
  // Student walk S3/S5: the form asks for the Monday; any other day counts as its week, and the week must overlap the training.
  const weekDate = mondayOf(checked.data.week_date);
  if (placement.start_date && addDays(weekDate, 6) < placement.start_date) return fieldError(form, "week_date", `That week ends before your training start, ${formatDate(placement.start_date)}`);
  if (placement.end_date && weekDate > placement.end_date) return fieldError(form, "week_date", `That week starts after your training end, ${formatDate(placement.end_date)}`);

  if (weekDate > todayManila()) return fieldError(form, "week_date", "The week must have started already");
  const { data: existing } = await db().from("daily_journal").select("journal_id, status, rep_status").eq("placement_id", placement.id).eq("week_date", weekDate).maybeSingle();
  // An acknowledged week is final, unless the supervisor rejected it (older records from before the review order was fixed).
  if (existing?.status === "acknowledged" && existing.rep_status !== "rejected") return fieldError(form, "week_date", "Your adviser already acknowledged that week, so it can't be changed");
  // One journal per week; resubmitting resets both reviews. Upsert so a double click can't make two.
  check(
    await db()
      .from("daily_journal")
      .upsert(
        {
          placement_id: placement.id,
          week_date: weekDate,
          content,
          status: "submitted",
          verified_by_rep: false,
          rep_status: "pending",
          rep_reason: null,
          rep_reviewed_at: null,
          adviser_remarks: null,
          reviewed_at: null,
          submitted_at: new Date().toISOString(),
        },
        { onConflict: "placement_id,week_date" },
      ),
    back,
  );
  const ids = await assignedUserIds(placement);
  await audit(me, "journal.submit", "daily_journal", existing?.journal_id ?? null, { week_date: weekDate });
  // Adviser walk A4: with a supervisor, the adviser is told when the supervisor approves the week (app/hte/actions.ts).
  if (!placement.supervisor_id) await notify([ids.adviser], `${me.full_name} submitted a weekly journal`, `Week of ${formatDate(weekDate)}`, `/faculty/students/${placement.id}`);
  await notify([ids.supervisor], `${me.full_name} submitted a weekly journal`, `Week of ${formatDate(weekDate)}`, `/hte/trainees/${placement.id}`);
  done(back, `Journal for the week of ${formatDate(weekDate)} submitted.`);
}

export async function submitHostEvaluation(form: FormData) {
  const back = "/student/evaluation";
  const { me, placement } = await studentContext(back);
  if (!placement.company_id) fail(back, "You can rate your company once you are placed.");
  if (!["deployed", "completed", "not_completed"].includes(placement.status)) fail(back, "Rating your company opens when your practicum is underway.");
  const criteria = await listCriteria("host", true);
  // OVPAA-030K: 5 to 1, or NA (stored as null, left out of the average).
  const ratings: Record<string, number | null> = {};
  for (const c of criteria) {
    if (str(form, `c_${c.id}`) === "NA") {
      ratings[c.id] = null;
      continue;
    }
    const v = num(form, `c_${c.id}`);
    if (v === null || !Number.isInteger(v) || v < 1 || v > 5) fail(back, "Answer every statement: 5 to 1, or NA.");
    ratings[c.id] = v;
  }
  const values = Object.values(ratings).filter((v): v is number => v !== null);
  if (!values.length) fail(back, "Rate at least one statement from 5 to 1.");
  const average = Math.round((values.reduce((a, b) => a + b, 0) / values.length) * 100) / 100;
  // One comment box per part of the form; `comments` keeps them joined for every display.
  // Student walk S6: each box stops at 4,000 characters; the server says so too.
  const sectionComments: Record<string, string> = {};
  criterionSections(criteria).forEach((g, i) => {
    const text = optional(form, `comments_${i}`);
    if (text && text.length > 4000) fail(back, "Each comment must be 4,000 characters or fewer.");
    if (text) sectionComments[g.section ?? "Comments"] = text;
  });
  const parts = Object.entries(sectionComments);
  const comments = parts.length === 1 && parts[0][0] === "Comments" ? parts[0][1] : parts.map(([section, text]) => `${section}\n${text}`).join("\n\n") || null;
  const row = { placement_id: placement.id, evaluator_id: me.id, ratings, rating: average, comments, section_comments: parts.length ? sectionComments : null };
  const { data: existing } = await db().from("hte_evaluation").select("hte_eval_id").eq("placement_id", placement.id).maybeSingle();
  const { error } = existing
    ? await db().from("hte_evaluation").update(row).eq("hte_eval_id", existing.hte_eval_id)
    : await db().from("hte_evaluation").insert(row);
  if (error) fail(back, error.message);
  const ids = await assignedUserIds(placement);
  await audit(me, "evaluation.host", "placement", placement.id, { average });
  // Student walk F3 (2026-12-14): link each role to the student, where the rating shows.
  const title = `${me.full_name} submitted the host evaluation`;
  await notify([ids.adviser], title, undefined, `/faculty/students/${placement.id}`);
  await notify(await programNoticeReceivers(me.program_id), title, undefined, `/coordinator/students/${placement.id}`);
  done(back, "Thank you. Your rating was saved.");
}
