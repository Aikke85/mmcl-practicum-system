"use server";

import { randomUUID } from "crypto";
import { revalidatePath } from "next/cache";
import { db, getCompany, getProgram, listCriteria, listStages, profilesByEntity } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { audit, notify } from "@/lib/audit";
import { encryptBytes, sealOptional, sealText } from "@/lib/crypto";
import { done, fail, num, optional, str } from "@/lib/flash";
import { ensureCurrentPlacement, loadPlacementBundle, phaseLocks, staffUserIdsFor } from "@/lib/practicum";
import { PHASE_LABEL } from "@/lib/constants";
import { getAssessmentForProgram, recommend } from "@/lib/recommend";
import { listCompanies } from "@/lib/db";
import type { Placement, Profile } from "@/lib/types";

const MAX_FILE_BYTES = 10 * 1024 * 1024;
const ALLOWED_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];

async function studentContext(back: string): Promise<{ me: Profile; placement: Placement }> {
  const me = await requireRole("student");
  const placement = await ensureCurrentPlacement(me);
  if (!placement) fail(back, "No active term is set up yet, or your student record is incomplete. Contact your coordinator.");
  return { me, placement };
}

/** users.user_id of the placement's adviser and HTE supervisor. */
async function assignedUserIds(placement: Placement) {
  const [advisers, reps] = await Promise.all([
    profilesByEntity("faculty", [placement.adviser_id]),
    profilesByEntity("hte", [placement.supervisor_id]),
  ]);
  return { adviser: advisers.get(placement.adviser_id ?? "")?.id ?? null, supervisor: reps.get(placement.supervisor_id ?? "")?.id ?? null };
}

export async function saveProfile(form: FormData) {
  const me = await requireRole("student");
  await db()
    .from("student")
    .update({
      phone_enc: sealOptional(str(form, "phone")),
      address_enc: sealOptional(str(form, "address")),
      guardian_enc: sealOptional(str(form, "guardian")),
      section: optional(form, "section"),
    })
    .eq("student_id", me.student_id);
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
  await db().from("assessment_result").insert({
    student_id: me.student_id,
    assessment_id: assessment.id,
    recommended_hte_id: top?.company.id ?? null,
    result_enc,
  });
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

  if (companyId) {
    const company = await getCompany(companyId);
    if (!company) fail(back, "That company was not found.");
    companyAddress = companyAddress ?? ([company.address, company.city].filter(Boolean).join(", ") || null);
  } else {
    // A company not on the partner list is recorded without an MOA so the coordinator can route it for approval.
    if (!typedName) fail(back, "Choose a partner company or type the company name.");
    const { data } = await db().from("hte_company").insert({ name: typedName, address: companyAddress }).select("hte_id").single();
    companyId = data!.hte_id as string;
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

  const { data: created } = await db()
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
  await audit(me, "endorsement.request", "student_hte_preference", created?.preference_id);
  await notify(await staffUserIdsFor(me.program_id), `Endorsement request from ${me.full_name}`, typedName || undefined, "/coordinator/endorsements");
  done(back, "Endorsement request sent to your coordinator.");
}

export async function reportEndorsementOutcome(form: FormData) {
  const back = "/student/endorsements";
  const { me, placement } = await studentContext(back);
  const id = str(form, "endorsement_id");
  const outcome = str(form, "outcome");
  if (outcome !== "accepted" && outcome !== "not_accepted") fail(back, "Choose an outcome.");

  const { data: e } = await db().from("student_hte_preference").select("*").eq("preference_id", id).eq("placement_id", placement.id).maybeSingle();
  if (!e || e.status !== "issued") fail(back, "Only issued endorsements can be updated.");

  await db().from("student_hte_preference").update({ status: outcome }).eq("preference_id", id);
  if (outcome === "accepted" && !placement.company_id) {
    await db().from("placement").update({ hte_id: e.hte_id, updated_at: new Date().toISOString() }).eq("placement_id", placement.id);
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
  if (file.size > MAX_FILE_BYTES) fail(back, "Files must be 10 MB or smaller.");
  if (file.type && !ALLOWED_TYPES.includes(file.type)) fail(back, "Upload a PDF, JPG, PNG, or Word file.");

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

  // Encrypt-then-MAC the file before it leaves the server.
  const { payload, hmac } = encryptBytes(Buffer.from(await file.arrayBuffer()));
  const path = `${placement.id}/${randomUUID()}.bin`;
  const { error: uploadError } = await db().storage.from("documents").upload(path, payload, { contentType: "application/octet-stream" });
  if (uploadError) fail(back, `Upload failed: ${uploadError.message}`);

  const { data: created } = await db()
    .from("student_stage_submission")
    .insert({
      placement_id: placement.id,
      stage_id: stageId,
      version: (last?.version ?? 0) + 1,
      file_url: path,
      file_name: file.name.slice(0, 200),
      mime_type: file.type || null,
      size_bytes: file.size,
      file_hmac: hmac,
      note: optional(form, "note"),
      status: "pending",
    })
    .select("submission_id")
    .single();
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
  let hours = num(form, "hours");
  if (timeIn && timeOut) hours = hoursBetween(timeIn, timeOut);
  if (hours === null || hours <= 0 || hours > 24) fail(back, "Enter time in and time out (or the hours) for that day.");

  const { data: existing } = await db().from("dtr").select("*").eq("placement_id", placement.id).eq("date", date).maybeSingle();
  if (existing?.verified || existing?.status === "approved") fail(back, "That day was already approved by your supervisor.");
  // Saving a day again (including a rejected one) sends it back for review.
  const { error } = existing
    ? await db()
        .from("dtr")
        .update({ time_in: timeIn, time_out: timeOut, hours, status: "pending", review_reason: null, reviewed_at: null, reviewed_by: null })
        .eq("dtr_id", existing.dtr_id)
    : await db().from("dtr").insert({ placement_id: placement.id, date, time_in: timeIn, time_out: timeOut, hours });
  if (error) fail(back, error.message);
  await audit(me, "dtr.save", "dtr", existing?.dtr_id ?? null, { date, hours });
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

  const { data: existing } = await db().from("daily_journal").select("journal_id, status").eq("placement_id", placement.id).eq("week_date", weekDate).maybeSingle();
  if (existing?.status === "acknowledged") fail(back, "That week was already acknowledged by your adviser.");
  if (existing) {
    await db()
      .from("daily_journal")
      .update({
        content,
        status: "submitted",
        verified_by_rep: false,
        rep_status: "pending",
        rep_reason: null,
        rep_reviewed_at: null,
        adviser_remarks: null,
        reviewed_at: null,
        submitted_at: new Date().toISOString(),
      })
      .eq("journal_id", existing.journal_id);
  } else {
    await db().from("daily_journal").insert({ placement_id: placement.id, week_date: weekDate, content });
  }
  const ids = await assignedUserIds(placement);
  await audit(me, "journal.submit", "daily_journal", existing?.journal_id ?? null, { week_date: weekDate });
  await notify([ids.adviser, ids.supervisor], `${me.full_name} submitted a weekly journal`, `Week of ${weekDate}`);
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
