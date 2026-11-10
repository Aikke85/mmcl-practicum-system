"use server";

import { randomUUID } from "crypto";
import { revalidatePath } from "next/cache";
import { db, getCompany, getProgram, listCriteria, listStages, profilesByEntity } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { audit, notify } from "@/lib/audit";
import { encryptBytes, sealOptional, sealText } from "@/lib/crypto";
import { check, done, fail, num, optional, str } from "@/lib/flash";
import { ensureCurrentPlacement, loadPlacementBundle, phaseLocks, staffUserIdsFor } from "@/lib/practicum";
import { PHASE_LABEL } from "@/lib/constants";
import { getAssessmentForProgram, recommend } from "@/lib/recommend";
import { listCompanies } from "@/lib/db";
import { readUpload } from "@/lib/files";
import { todayManila } from "@/lib/time";
import type { Placement, Profile } from "@/lib/types";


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
  const saved = await db()
    .from("student")
    .update({
      phone_enc: sealOptional(str(form, "phone")),
      address_enc: sealOptional(str(form, "address")),
      guardian_enc: sealOptional(str(form, "guardian")),
      section: optional(form, "section"),
    })
    .eq("student_id", me.student_id);
  check(saved, "/student/profile");
  await audit(me, "profile.update", "student", me.student_id);
  done("/student/profile", "Profile saved. Personal details are stored encrypted.");
}

export async function submitAssessment(form: FormData) {
  const me = await requireRole("student");
  const back = "/student/assessment";
  const program = await getProgram(me.program_id);
  const assessment = program?.sba_eligible ? await getAssessmentForProgram(me.program_id) : null;
  if (!assessment || !assessment.items.length) fail(back, "Your program has no assessment yet.");

  const answers: Record<string, number> = {};
  const sums: Record<string, { total: number; count: number }> = {};
  for (const item of assessment.items) {
    const value = num(form, `item_${item.id}`);
    if (value === null || value < 1 || value > 5) fail(back, "Answer every item before submitting.");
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
  await audit(me, "assessment.submit", "assessment_result", me.student_id, { clusters: Object.keys(scores).length });
  done("/student/companies", "Assessment saved. Your company recommendations are updated.");
}

export async function requestEndorsement(form: FormData) {
  const back = "/student/endorsements";
  const { me, placement } = await studentContext(back);

  let companyId = optional(form, "company_id");
  const typedName = str(form, "company_name");
  let companyAddress = optional(form, "company_address");
  const recipient = str(form, "recipient_name");
  if (!recipient) fail(back, "Enter who the letter should be addressed to.");

  if (companyId && typedName) fail(back, "Choose a listed company or type a company name, not both.");
  if (companyId) {
    const company = await getCompany(companyId);
    if (!company) fail(back, "That company was not found.");
    companyAddress = companyAddress ?? ([company.address, company.city].filter(Boolean).join(", ") || null);
  } else {
    // A company not on the partner list is recorded without an MOA so the coordinator can route it for approval.
    if (!typedName) fail(back, "Choose a partner company or type the company name.");
    const { data, error } = await db().from("hte_company").insert({ name: typedName, address: companyAddress }).select("hte_id").single();
    if (error || !data) fail(back, `Could not save the company: ${error?.message ?? "unknown error"}`);
    companyId = data.hte_id as string;
    await audit(me, "company.proposed", "hte_company", companyId, { name: typedName });
  }

  const program = await getProgram(me.program_id);
  const limit = program?.max_preferred_hte ?? 3;
  const { data: existing } = await db().from("student_hte_preference").select("rank, status, hte_id").eq("placement_id", placement.id);
  const openRows = (existing ?? []).filter((e) => e.status === "requested" || e.status === "issued");
  if (openRows.some((e) => e.hte_id === companyId)) fail(back, "You already have an open request for this company.");
  const open = openRows.length;
  if (open >= limit) fail(back, `You can have at most ${limit} open endorsement requests. Report the outcome of an earlier one first.`);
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
  if (error) fail(back, error.code === "23505" ? "You already have an open request for this company." : `Could not send the request: ${error.message}`);
  await audit(me, "endorsement.request", "student_hte_preference", created?.preference_id);
  await notify(await staffUserIdsFor(me.program_id), `Endorsement request from ${me.full_name}`, typedName || undefined, "/coordinator/endorsements");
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

  check(await db().from("student_hte_preference").update({ status: outcome }).eq("preference_id", id).eq("status", "issued"), back);
  if (outcome === "accepted" && !placement.company_id) {
    check(await db().from("placement").update({ hte_id: e.hte_id, updated_at: new Date().toISOString() }).eq("placement_id", placement.id), back);
  }
  const company = await getCompany(e.hte_id);
  await audit(me, `endorsement.${outcome}`, "student_hte_preference", id);
  await notify(
    await staffUserIdsFor(me.program_id),
    outcome === "accepted" ? `${me.full_name} was accepted by ${company?.name}` : `${me.full_name} was not accepted by ${company?.name}`,
    undefined,
    `/coordinator/students/${placement.id}`,
  );
  done(back, outcome === "accepted" ? "Great news. Your coordinator has been notified." : "Noted. You can request another endorsement.");
}

export async function uploadSubmission(form: FormData) {
  const back = "/student/requirements";
  const { me, placement } = await studentContext(back);
  const stageId = str(form, "requirement_id");
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) fail(back, "Choose a file to upload.");

  const stage = (await listStages()).find((s) => s.id === stageId);
  if (!stage || !stage.active || !stage.requires_file || (stage.program_id && stage.program_id !== me.program_id)) {
    fail(back, "That requirement does not apply to you.");
  }

  // Same check as the disabled upload button, enforced here too.
  const bundle = await loadPlacementBundle(placement.id);
  const blocking = bundle && phaseLocks(bundle.requirements, bundle.program?.phase_lock ?? false).get(stage!.phase);
  if (blocking) fail(back, `This document opens after your ${PHASE_LABEL[blocking]} documents are approved.`);

  const { data: last } = await db()
    .from("student_stage_submission")
    .select("version, status")
    .eq("placement_id", placement.id)
    .eq("stage_id", stageId)
    .order("version", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (last?.status === "approved") fail(back, "This requirement is already approved.");
  if (last?.status === "pending") fail(back, "Your last upload is still waiting for review. You can upload a new version if it is returned.");

  // The type comes from the file's own bytes, not the browser.
  const upload = await readUpload(file, ["pdf", "jpg", "png", "doc", "docx"]);
  if (upload.error !== null) fail(back, upload.error);

  // Encrypt-then-MAC the file before it leaves the server.
  const { payload, hmac } = encryptBytes(upload.bytes);
  const path = `${placement.id}/${randomUUID()}.bin`;
  const { error: uploadError } = await db().storage.from("documents").upload(path, payload, { contentType: "application/octet-stream" });
  if (uploadError) fail(back, `Upload failed: ${uploadError.message}`);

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
    fail(back, insertError.code === "23505" ? "That file was already uploaded. Refresh the page to see it." : `Could not save the upload: ${insertError.message}`);
  }
  await audit(me, "submission.upload", "student_stage_submission", created?.submission_id, { requirement: stage.title });
  await notify(await staffUserIdsFor(me.program_id), `${me.full_name} submitted ${stage.title}`, undefined, "/coordinator/requirements");
  revalidatePath(back);
  done(back, `${stage.title} uploaded and waiting for review.`);
}

function hoursBetween(timeIn: string, timeOut: string) {
  const [h1, m1] = timeIn.split(":").map(Number);
  const [h2, m2] = timeOut.split(":").map(Number);
  return Math.round(((h2 * 60 + m2 - (h1 * 60 + m1)) / 60) * 100) / 100;
}

/** Daily Time Record entry (OVPAA-030H). Hours come from time in and out when both are given. */
export async function addTimeRecord(form: FormData) {
  const back = "/student/reports";
  const { me, placement } = await studentContext(back);
  if (!placement.company_id) fail(back, "You can log time once you are placed with a company.");
  const date = str(form, "date");
  const timeIn = optional(form, "time_in");
  const timeOut = optional(form, "time_out");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) fail(back, "Pick the date.");
  if (date > todayManila()) fail(back, "You can't log a day that hasn't happened yet.");
  if (placement.start_date && date < placement.start_date) fail(back, `Your training starts on ${placement.start_date}. Pick a date from then on.`);
  if (placement.end_date && date > placement.end_date) fail(back, `Your training ended on ${placement.end_date}. Pick a date within your training period.`);
  if ((timeIn && !timeOut) || (!timeIn && timeOut)) fail(back, "Enter both time in and time out, or leave both blank and enter the hours.");
  let hours = num(form, "hours");
  if (timeIn && timeOut) {
    if (timeOut <= timeIn) fail(back, "Time out must be later than time in. For a shift past midnight, log each calendar day separately.");
    hours = hoursBetween(timeIn, timeOut);
  }
  if (hours === null || hours <= 0 || hours > 24) fail(back, "Enter time in and time out (or the hours) for that day.");

  const { data: existing } = await db().from("dtr").select("dtr_id, verified, status").eq("placement_id", placement.id).eq("date", date).maybeSingle();
  if (existing?.verified || existing?.status === "approved") fail(back, "That day was already approved by your supervisor.");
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
  if (error) fail(back, `Could not save the time record: ${error.message}`);
  await audit(me, "dtr.save", "dtr", saved?.dtr_id ?? null, { date, hours });
  done(back, `Time record for ${date} saved (${hours} h).`);
}

/** Weekly submission of the daily journal (OVPAA-030G). */
export async function submitJournal(form: FormData) {
  const back = "/student/reports";
  const { me, placement } = await studentContext(back);
  if (!placement.company_id) fail(back, "You can submit journals once you are placed with a company.");
  const weekDate = str(form, "week_date");
  const content = str(form, "content");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(weekDate)) fail(back, "Pick the week's start date.");
  if (content.length < 20) fail(back, "Describe the week's work in at least a few sentences.");

  if (weekDate > todayManila()) fail(back, "Pick a week that has started.");
  const { data: existing } = await db().from("daily_journal").select("journal_id, status, rep_status").eq("placement_id", placement.id).eq("week_date", weekDate).maybeSingle();
  // An acknowledged week is final, unless the supervisor rejected it (older records from before the review order was fixed).
  if (existing?.status === "acknowledged" && existing.rep_status !== "rejected") fail(back, "That week was already acknowledged by your adviser.");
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
  await notify([ids.adviser], `${me.full_name} submitted a weekly journal`, `Week of ${weekDate}`, `/faculty/students/${placement.id}`);
  await notify([ids.supervisor], `${me.full_name} submitted a weekly journal`, `Week of ${weekDate}`, `/hte/trainees/${placement.id}`);
  done(back, "Journal submitted.");
}

export async function submitHostEvaluation(form: FormData) {
  const back = "/student/evaluation";
  const { me, placement } = await studentContext(back);
  if (!placement.company_id) fail(back, "You can evaluate your host once you are placed.");
  const criteria = await listCriteria("host", true);
  const ratings: Record<string, number> = {};
  for (const c of criteria) {
    const v = num(form, `c_${c.id}`);
    if (v === null || v < 1 || v > 5) fail(back, "Rate every item from 1 to 5.");
    ratings[c.id] = v;
  }
  const values = Object.values(ratings);
  const average = Math.round((values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0) * 100) / 100;
  const row = { placement_id: placement.id, evaluator_id: me.id, ratings, rating: average, comments: optional(form, "comments") };
  const { data: existing } = await db().from("hte_evaluation").select("hte_eval_id").eq("placement_id", placement.id).maybeSingle();
  const { error } = existing
    ? await db().from("hte_evaluation").update(row).eq("hte_eval_id", existing.hte_eval_id)
    : await db().from("hte_evaluation").insert(row);
  if (error) fail(back, error.message);
  const ids = await assignedUserIds(placement);
  await audit(me, "evaluation.host", "placement", placement.id, { average });
  await notify([ids.adviser, ...(await staffUserIdsFor(me.program_id))], `${me.full_name} submitted the host evaluation`);
  done(back, "Thank you. Your host evaluation was submitted.");
}
