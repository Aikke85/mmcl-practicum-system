"use server";

import { db, getPlacement, getProfile, listStages, profilesByEntity } from "@/lib/db";
import { requireRole, requireStaff } from "@/lib/auth";
import { staffCovers } from "@/lib/access";
import { announce, audit, notify } from "@/lib/audit";
import { CLUSTERS, STATUSES, STATUS_LABEL } from "@/lib/constants";
import { back as backPath, check, done, fail, num, optional, str } from "@/lib/flash";
import { ensureCurrentPlacement, ensurePlacementsForTerm, getCurrentTerm, loadPlacementBundle, missingRequirements } from "@/lib/practicum";
import type { Placement, PlacementStatus, Profile, Role } from "@/lib/types";

const ROLES: Role[] = ["student", "faculty", "coordinator", "hte", "admin", "ospge"];

async function staffPlacement(placementId: string, back: string): Promise<{ me: Profile; placement: Placement; student: Profile }> {
  const me = await requireStaff();
  const placement = await getPlacement(placementId);
  if (!placement || !(await staffCovers(me, placement.student_id))) fail(back, "That student is outside your program.");
  const student = (await profilesByEntity("student", [placement.student_id])).get(placement.student_id);
  if (!student) fail(back, "Student record not found.");
  return { me, placement, student };
}

async function adviserInProgram(adviserId: string, programId: string | null) {
  if (!programId) return false;
  const { data } = await db().from("faculty_adviser").select("program_id").eq("adviser_id", adviserId).maybeSingle();
  return data?.program_id === programId;
}

async function supervisorAtCompany(repId: string, companyId: string) {
  const { data } = await db().from("hte_representative").select("hte_id").eq("rep_id", repId).maybeSingle();
  return data?.hte_id === companyId;
}

async function userIdOf(role: "faculty" | "hte", entityId: string | null) {
  if (!entityId) return null;
  return (await profilesByEntity(role, [entityId])).get(entityId)?.id ?? null;
}

// ------------------------------------------------------------------ accounts

type NewUser = {
  role: Role;
  name: string;
  email: string;
  password: string;
  program_id: string | null;
  student_number: string | null;
  section: string | null;
  year_level: number | null;
  hte_id: string | null;
  position: string | null;
  max_load: number | null;
};

/** Creates the Supabase Auth user, the users row and the role row. Returns an error message or null. */
async function createUser(me: Profile, u: NewUser): Promise<string | null> {
  const { data, error } = await db().auth.admin.createUser({ email: u.email, password: u.password, email_confirm: true });
  if (error || !data.user) return error?.message ?? "Could not create the account.";
  const id = data.user.id;
  const rollback = async (message: string) => {
    await db().from("users").delete().eq("user_id", id);
    await db().auth.admin.deleteUser(id);
    return message;
  };

  const { error: userError } = await db().from("users").insert({ user_id: id, name: u.name, email: u.email, role: u.role, status: "active" });
  if (userError) return rollback(userError.message);

  let roleError: { message: string } | null = null;
  if (u.role === "student") {
    ({ error: roleError } = await db()
      .from("student")
      .insert({ user_id: id, program_id: u.program_id, student_number: u.student_number, section: u.section, year_level: u.year_level }));
  } else if (u.role === "faculty") {
    ({ error: roleError } = await db().from("faculty_adviser").insert({ user_id: id, program_id: u.program_id, max_load: u.max_load ?? 5 }));
  } else if (u.role === "coordinator") {
    ({ error: roleError } = await db().from("practicum_coordinator").insert({ user_id: id, program_id: u.program_id }));
  } else if (u.role === "hte") {
    ({ error: roleError } = await db().from("hte_representative").insert({ user_id: id, hte_id: u.hte_id, position: u.position }));
  } else if (u.role === "admin") {
    ({ error: roleError } = await db().from("admin").insert({ user_id: id }));
  }
  if (roleError) return rollback(roleError.message);

  if (u.role === "student") {
    const profile = await getProfile(id);
    if (profile) await ensureCurrentPlacement(profile);
  }
  await audit(me, "account.create", "users", id, { role: u.role, email: u.email });
  return null;
}

function checkPassword(password: string) {
  return password.length < 8 ? "Passwords need at least 8 characters." : null;
}

export async function createAccount(form: FormData) {
  const me = await requireStaff();
  const back = "/coordinator/accounts";
  const role = str(form, "role") as Role;
  if (!ROLES.includes(role)) fail(back, "Choose a role.");
  if (me.role === "coordinator" && (role === "coordinator" || role === "admin" || role === "ospge")) fail(back, "Only an administrator can create coordinator, OSPGE and admin accounts.");
  const email = str(form, "email").toLowerCase();
  const name = str(form, "full_name");
  const password = str(form, "password");
  if (!name || !email) fail(back, "Name and email are required.");
  const pwError = checkPassword(password);
  if (pwError) fail(back, pwError);

  const programId = me.role === "coordinator" ? me.program_id : optional(form, "program_id");
  if (["student", "faculty", "coordinator"].includes(role) && !programId) fail(back, "Choose a program.");
  const studentNumber = optional(form, "student_no");
  if (role === "student" && !studentNumber) fail(back, "Students need a student number.");
  const hteId = optional(form, "company_id");
  if (role === "hte" && !hteId) fail(back, "Company supervisors need a company.");

  const error = await createUser(me, {
    role,
    name,
    email,
    password,
    program_id: role === "hte" || role === "admin" || role === "ospge" ? null : programId,
    student_number: studentNumber,
    section: optional(form, "section"),
    year_level: num(form, "year_level"),
    hte_id: role === "hte" ? hteId : null,
    position: optional(form, "position"),
    max_load: num(form, "max_load"),
  });
  if (error) fail(back, error);
  done(back, `Account created for ${name}. Share the email and temporary password with them.`);
}

/** Bulk student import. One student per line: full name, email, student number, section. */
export async function importStudents(form: FormData) {
  const me = await requireStaff();
  const back = "/coordinator/accounts";
  const programId = me.role === "coordinator" ? me.program_id : optional(form, "program_id");
  const password = str(form, "password");
  if (!programId) fail(back, "Choose the program for these students.");
  const pwError = checkPassword(password);
  if (pwError) fail(back, pwError);

  const lines = str(form, "rows")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (!lines.length) fail(back, "Paste at least one line.");
  if (lines.length > 200) fail(back, "Import up to 200 students at a time.");

  // Re-running an import that timed out partway skips the students already created.
  const emails = lines.map((l) => (l.split(",")[1] ?? "").trim().toLowerCase()).filter((e) => e.includes("@"));
  const { data: existingUsers } = emails.length ? await db().from("users").select("email").in("email", emails) : { data: [] };
  const already = new Set((existingUsers ?? []).map((u) => String(u.email).toLowerCase()));

  const errors: string[] = [];
  let created = 0;
  let skipped = 0;
  for (const line of lines) {
    const [name, email, studentNo, section] = line.split(",").map((s) => s?.trim() ?? "");
    if (!name || !email?.includes("@") || !studentNo) {
      errors.push(`"${line}": needs a name, an email and a student number`);
      continue;
    }
    if (already.has(email.toLowerCase())) {
      skipped += 1;
      continue;
    }
    const error = await createUser(me, {
      role: "student",
      name,
      email: email.toLowerCase(),
      password,
      program_id: programId,
      student_number: studentNo,
      section: section || null,
      year_level: null,
      hte_id: null,
      position: null,
      max_load: null,
    });
    if (error) errors.push(`${email}: ${error}`);
    else created += 1;
  }
  const skippedText = skipped ? ` Skipped ${skipped} already registered.` : "";
  if (errors.length) fail(back, `Created ${created}.${skippedText} Problems: ${errors.slice(0, 5).join("; ")}${errors.length > 5 ? "; …" : ""}`);
  done(back, `Created ${created} student accounts.${skippedText}`);
}

/** Whether an company supervisor has supervised a trainee from the program (any term). */
async function supervisesProgram(repId: string | null, programId: string | null) {
  if (!repId || !programId) return false;
  const { data: placements } = await db().from("placement").select("student_id").eq("rep_id", repId);
  const studentIds = Array.from(new Set((placements ?? []).map((p) => p.student_id as string)));
  if (!studentIds.length) return false;
  const { count } = await db()
    .from("student")
    .select("student_id", { count: "exact", head: true })
    .in("student_id", studentIds)
    .eq("program_id", programId);
  return (count ?? 0) > 0;
}

/**
 * Admins manage every account. Coordinators manage students and advisers of their
 * own program, and company supervisors only when one of the program's students is
 * assigned to them (so a coordinator can't take over another program's supervisor).
 */
async function canManageAccount(me: Profile, target: Profile | null) {
  if (!target) return false;
  if (me.role === "admin") return true;
  if (target.role === "admin" || target.role === "coordinator") return false;
  if (target.role === "hte") return supervisesProgram(target.rep_id, me.program_id);
  return Boolean(me.program_id) && target.program_id === me.program_id;
}

export async function setAccountActive(form: FormData) {
  const me = await requireStaff();
  const back = "/coordinator/accounts";
  const id = str(form, "id");
  const active = str(form, "active") === "1";
  if (id === me.id) fail(back, "You can't deactivate your own account.");
  if (!(await canManageAccount(me, await getProfile(id)))) fail(back, "You can't change that account.");
  check(await db().from("users").update({ status: active ? "active" : "inactive", updated_at: new Date().toISOString() }).eq("user_id", id), back);
  const { error: banError } = await db().auth.admin.updateUserById(id, { ban_duration: active ? "none" : "876000h" });
  if (banError) fail(back, banError.message);
  await audit(me, active ? "account.activate" : "account.deactivate", "users", id);
  done(back, active ? "Account reactivated." : "Account deactivated. The user can no longer sign in.");
}

export async function resetPassword(form: FormData) {
  const me = await requireStaff();
  const back = "/coordinator/accounts";
  const id = str(form, "id");
  const password = str(form, "password");
  const pwError = checkPassword(password);
  if (pwError) fail(back, pwError);
  if (!(await canManageAccount(me, await getProfile(id)))) fail(back, "You can't change that account.");
  const { error } = await db().auth.admin.updateUserById(id, { password });
  if (error) fail(back, error.message);
  await audit(me, "account.password_reset", "users", id);
  done(back, "Password reset. Share the new temporary password with the user.");
}

// ------------------------------------------------------------------ placements

export async function updatePlacement(form: FormData) {
  const placementId = str(form, "placement_id");
  const back = `/coordinator/students/${placementId}`;
  const { me, placement, student } = await staffPlacement(placementId, back);
  const status = str(form, "status") as PlacementStatus;
  if (!STATUSES.includes(status)) fail(back, "Choose a valid status.");
  const ojtType = optional(form, "ojt_type");
  if (ojtType && !["on-site", "remote", "hybrid"].includes(ojtType)) fail(back, "Choose a valid OJT type.");

  const adviserId = optional(form, "adviser_id");
  const companyId = optional(form, "company_id");
  const repId = optional(form, "supervisor_id");
  if (adviserId && !(await adviserInProgram(adviserId, student.program_id))) fail(back, "That adviser is not in the student's program.");
  if (repId && (!companyId || !(await supervisorAtCompany(repId, companyId)))) {
    fail(back, "That company supervisor does not work at the chosen company. Save the company first, then pick its supervisor.");
  }
  let warning = "";
  if (adviserId && adviserId !== placement.adviser_id) {
    const [{ data: adviser }, { count }] = await Promise.all([
      db().from("faculty_adviser").select("max_load").eq("adviser_id", adviserId).maybeSingle(),
      db().from("placement").select("placement_id", { count: "exact", head: true }).eq("term_id", placement.term_id).eq("adviser_id", adviserId),
    ]);
    if (adviser?.max_load && (count ?? 0) >= adviser.max_load) {
      warning = ` Note: this adviser now has ${(count ?? 0) + 1} advisees, above their maximum load of ${adviser.max_load}.`;
    }
  }

  const { error } = await db()
    .from("placement")
    .update({
      status,
      hte_id: companyId,
      adviser_id: adviserId,
      rep_id: repId,
      coordinator_id: placement.coordinator_id ?? me.coordinator_id,
      position: optional(form, "position"),
      ojt_type: ojtType,
      start_date: optional(form, "start_date"),
      end_date: optional(form, "end_date"),
      required_hours: num(form, "required_hours"),
      updated_at: new Date().toISOString(),
    })
    .eq("placement_id", placement.id);
  if (error) fail(back, error.message);

  await audit(me, "placement.update", "placement", placement.id, { status, from: placement.status });
  if (status !== placement.status) await notify([student.id], `Your practicum status is now: ${STATUS_LABEL[status]}`, undefined, "/student");
  if (adviserId && adviserId !== placement.adviser_id) {
    await notify([await userIdOf("faculty", adviserId)], "A practicum student was assigned to you", undefined, `/faculty/students/${placement.id}`);
    await notify([student.id], "Your practicum adviser was assigned", undefined, "/student");
  }
  if (repId && repId !== placement.supervisor_id) {
    await notify([await userIdOf("hte", repId)], "A trainee was assigned to you", undefined, `/hte/trainees/${placement.id}`);
  }
  done(back, `Placement saved.${warning}`);
}

/** Ticks or unticks a checklist step that has no file (stored as an approved stage submission). */
export async function toggleStep(form: FormData) {
  const placementId = str(form, "placement_id");
  const back = `/coordinator/students/${placementId}`;
  const { me, placement } = await staffPlacement(placementId, back);
  const stageId = str(form, "step_id");
  if (str(form, "done") === "1") {
    // One manual tick per step. The unique (placement, step, version) index turns a
    // second tick into a clash, which means the step is already done.
    const { error } = await db()
      .from("student_stage_submission")
      .insert({ placement_id: placement.id, stage_id: stageId, version: 1, status: "approved", reviewed_by: me.id, reviewed_at: new Date().toISOString() });
    if (error && error.code !== "23505") fail(back, `Could not save: ${error.message}`);
  } else {
    check(await db().from("student_stage_submission").delete().eq("placement_id", placement.id).eq("stage_id", stageId).is("file_url", null), back);
  }
  await audit(me, "placement.step", "placement", placement.id, { stage_id: stageId, done: str(form, "done") === "1" });
  done(back, "Step updated.");
}

export async function reviewSubmission(form: FormData) {
  const placementId = str(form, "placement_id");
  const back = backPath(form, `/coordinator/students/${placementId}`);
  const { me, placement, student } = await staffPlacement(placementId, back);
  const decision = str(form, "decision");
  const remarks = optional(form, "remarks");
  if (decision !== "approved" && decision !== "rejected") fail(back, "Choose approve or return.");
  if (decision === "rejected" && !remarks) fail(back, "Add remarks so the student knows what to fix.");
  const id = str(form, "submission_id");
  const { data: sub } = await db().from("student_stage_submission").select("stage_id, version, status").eq("submission_id", id).eq("placement_id", placement.id).maybeSingle();
  if (!sub) fail(back, "Submission not found.");
  if (sub.status !== "pending") fail(back, "That submission was already reviewed.");
  const { data: newer } = await db()
    .from("student_stage_submission")
    .select("submission_id")
    .eq("placement_id", placement.id)
    .eq("stage_id", sub.stage_id)
    .gt("version", sub.version)
    .limit(1);
  if (newer?.length) fail(back, "The student uploaded a newer version. Review that one instead.");
  check(await db().from("student_stage_submission").update({ status: decision, remarks, reviewed_by: me.id, reviewed_at: new Date().toISOString() }).eq("submission_id", id), back);
  const stage = (await listStages()).find((s) => s.id === sub.stage_id);
  await audit(me, `submission.${decision}`, "student_stage_submission", id, { requirement: stage?.title });
  await notify(
    [student.id],
    decision === "approved" ? `${stage?.title} was approved` : `${stage?.title} was returned for resubmission`,
    remarks ?? undefined,
    "/student/requirements",
  );
  done(back, decision === "approved" ? "Approved." : "Returned to the student.");
}

export async function decideEndorsement(form: FormData) {
  const back = "/coordinator/endorsements";
  const id = str(form, "endorsement_id");
  const decision = str(form, "decision");
  const { data: e } = await db().from("student_hte_preference").select("*").eq("preference_id", id).maybeSingle();
  if (!e || e.status !== "requested") fail(back, "That request was already handled.");
  const { me, placement, student } = await staffPlacement(e.placement_id as string, back);
  const { data: company } = await db().from("hte_company").select("name").eq("hte_id", e.hte_id).single();

  if (decision === "issue") {
    // The database hands out the next number for this year, so two staff issuing at once can't clash.
    const { data: reference, error: refError } = await db().rpc("next_endorsement_reference");
    if (refError || typeof reference !== "string") fail(back, `Could not number the letter: ${refError?.message ?? "no reference returned"}`);
    // Only a request that is still waiting is issued (a second click finds nothing to update).
    const { data: issued, error } = await db()
      .from("student_hte_preference")
      .update({ status: "issued", reference_no: reference, issued_at: new Date().toISOString(), issued_by: me.id, remarks: optional(form, "remarks") })
      .eq("preference_id", id)
      .eq("status", "requested")
      .select("preference_id");
    if (error) fail(back, `Could not issue the letter: ${error.message}`);
    if (!issued?.length) fail(back, "That request was already handled.");
    if (placement.status === "pending") {
      check(await db().from("placement").update({ status: "endorsed", updated_at: new Date().toISOString() }).eq("placement_id", placement.id), back);
    }
    await audit(me, "endorsement.issue", "student_hte_preference", id, { reference });
    await notify([student.id], `Your endorsement letter to ${company?.name} is ready`, `Reference ${reference}`, "/student/endorsements");
    done(back, `Letter ${reference} issued.`);
  }
  if (decision === "decline") {
    const remarks = optional(form, "remarks");
    if (!remarks) fail(back, "Give a reason when declining.");
    check(await db().from("student_hte_preference").update({ status: "declined_by_school", remarks }).eq("preference_id", id).eq("status", "requested"), back);
    await audit(me, "endorsement.decline", "student_hte_preference", id);
    await notify([student.id], `Your endorsement request to ${company?.name} was not approved`, remarks, "/student/endorsements");
    done(back, "Request declined.");
  }
  fail(back, "Choose issue or decline.");
}

export async function encodeGrade(form: FormData) {
  const placementId = str(form, "placement_id");
  const back = `/coordinator/students/${placementId}`;
  const { me, placement, student } = await staffPlacement(placementId, back);
  const score = num(form, "presentation_score");
  if (score !== null && (score < 0 || score > 100)) fail(back, "Presentation score must be 0 to 100.");

  // Owner decision C2 (2026-11-16): a grade can be set or changed only when every required
  // document is approved. Clearing a grade is always allowed. Checked before anything is saved.
  const grade = optional(form, "final_grade");
  if (grade && (grade !== placement.final_grade || optional(form, "grade_notes") !== placement.grade_notes)) {
    const bundle = await loadPlacementBundle(placement.id);
    const missing = bundle ? missingRequirements(bundle.requirements) : [];
    if (missing.length) {
      fail(back, `The final grade stays locked until every requirement is approved. Still missing: ${missing.map((s) => s.title).join(", ")}.`);
    }
  }

  const saved = await db()
    .from("placement")
    .update({
      presentation_at: optional(form, "presentation_at"),
      presentation_score: score,
      presentation_comments: optional(form, "presentation_comments"),
      updated_at: new Date().toISOString(),
    })
    .eq("placement_id", placement.id);
  check(saved, back);

  if (grade !== placement.final_grade || optional(form, "grade_notes") !== placement.grade_notes) {
    if (me.role !== "coordinator" || !me.coordinator_id) fail(back, "Presentation saved. Only the program's practicum coordinator can encode the final grade.");
    if (grade) {
      const gradeSaved = await db()
        .from("final_grade")
        .upsert(
          { placement_id: placement.id, coordinator_id: me.coordinator_id, letter_grade: grade, notes: optional(form, "grade_notes"), date_encoded: new Date().toISOString() },
          { onConflict: "placement_id" },
        );
      check(gradeSaved, back);
      if (grade !== placement.final_grade) await notify([student.id], `Your practicum grade was encoded: ${grade}`, undefined, "/student");
    } else {
      check(await db().from("final_grade").delete().eq("placement_id", placement.id), back);
    }
  }
  await audit(me, "placement.grade", "placement", placement.id, { final_grade: grade, presentation_score: score });
  done(back, "Grade and presentation details saved.");
}

// ------------------------------------------------------------------ assignment

export async function assignAdviser(form: FormData) {
  const me = await requireStaff();
  const back = "/coordinator/faculty";
  const adviserId = str(form, "adviser_id");
  const ids = form.getAll("placement_id").map(String).filter(Boolean);
  if (!adviserId || !ids.length) fail(back, "Choose an adviser and at least one student.");
  if (!(await getCurrentTerm())) fail(back, "No current term.");
  for (const id of ids) {
    const { placement, student } = await staffPlacement(id, back);
    if (!(await adviserInProgram(adviserId, student.program_id))) fail(back, `That adviser is not in ${student.full_name}'s program.`);
    const { error } = await db().from("placement").update({ adviser_id: adviserId, updated_at: new Date().toISOString() }).eq("placement_id", placement.id);
    if (error) fail(back, error.message);
    await notify([student.id], "Your practicum adviser was assigned", undefined, "/student");
  }
  await notify([await userIdOf("faculty", adviserId)], `${ids.length} practicum student${ids.length > 1 ? "s were" : " was"} assigned to you`, undefined, "/faculty");
  await audit(me, "adviser.assign", "faculty_adviser", adviserId, { placements: ids.length });
  done(back, `Assigned ${ids.length} student${ids.length > 1 ? "s" : ""}.`);
}

// ------------------------------------------------------------------ notifications

export async function broadcast(form: FormData) {
  const me = await requireStaff();
  const back = "/coordinator/notifications";
  const target = str(form, "target");
  const title = str(form, "title");
  if (!title) fail(back, "Write a title.");
  const term = await getCurrentTerm();
  const programFilter = me.role === "coordinator" ? me.program_id : null;

  const roleTable: Record<string, string> = { students: "student", unplaced: "student", unfinished: "student", faculty: "faculty_adviser", hte: "hte_representative" };
  let userIds: string[] = [];
  if (target === "everyone") {
    const { data } = await db().from("users").select("user_id").eq("status", "active");
    userIds = (data ?? []).map((r) => r.user_id);
  } else if (roleTable[target]) {
    let q = db().from(roleTable[target]).select("*");
    if (programFilter && target !== "hte") q = q.eq("program_id", programFilter);
    const { data } = await q;
    let rows = data ?? [];
    if ((target === "unplaced" || target === "unfinished") && term) {
      const { data: placements } = await db().from("placement").select("placement_id, student_id, hte_id, required_hours").eq("term_id", term.id);
      let keep: Set<string>;
      if (target === "unplaced") keep = new Set((placements ?? []).filter((p) => !p.hte_id).map((p) => p.student_id));
      else {
        const ids = (placements ?? []).map((p) => p.placement_id);
        const { data: dtr } = ids.length ? await db().from("dtr").select("placement_id, hours").in("placement_id", ids).eq("status", "approved") : { data: [] };
        const hours = new Map<string, number>();
        for (const r of dtr ?? []) hours.set(r.placement_id, (hours.get(r.placement_id) ?? 0) + Number(r.hours ?? 0));
        keep = new Set((placements ?? []).filter((p) => p.hte_id && p.required_hours && (hours.get(p.placement_id) ?? 0) < p.required_hours).map((p) => p.student_id));
      }
      rows = rows.filter((r) => keep.has(r.student_id));
    }
    userIds = rows.map((r) => r.user_id);
    // Leave out deactivated accounts, as the "everyone" target already does.
    if (userIds.length) {
      const { data: active } = await db().from("users").select("user_id").in("user_id", userIds).eq("status", "active");
      const activeIds = new Set((active ?? []).map((r) => r.user_id));
      userIds = userIds.filter((id) => activeIds.has(id));
    }
  } else {
    fail(back, "Choose who receives it.");
  }

  const error = await announce(me, title, optional(form, "body"), target, userIds);
  if (error) fail(back, error);
  await audit(me, "notification.broadcast", "notification", null, { target, title, recipients: userIds.length });
  done(back, `Sent to ${userIds.length} ${userIds.length === 1 ? "person" : "people"}.`);
}

// ------------------------------------------------------------------ settings

export async function saveDepartment(form: FormData) {
  const me = await requireRole("admin");
  const back = "/coordinator/settings";
  const id = optional(form, "id");
  const row = { name: str(form, "name"), code: str(form, "code").toUpperCase() };
  if (!row.name || !row.code) fail(back, "Department name and code are required.");
  const { error } = id ? await db().from("department").update(row).eq("department_id", id) : await db().from("department").insert(row);
  if (error) fail(back, error.message);
  await audit(me, id ? "department.update" : "department.create", "department", id, row);
  done(back, `${row.code} saved.`);
}

export async function saveProgram(form: FormData) {
  const me = await requireRole("admin");
  const back = "/coordinator/settings";
  const id = optional(form, "id");
  const row = {
    code: str(form, "code").toUpperCase(),
    name: str(form, "name"),
    department_id: str(form, "department_id"),
    sba_eligible: str(form, "sba_eligible") === "1",
    required_hours: num(form, "required_hours"),
    hours_source: optional(form, "hours_source"),
    max_preferred_hte: num(form, "max_preferred_hte") ?? 3,
    max_preferred_hte_source: optional(form, "max_preferred_hte_source"),
    phase_lock: str(form, "phase_lock") === "1",
    phase_lock_source: optional(form, "phase_lock_source"),
  };
  if (!row.code || !row.name || !row.department_id) fail(back, "Program code, name and department are required.");
  const { error } = id ? await db().from("program").update(row).eq("program_id", id) : await db().from("program").insert(row);
  if (error) fail(back, error.message);
  await audit(me, id ? "program.update" : "program.create", "program", id, row);
  done(back, `${row.code} saved.`);
}

export async function saveTerm(form: FormData) {
  const me = await requireRole("admin");
  const back = "/coordinator/settings";
  const name = str(form, "name");
  if (!name) fail(back, "Term name is required.");
  const makeCurrent = str(form, "is_current") === "1";
  const { data: term, error } = await db()
    .from("term")
    .insert({ name, starts_on: optional(form, "starts_on"), ends_on: optional(form, "ends_on"), is_current: false })
    .select("term_id")
    .single();
  if (error) fail(back, error.code === "23505" ? `A term named ${name} already exists.` : error.message);
  if (makeCurrent) {
    const { error: switchError } = await db().rpc("set_current_term", { p_term_id: term.term_id });
    if (switchError) fail(back, `${name} was added but could not be made current: ${switchError.message}`);
    await ensurePlacementsForTerm(term.term_id);
  }
  await audit(me, "term.create", "term", null, { name, current: makeCurrent });
  done(back, `${name} added.`);
}

export async function setCurrentTerm(form: FormData) {
  const me = await requireRole("admin");
  const id = str(form, "id");
  // Both updates run in one database transaction, so there is always exactly one current term.
  const { error } = await db().rpc("set_current_term", { p_term_id: id });
  if (error) fail("/coordinator/settings", `Could not change the current term: ${error.message}`);
  const created = await ensurePlacementsForTerm(id);
  await audit(me, "term.set_current", "term", id, { placements_created: created });
  done("/coordinator/settings", `Current term changed. ${created} student${created === 1 ? "" : "s"} got a practicum record for it.`);
}

const PHASE_VALUES = ["pre", "deployment", "monitoring", "evaluation"];

// Checklist items and the skill assessment are school mandates: only an administrator
// changes them (owner decision 2026-11-10). Coordinators read them on /coordinator/checklist.
export async function saveStage(form: FormData) {
  const me = await requireRole("admin");
  const back = "/coordinator/settings?tab=checklist";
  const id = optional(form, "id");
  const phase = str(form, "phase");
  if (!PHASE_VALUES.includes(phase)) fail(back, "Choose a phase.");
  const programId = optional(form, "program_id");
  if (me.role === "coordinator" && programId !== me.program_id) fail(back, "Coordinators can only edit items for their own program.");
  if (id && me.role === "coordinator") {
    const existing = (await listStages()).find((s) => s.id === id);
    if (existing?.program_id !== me.program_id) fail(back, "Only an administrator can edit items shared by all programs.");
  }
  const row = {
    program_id: programId,
    phase,
    stage_number: num(form, "sort") ?? 0,
    stage_name: str(form, "title"),
    code: optional(form, "code"),
    description: optional(form, "description"),
    responsible: optional(form, "responsible"),
    requires_file: str(form, "requires_file") === "1",
    physical_original: str(form, "physical_original") === "1",
    auto_key: optional(form, "auto_key"),
    source: optional(form, "source"),
    verification: optional(form, "verification"),
    active: str(form, "active") !== "0",
  };
  if (!row.stage_name) fail(back, "Title is required.");
  const { error } = id ? await db().from("pre_deployment_stage").update(row).eq("stage_id", id) : await db().from("pre_deployment_stage").insert(row);
  if (error) fail(back, error.message);
  await audit(me, id ? "stage.update" : "stage.create", "pre_deployment_stage", id, { title: row.stage_name });
  done(back, "Checklist item saved.");
}

export async function saveCriterion(form: FormData) {
  const me = await requireRole("admin");
  const back = "/coordinator/settings?tab=evaluation";
  const id = optional(form, "id");
  const kind = str(form, "kind");
  if (kind !== "performance" && kind !== "host") fail(back, "Choose the evaluation type.");
  const row = { kind, label: str(form, "label"), sort: num(form, "sort") ?? 0, source: optional(form, "source"), active: str(form, "active") !== "0" };
  if (!row.label) fail(back, "Criterion text is required.");
  const { error } = id ? await db().from("evaluation_criterion").update(row).eq("criterion_id", id) : await db().from("evaluation_criterion").insert(row);
  if (error) fail(back, error.message);
  await audit(me, id ? "criterion.update" : "criterion.create", "evaluation_criterion", id, { label: row.label });
  done(back, "Criterion saved.");
}

/** Saves a program's assessment items. One item per line: "<cluster key>: <statement>". */
export async function saveAssessment(form: FormData) {
  const me = await requireRole("admin");
  const back = "/coordinator/settings?tab=assessment";
  const programId = str(form, "program_id");
  if (me.role === "coordinator" && programId !== me.program_id) fail(back, "Coordinators can only edit their own program's assessment.");
  const keys = new Set(CLUSTERS.map((c) => c.key));
  const items = [];
  let n = 0;
  for (const line of str(form, "items").split(/\r?\n/).map((l) => l.trim()).filter(Boolean)) {
    const i = line.indexOf(":");
    const cluster = line.slice(0, i).trim();
    const prompt = line.slice(i + 1).trim();
    if (i < 1 || !keys.has(cluster) || !prompt) fail(back, `Line "${line.slice(0, 60)}" must look like "software: statement". Valid keys: ${Array.from(keys).join(", ")}.`);
    items.push({ id: `i${++n}`, cluster, prompt });
  }
  if (!items.length) fail(back, "Add at least one item.");
  const criteria = { items, source: optional(form, "source") };
  const id = optional(form, "assessment_id");
  const { error } = id
    ? await db().from("skill_assessment").update({ title: optional(form, "title"), criteria }).eq("assessment_id", id).eq("program_id", programId)
    : await db().from("skill_assessment").insert({ program_id: programId, title: optional(form, "title"), criteria, created_by: me.id });
  if (error) fail(back, error.message);
  await audit(me, "assessment.save", "skill_assessment", id, { program_id: programId, items: items.length });
  done(back, `Assessment saved with ${items.length} items.`);
}
