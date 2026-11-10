"use server";

import { randomUUID } from "node:crypto";
import { db, listProfiles } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { announce, audit } from "@/lib/audit";
import { coordinatorRows } from "@/lib/coordinator";
import { encryptBytes } from "@/lib/crypto";
import { readUpload } from "@/lib/files";
import { done, fail, optional, str } from "@/lib/flash";

// Blank forms for checklist items (added 2026-11-10).
// Administrators upload and remove them in Settings > Checklist and documents.
// Coordinators (and admins) download them from /coordinator/checklist and send
// their link to interns, advisers or company supervisors. Downloads go through
// /api/templates/<stage id>, which any signed-in user may open.

const SETTINGS = "/coordinator/settings?tab=checklist";
const CHECKLIST = "/coordinator/checklist";

/** Admin: attach or replace the blank form for one checklist item. */
export async function uploadStageTemplate(form: FormData) {
  const me = await requireRole("admin");
  const stageId = str(form, "stage_id");
  const file = form.get("file");
  if (!stageId) fail(SETTINGS, "Choose a checklist item.");
  if (!(file instanceof File) || file.size === 0) fail(SETTINGS, "Choose the file to upload.");
  const upload = await readUpload(file, ["pdf", "doc", "docx", "jpg", "png"], "The form must be a PDF, Word, JPG or PNG file.");
  if (upload.error !== null) fail(SETTINGS, upload.error);

  const { data: stage } = await db().from("pre_deployment_stage").select("stage_id, stage_name, template_path").eq("stage_id", stageId).maybeSingle();
  if (!stage) fail(SETTINGS, "That checklist item was not found.");

  // Encrypt-then-MAC before the file leaves the server, like every other upload.
  const { payload, hmac } = encryptBytes(upload.bytes);
  const path = `templates/${stageId}/${randomUUID()}.bin`;
  const { error: uploadError } = await db().storage.from("documents").upload(path, payload, { contentType: "application/octet-stream" });
  if (uploadError) fail(SETTINGS, `Upload failed: ${uploadError.message}`);

  const { error } = await db()
    .from("pre_deployment_stage")
    .update({ template_path: path, template_hmac: hmac, template_name: file.name.slice(0, 200), template_mime: upload.mime })
    .eq("stage_id", stageId);
  if (error) {
    await db().storage.from("documents").remove([path]);
    fail(SETTINGS, `Could not save: ${error.message}`);
  }
  if (stage.template_path) await db().storage.from("documents").remove([stage.template_path]);
  await audit(me, "stage_template.upload", "pre_deployment_stage", stageId, { name: file.name });
  done(SETTINGS, `Form uploaded for "${stage.stage_name}".`);
}

/** Admin: remove the blank form from a checklist item. */
export async function removeStageTemplate(form: FormData) {
  const me = await requireRole("admin");
  const stageId = str(form, "stage_id");
  const { data: stage } = await db().from("pre_deployment_stage").select("stage_name, template_path").eq("stage_id", stageId).maybeSingle();
  if (!stage?.template_path) fail(SETTINGS, "That item has no form attached.");
  const { error } = await db()
    .from("pre_deployment_stage")
    .update({ template_path: null, template_hmac: null, template_name: null, template_mime: null })
    .eq("stage_id", stageId);
  if (error) fail(SETTINGS, `Could not save: ${error.message}`);
  await db().storage.from("documents").remove([stage.template_path]);
  await audit(me, "stage_template.remove", "pre_deployment_stage", stageId);
  done(SETTINGS, `Form removed from "${stage.stage_name}".`);
}

const AUDIENCE = {
  students: "my student interns",
  advisers: "practicum advisers in my program",
  supervisors: "company supervisors of my interns",
} as const;

/**
 * Coordinator or admin: send a checklist item's blank form to a group, as an
 * announcement whose link downloads the form. A coordinator reaches only their
 * own program's people for the current term; an admin reaches every program.
 */
export async function sendStageTemplate(form: FormData) {
  const { me, rows } = await coordinatorRows(); // checks coordinator or admin
  const stageId = str(form, "stage_id");
  const target = str(form, "target") as keyof typeof AUDIENCE;
  if (!(target in AUDIENCE)) fail(CHECKLIST, "Choose who receives it.");

  const { data: stage } = await db().from("pre_deployment_stage").select("stage_name, code, program_id, template_path").eq("stage_id", stageId).maybeSingle();
  if (!stage?.template_path) fail(CHECKLIST, "That item has no form to send yet.");
  if (me.role === "coordinator" && stage.program_id && stage.program_id !== me.program_id) fail(CHECKLIST, "That item belongs to another program.");

  let userIds: string[] = [];
  if (target === "students") userIds = rows.map((r) => r.student.id);
  else if (target === "supervisors") userIds = rows.map((r) => r.supervisor?.id).filter((id): id is string => Boolean(id));
  else {
    const advisers = await listProfiles({ role: "faculty", activeOnly: true });
    userIds = advisers.filter((a) => me.role === "admin" || a.program_id === me.program_id).map((a) => a.id);
  }
  userIds = Array.from(new Set(userIds));
  if (userIds.length === 0) fail(CHECKLIST, `No one to send to: there are no ${AUDIENCE[target]} this term.`);

  const name = `${stage.code ? `${stage.code} · ` : ""}${stage.stage_name}`;
  const title = `Form: ${name}`;
  const body = optional(form, "note") ?? "Download the blank form from the link.";
  const error = await announce(me, title, body, `form:${target}`, userIds, `/api/templates/${stageId}`);
  if (error) fail(CHECKLIST, error);
  await audit(me, "stage_template.send", "pre_deployment_stage", stageId, { target, recipients: userIds.length });
  done(CHECKLIST, `Sent "${name}" to ${userIds.length} ${userIds.length === 1 ? "person" : "people"} (${AUDIENCE[target]}).`);
}
