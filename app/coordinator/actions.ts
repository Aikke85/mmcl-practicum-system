"use server";

import { db, getPlacement, getProfile, getSection, listPrograms, listSections, listStages, profilesByEntity } from "@/lib/db";
import { requireRole, requireStaff } from "@/lib/auth";
import { staffCovers, staffStudentFilter } from "@/lib/access";
import { announce, audit, notify } from "@/lib/audit";
import { CLUSTERS, PHASE_LABEL, STATUSES, STATUS_LABEL } from "@/lib/constants";
import { blockersText, statusBlockers, stepLocks } from "@/lib/phases";
import { back as backPath, check, done, fail, num, optional, str } from "@/lib/flash";
import { AUTO_KEYS, ensureCurrentPlacement, ensurePlacementsForTerm, getCurrentTerm, loadPlacementBundle, missingRequirements } from "@/lib/practicum";
import { emailProblem, isCalendarDate, isDateTimeLocal, settingsTooLong, taken, termDatesProblem, tooLongProblem, wholeNumberProblem } from "@/lib/settings-rules";
import { randomUUID } from "node:crypto";
import { encryptBytes, keyedHash } from "@/lib/crypto";
import { INTEGRITY_REFUSAL, sealRecord } from "@/lib/sealed";
import { codeMessage, expiryFrom, generateCode } from "@/lib/activation";
import { checkList, countVerdicts, readList, type CheckedRow, type ExistingStudent, type ListContext } from "@/lib/student-list";
import { isSchoolEmail, loginMode, schoolDomains } from "@/lib/login-config";
import { readUpload } from "@/lib/files";
import { isManualStep } from "@/lib/steps";
import { parseQualifiedChoice } from "@/lib/pre-practicum";
import { coordinatorMonitoring } from "@/lib/coordinator";
import { getLatestAssessment, listRetakes } from "@/lib/recommend";
import { retakeReasonProblem } from "@/lib/assessment-rules";
import { decideGrade, type GradeDecision } from "@/lib/grade-rules";
import { canDeleteSection, normalizeSectionName, parseSectionChoice, sectionFitsPlacement, sectionNameTaken, splitByProgram } from "@/lib/sections";
import type { Placement, PlacementStatus, Profile, Role, Section } from "@/lib/types";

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
  /** A section of the student's program in the current term (DUR-2), checked by the caller. */
  section_id: string | null;
  year_level: number | null;
  hte_id: string | null;
  position: string | null;
  max_load: number | null;
  /** The student list upload that added this student, if any. */
  upload_id?: string | null;
  /** An approved access request: the requester's own Microsoft sign-in. */
  auth_user_id?: string | null;
};

/**
 * Creates the users row and the role row, and a password sign-in only when a password is given
 * (test and demo accounts). Without one, the person is registered only: a school user's first
 * Microsoft sign-in links it, a supervisor activates it with a code. A second role for the same
 * email shares that person's sign-in. Returns an error message or null.
 */
async function createUser(me: Profile, u: NewUser): Promise<string | null> {
  const numberTaken = `Student number ${u.student_number} is already used by another account.`;
  if (u.role === "student" && u.student_number) {
    const { count } = await db().from("student").select("student_id", { count: "exact", head: true }).eq("student_number", u.student_number);
    if (count) return numberTaken;
  }
  const { data: sameEmail } = await db().from("users").select("role, auth_user_id").ilike("email", u.email.replace(/[\\%_]/g, "\\$&"));
  if ((sameEmail ?? []).some((r) => r.role === u.role)) return `${u.email} already has an account with this role.`;
  if (u.role === "hte" && sameEmail?.length) return `${u.email} is already used by a school account. Company supervisors need their own email.`;
  if (u.role !== "hte" && sameEmail?.some((r) => r.role === "hte")) return `${u.email} is already used by a company supervisor.`;
  const sharedLogin = sameEmail?.find((r) => r.auth_user_id)?.auth_user_id ?? null;

  let id: string = randomUUID();
  let createdLogin = false;
  if (u.password && !sharedLogin) {
    const { data, error } = await db().auth.admin.createUser({ email: u.email, password: u.password, email_confirm: true });
    if (error || !data.user) return error?.message ?? "Could not create the account.";
    id = data.user.id;
    createdLogin = true;
  }
  const rollback = async (message: string) => {
    await db().from("users").delete().eq("user_id", id);
    if (createdLogin) await db().auth.admin.deleteUser(id);
    return message;
  };

  const { error: userError } = await db()
    .from("users")
    .insert({ user_id: id, auth_user_id: createdLogin ? id : (u.auth_user_id ?? sharedLogin), name: u.name, email: u.email, role: u.role, status: "active" });
  if (userError) return rollback(userError.code === "23505" ? `${u.email} already has an account with this role.` : userError.message);

  let roleError: { message: string; code?: string } | null = null;
  if (u.role === "student") {
    ({ error: roleError } = await db()
      .from("student")
      .insert({ user_id: id, program_id: u.program_id, student_number: u.student_number, year_level: u.year_level }));
  } else if (u.role === "faculty") {
    ({ error: roleError } = await db().from("faculty_adviser").insert({ user_id: id, program_id: u.program_id, max_load: u.max_load ?? 5 }));
  } else if (u.role === "coordinator") {
    ({ error: roleError } = await db().from("practicum_coordinator").insert({ user_id: id, program_id: u.program_id }));
  } else if (u.role === "hte") {
    ({ error: roleError } = await db().from("hte_representative").insert({ user_id: id, hte_id: u.hte_id, position: u.position }));
  } else if (u.role === "admin") {
    ({ error: roleError } = await db().from("admin").insert({ user_id: id }));
  }
  // 23505: another save took the same student number between the check above and this insert.
  if (roleError) return rollback(roleError.code === "23505" && u.role === "student" ? numberTaken : roleError.message);

  if (u.role === "student") {
    const profile = await getProfile(id);
    const placement = profile ? await ensureCurrentPlacement(profile) : null;
    if (placement && u.section_id) await db().from("placement").update({ section_id: u.section_id }).eq("placement_id", placement.id);
    // On this term's practicum list (eligibility per term).
    const term = await getCurrentTerm();
    if (profile?.student_id && term?.is_current) {
      await db().from("student_term").upsert({ student_id: profile.student_id, term_id: term.id, added_by: me.id, upload_id: u.upload_id ?? null, removed_at: null, removed_by: null });
    }
  }
  await audit(me, "account.create", "users", id, { role: u.role, email: u.email, sign_in: createdLogin ? "password" : sharedLogin ? "shared" : "not yet" });
  return null;
}

/** An empty password is allowed: the person signs in with Microsoft or an activation code instead. */
function checkPassword(password: string) {
  if (password && loginMode() === "microsoft") return "Passwords are turned off. School users sign in with Microsoft; supervisors use an activation code.";
  return password && password.length < 8 ? "Passwords need at least 8 characters." : null;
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
  const longField = tooLongProblem([["Full name", name, 150], ["Email", email, 200], ["Student number", optional(form, "student_no"), 40], ["Position", optional(form, "position"), 100]]);
  if (longField) fail(back, longField);
  const badEmail = emailProblem(email);
  if (badEmail) fail(back, badEmail);
  const notSchool = schoolEmailProblem(role, email);
  if (notSchool) fail(back, notSchool);
  const pwError = checkPassword(password);
  if (pwError) fail(back, pwError);

  const programId = me.role === "coordinator" ? me.program_id : optional(form, "program_id");
  if (["student", "faculty", "coordinator"].includes(role) && !programId) fail(back, "Choose a program.");
  const studentNumber = optional(form, "student_no");
  if (role === "student" && !studentNumber) fail(back, "Students need a student number.");
  const hteId = optional(form, "company_id");
  if (role === "hte" && !hteId) fail(back, "Company supervisors need a company.");
  // Ad3: a program or company that is not (or no longer) on the list gets a plain message.
  if (["student", "faculty", "coordinator"].includes(role)) {
    const { data: program } = await db().from("program").select("program_id").eq("program_id", programId).maybeSingle();
    if (!program) fail(back, "Choose a program from the list.");
  }
  if (role === "hte") {
    const { data: company } = await db().from("hte_company").select("hte_id").eq("hte_id", hteId).maybeSingle();
    if (!company) fail(back, "That company no longer exists. Choose another.");
  }
  const sectionId = role === "student" ? optional(form, "section_id") : null;
  if (sectionId) {
    const [section, term] = await Promise.all([getSection(sectionId), getCurrentTerm()]);
    if (!section || !term || !sectionFitsPlacement(section, { term_id: term.id }, programId)) fail(back, "That section is not in the chosen program this term.");
  }

  const error = await createUser(me, {
    role,
    name,
    email,
    password,
    program_id: role === "hte" || role === "admin" || role === "ospge" ? null : programId,
    student_number: studentNumber,
    section_id: sectionId,
    year_level: num(form, "year_level"),
    hte_id: role === "hte" ? hteId : null,
    position: optional(form, "position"),
    max_load: num(form, "max_load"),
  });
  if (error) fail(back, error);
  done(back, password ? `Account created for ${name}. Share the email and temporary password with them.` : role === "hte" ? `${name} is registered. Issue an activation code from the list below and give it to them directly.` : `${name} is registered. They sign in with their MCL Microsoft account.`);
}

/**
 * Bulk student import. One student per line: full name, email, student number, section.
 * The section must already exist for the program this term (Sections page); an unknown name
 * refuses that line, so a typo never makes a second section (DUR-2).
 */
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

  const term = await getCurrentTerm();
  const sectionByName = new Map(
    (term?.is_current ? await listSections({ termId: term.id, programIds: [programId] }) : []).map((s) => [s.name.toLowerCase(), s.id]),
  );

  const errors: string[] = [];
  let created = 0;
  let skipped = 0;
  for (const line of lines) {
    const [name, email, studentNo, section] = line.split(",").map((s) => s?.trim() ?? "");
    if (!name || !email?.includes("@") || !studentNo) {
      errors.push(`"${line.slice(0, 80)}": needs a name, an email and a student number`);
      continue;
    }
    const longField = tooLongProblem([["the name", name, 150], ["the email", email, 200], ["the student number", studentNo, 40]]);
    if (!longField && emailProblem(email)) {
      errors.push(`"${email.slice(0, 80)}": not an email address`);
      continue;
    }
    if (longField) {
      errors.push(`${email.slice(0, 80)}: ${longField.replace(/^t/, "T")}`);
      continue;
    }
    if (already.has(email.toLowerCase())) {
      skipped += 1;
      continue;
    }
    const sectionName = section ? normalizeSectionName(section) : null;
    const sectionId = sectionName ? sectionByName.get(sectionName.toLowerCase()) : null;
    if (section && !sectionId) {
      errors.push(`${email}: no section named "${section}" this term`);
      continue;
    }
    const error = await createUser(me, {
      role: "student",
      name,
      email: email.toLowerCase(),
      password,
      program_id: programId,
      student_number: studentNo,
      section_id: sectionId ?? null,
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

/**
 * School users sign in with Microsoft, which finds their account by email, so a typo locks them out.
 * Their email must end with a school domain (as the CSV upload already checks). Company supervisors use
 * their company's address. Not checked where only passwords are used (local testing).
 */
function schoolEmailProblem(role: Role, email: string): string | null {
  if (role === "hte" || loginMode() === "password" || isSchoolEmail(email)) return null;
  return `Use the school email (it must end with @${schoolDomains().join(" or @")}).`;
}

/**
 * Corrects an account's name, email and (students) student number: an administrator for anyone, a
 * coordinator for the accounts they may manage (canManageAccount). The old and new values are kept,
 * sealed, in the audit log. A changed email unlinks the old Microsoft sign-in so the next sign-in
 * links the new address; a company supervisor's own sign-in email changes with it.
 */
export async function updateAccount(form: FormData) {
  const me = await requireStaff();
  const back = backPath(form, "/coordinator/accounts");
  const id = str(form, "id");
  const target = await getProfile(id);
  if (!target || !(await canManageAccount(me, target))) fail(back, "You can't change that account.");
  const name = str(form, "full_name");
  const email = str(form, "email").toLowerCase();
  const studentNo = target.role === "student" ? str(form, "student_no") : null;
  if (!name || !email) fail(back, "Name and email are required.");
  if (target.role === "student" && !studentNo) fail(back, "Students need a student number.");
  const longField = tooLongProblem([["Full name", name, 150], ["Email", email, 200], ["Student number", studentNo, 40]]);
  if (longField) fail(back, longField);
  const badEmail = emailProblem(email) ?? schoolEmailProblem(target.role, email);
  if (badEmail) fail(back, badEmail);

  const emailChanged = email !== target.email.toLowerCase();
  const numberChanged = target.role === "student" && studentNo !== target.student_no;
  if (name === target.full_name && !emailChanged && !numberChanged) done(back, "Nothing changed.");
  if (emailChanged) {
    const { count } = await db().from("users").select("user_id", { count: "exact", head: true }).ilike("email", email.replace(/[\\%_]/g, "\\$&")).eq("role", target.role).neq("user_id", id);
    if (count) fail(back, "Another account with this role already uses that email.");
  }
  if (numberChanged) {
    const { data: other } = await db().from("student").select("student_id").eq("student_number", studentNo).maybeSingle();
    if (other) fail(back, "Another student already has that student number.");
  }

  const { data: row } = await db().from("users").select("auth_user_id").eq("user_id", id).maybeSingle();
  const loginId = (row?.auth_user_id as string | null) ?? null;
  if (emailChanged && loginId && target.role === "hte") {
    const { error } = await db().auth.admin.updateUserById(loginId, { email, email_confirm: true });
    if (error) fail(back, error.message);
  }
  const unlink = emailChanged && loginId && target.role !== "hte";
  check(
    await db()
      .from("users")
      .update({ name, email, updated_at: new Date().toISOString(), ...(unlink ? { auth_user_id: null } : {}) })
      .eq("user_id", id),
    back,
  );
  if (numberChanged) check(await db().from("student").update({ student_number: studentNo }).eq("user_id", id), back);
  const changed = [name !== target.full_name && "name", emailChanged && "email", numberChanged && "student number"].filter(Boolean);
  await audit(me, "account.edit", "users", id, { changed }, { before: { name: target.full_name, email: target.email, student_no: target.student_no }, after: { name, email, student_no: studentNo ?? target.student_no } });
  done(back, unlink ? `Saved. ${name} signs in next time with the new email.` : "Saved.");
}

export async function setAccountActive(form: FormData) {
  const me = await requireStaff();
  const back = backPath(form, "/coordinator/accounts");
  const id = str(form, "id");
  const active = str(form, "active") === "1";
  if (id === me.id) fail(back, "You can't deactivate your own account.");
  if (!(await canManageAccount(me, await getProfile(id)))) fail(back, "You can't change that account.");
  check(await db().from("users").update({ status: active ? "active" : "inactive", updated_at: new Date().toISOString() }).eq("user_id", id), back);
  // The sign-in is blocked only when none of the person's roles is active any more (one sign-in, several roles).
  const { data: target } = await db().from("users").select("auth_user_id").eq("user_id", id).maybeSingle();
  const loginId = target?.auth_user_id as string | null | undefined;
  if (loginId) {
    const { count: otherActive } = await db().from("users").select("user_id", { count: "exact", head: true }).eq("auth_user_id", loginId).eq("status", "active");
    if (active || !otherActive) {
      const { error: banError } = await db().auth.admin.updateUserById(loginId, { ban_duration: active ? "none" : "876000h" });
      if (banError) fail(back, banError.message);
    }
  }
  await audit(me, active ? "account.activate" : "account.deactivate", "users", id);
  done(back, active ? "Account reactivated." : "Account deactivated. The user can no longer sign in.");
}

/**
 * Admin only: a student, coordinator or practicum adviser moves to another program. The same record
 * is kept, so past visits, grades and placements still name them.
 */
export async function changeProgram(form: FormData) {
  const me = await requireRole("admin");
  const back = backPath(form, "/coordinator/accounts");
  const id = str(form, "id");
  const programId = str(form, "program_id");
  const target = await getProfile(id);
  if (!target || (target.role !== "student" && target.role !== "faculty" && target.role !== "coordinator")) fail(back, "Only a student, coordinator or practicum adviser has a program to change.");
  const program = (await listPrograms()).find((p) => p.id === programId);
  if (!program) fail(back, "Choose the new program.");
  if (target.program_id === program.id) fail(back, `${target.full_name} is already in ${program.code}.`);
  const term = await getCurrentTerm();
  const table = { student: "student", faculty: "faculty_adviser", coordinator: "practicum_coordinator" }[target.role];

  if (target.role === "faculty" && term?.is_current && target.adviser_id) {
    const { count, error } = await db()
      .from("placement")
      .select("placement_id", { count: "exact", head: true })
      .eq("term_id", term.id)
      .eq("adviser_id", target.adviser_id)
      .not("status", "in", "(completed,withdrawn)");
    if (error) fail(back, "Could not check their students. Try again.");
    if (count) fail(back, `${target.full_name} still advises ${count} student${count === 1 ? "" : "s"} this term. Give them another adviser on the Advisers page first.`);
  }

  check(await db().from(table).update({ program_id: program.id }).eq("user_id", id), back);

  // A student's section, adviser and coordinator belong to the old program; hours follow the new one.
  // A finished or withdrawn practicum is history and stays as it was.
  if (target.role === "student" && target.student_id) {
    check(await db().from("student").update({ section: null }).eq("student_id", target.student_id), back);
    if (term?.is_current) {
      const { data: coordinator } = await db().from("practicum_coordinator").select("coordinator_id").eq("program_id", program.id).limit(1).maybeSingle();
      check(
        await db()
          .from("placement")
          .update({ section_id: null, adviser_id: null, coordinator_id: coordinator?.coordinator_id ?? null, required_hours: program.required_hours, updated_at: new Date().toISOString() })
          .eq("term_id", term.id)
          .eq("student_id", target.student_id)
          .not("status", "in", "(completed,withdrawn)"),
        back,
      );
    }
  }

  // Students still on practicum pass to a coordinator who stays in the old program.
  if (target.role === "coordinator" && term?.is_current && target.coordinator_id) {
    const { data: stays } = target.program_id
      ? await db().from("practicum_coordinator").select("coordinator_id").eq("program_id", target.program_id).limit(1).maybeSingle()
      : { data: null };
    check(
      await db()
        .from("placement")
        .update({ coordinator_id: stays?.coordinator_id ?? null, updated_at: new Date().toISOString() })
        .eq("term_id", term.id)
        .eq("coordinator_id", target.coordinator_id)
        .not("status", "in", "(completed,withdrawn)"),
      back,
    );
  }

  await audit(me, "account.program_change", "users", id, { from: target.program_id, to: program.id });
  done(back, `${target.full_name} is now in ${program.code}.`);
}

/**
 * Test and demo accounts only. Never for a Microsoft sign-in (whoever set the password could sign in
 * as that person), nor for supervisors (they set their own with an activation code).
 */
export async function resetPassword(form: FormData) {
  const me = await requireStaff();
  const back = backPath(form, "/coordinator/accounts");
  const id = str(form, "id");
  const password = str(form, "password");
  const pwError = password ? checkPassword(password) : "Enter the new password.";
  if (pwError) fail(back, pwError);
  const profile = await getProfile(id);
  if (!(await canManageAccount(me, profile))) fail(back, "You can't change that account.");
  if (profile?.role === "hte") fail(back, "Supervisors set their own password. Issue an activation code instead.");
  const { data: target } = await db().from("users").select("auth_user_id").eq("user_id", id).maybeSingle();
  if (!target?.auth_user_id) fail(back, "That person has no password sign-in yet. School users sign in with Microsoft; supervisors need an activation code.");
  const { data: login } = await db().auth.admin.getUserById(target.auth_user_id);
  if (!login.user) fail(back, "Could not check that sign-in. Try again.");
  const onMicrosoft = login.user.app_metadata?.provider === "azure" || (login.user.identities ?? []).some((i) => i.provider === "azure");
  if (onMicrosoft) fail(back, "That person signs in with Microsoft, so there is no password to reset here.");
  const { error } = await db().auth.admin.updateUserById(target.auth_user_id, { password });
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
  const startDate = optional(form, "start_date");
  const endDate = optional(form, "end_date");
  if ((startDate && !isCalendarDate(startDate)) || (endDate && !isCalendarDate(endDate))) fail(back, "Enter real dates for the start and end, like 2026-12-01.");
  if (startDate && endDate && endDate < startDate) fail(back, "The end date is before the start date.");
  const longPosition = tooLongProblem([["Position", optional(form, "position"), 150]]);
  if (longPosition) fail(back, longPosition);
  const requiredHours = num(form, "required_hours");
  // Coordinator walk C3: 300.5 reached the database ("invalid input syntax for type integer").
  if (requiredHours !== null && (!Number.isInteger(requiredHours) || requiredHours <= 0 || requiredHours > 5000)) fail(back, "Required hours must be a whole number from 1 to 5000 (or left blank to use the program's setting).");

  const adviserId = optional(form, "adviser_id");
  const companyId = optional(form, "company_id");
  const repId = optional(form, "supervisor_id");
  if (adviserId && !(await adviserInProgram(adviserId, student.program_id))) fail(back, "That adviser is not in the student's program.");
  if (companyId) {
    const isId = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(companyId);
    const { data: company } = isId ? await db().from("hte_company").select("hte_id").eq("hte_id", companyId).maybeSingle() : { data: null };
    if (!company) fail(back, "That company is not on the list. Choose another.");
  }
  if (repId && (!companyId || !(await supervisorAtCompany(repId, companyId)))) {
    fail(back, "That company supervisor does not work at the chosen company. Save the company first, then pick its supervisor.");
  }
  // Section (DUR-2): only one of this student's program in the placement's term.
  const sectionId = optional(form, "section_id");
  if (sectionId) {
    const section = await getSection(sectionId);
    if (!section || !sectionFitsPlacement(section, placement, student.program_id)) fail(back, "That section is not in this student's program and term.");
  }
  // Waterfall (aike 2026-12-12): with the program's Phase lock on, Deployed and Completed wait
  // until the earlier phases are finished. Checked only when the status changes.
  if (status !== placement.status) {
    const bundle = await loadPlacementBundle(placement.id);
    const open = bundle && statusBlockers(bundle.steps, status, bundle.program?.phase_lock ?? false);
    if (open) fail(back, `${STATUS_LABEL[status]} can't be set yet. ${blockersText(open, (p) => PHASE_LABEL[p])}`);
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
      start_date: startDate,
      end_date: endDate,
      required_hours: requiredHours,
      section_id: sectionId,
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
  const { me, placement, student } = await staffPlacement(placementId, back);
  const stageId = str(form, "step_id");
  // Only manual steps: not a document (done when its upload is approved) and not an automatic one.
  const stage = (await listStages()).find((s) => s.id === stageId);
  if (!stage || !stage.active || (stage.program_id && stage.program_id !== student.program_id)) fail(back, "That step does not apply to this student.");
  if (!isManualStep(stage)) {
    fail(back, stage.requires_file ? "This step is a document. It is done when the student's upload is approved on Requirements." : "This step updates automatically from the records.");
  }
  if (str(form, "done") === "1") {
    // Waterfall (aike 2026-12-12): a later phase's step waits for the earlier phases.
    const bundle = await loadPlacementBundle(placement.id);
    const blocking = bundle && stepLocks(bundle.steps, bundle.program?.phase_lock ?? false).get(stage.phase);
    if (blocking) fail(back, `Finish ${PHASE_LABEL[blocking]} first. This step is in ${PHASE_LABEL[stage.phase]}.`);
    // One manual tick per step. The unique (placement, step, version) index turns a
    // second tick into a clash, which means the step is already done.
    const { error } = await db()
      .from("student_stage_submission")
      .insert({ placement_id: placement.id, stage_id: stageId, version: 1, status: "approved", reviewed_by: me.id, reviewed_at: new Date().toISOString() });
    if (error && error.code !== "23505") fail(back, `Could not save: ${error.message}`);
  } else {
    // Unticking removes the tick and any scan attached to it (PRE-3). Manual steps never hold a student upload.
    const { data: ticks } = await db().from("student_stage_submission").select("file_url").eq("placement_id", placement.id).eq("stage_id", stageId);
    check(await db().from("student_stage_submission").delete().eq("placement_id", placement.id).eq("stage_id", stageId), back);
    const paths = ((ticks ?? []) as { file_url: string | null }[]).map((t) => t.file_url).filter((x): x is string => Boolean(x));
    if (paths.length) await db().storage.from("documents").remove(paths);
  }
  await audit(me, "placement.step", "placement", placement.id, { stage_id: stageId, done: str(form, "done") === "1" });
  done(back, "Step updated.");
}

/** The tick row of a manual step that is done, for attaching or removing its scan (PRE-3). */
async function tickedStep(form: FormData) {
  const placementId = str(form, "placement_id");
  const back = `/coordinator/students/${placementId}#checklist`;
  const { me, placement, student } = await staffPlacement(placementId, back);
  const stageId = str(form, "step_id");
  const stage = (await listStages()).find((s) => s.id === stageId);
  if (!stage || !stage.active || (stage.program_id && stage.program_id !== student.program_id) || !isManualStep(stage)) fail(back, "That step does not take a scan.");
  const { data: tick } = await db()
    .from("student_stage_submission")
    .select("submission_id, file_url")
    .eq("placement_id", placement.id)
    .eq("stage_id", stageId)
    .eq("status", "approved")
    .maybeSingle();
  if (!tick) fail(back, "Tick the step first, then attach its scan.");
  return { me, back, stage, tick: tick as { submission_id: string; file_url: string | null } };
}

/** PRE-3: attaches an optional scanned copy to a ticked step, stored encrypted like every upload (Encrypt-then-MAC). */
export async function attachStepScan(form: FormData) {
  const { me, back, stage, tick } = await tickedStep(form);
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) fail(back, "Choose the scan to attach.");
  if (tick.file_url) fail(back, "This step already has a scan. Remove it first to attach another.");
  const upload = await readUpload(file, ["pdf", "jpg", "png"], "The scan must be a PDF, JPG, or PNG file.");
  if (upload.error !== null) fail(back, upload.error);

  const { payload, hmac } = encryptBytes(upload.bytes);
  const path = `${str(form, "placement_id")}/step-${randomUUID()}.bin`;
  const { error: uploadError } = await db().storage.from("documents").upload(path, payload, { contentType: "application/octet-stream" });
  if (uploadError) fail(back, `Upload failed: ${uploadError.message}. Try again.`);
  const { error } = await db()
    .from("student_stage_submission")
    .update({ file_url: path, file_name: file.name.slice(0, 200), mime_type: upload.mime, size_bytes: file.size, file_hmac: hmac })
    .eq("submission_id", tick.submission_id)
    .is("file_url", null);
  if (error) {
    await db().storage.from("documents").remove([path]);
    fail(back, `Could not save the scan: ${error.message}`);
  }
  await audit(me, "placement.step_scan", "student_stage_submission", tick.submission_id, { step: stage.title, attached: true });
  done(back, `Scan attached to ${stage.title}.`);
}

/** PRE-3: removes the scan from a ticked step; the step stays ticked. */
export async function removeStepScan(form: FormData) {
  const { me, back, stage, tick } = await tickedStep(form);
  if (!tick.file_url) fail(back, "This step has no scan.");
  check(
    await db()
      .from("student_stage_submission")
      .update({ file_url: null, file_name: null, mime_type: null, size_bytes: null, file_hmac: null })
      .eq("submission_id", tick.submission_id),
    back,
  );
  await db().storage.from("documents").remove([tick.file_url]);
  await audit(me, "placement.step_scan", "student_stage_submission", tick.submission_id, { step: stage.title, attached: false });
  done(back, `Scan removed from ${stage.title}.`);
}

export async function reviewSubmission(form: FormData) {
  const placementId = str(form, "placement_id");
  const back = backPath(form, `/coordinator/students/${placementId}`);
  const { me, placement, student } = await staffPlacement(placementId, back);
  const decision = str(form, "decision");
  const remarks = optional(form, "remarks");
  if (decision !== "approved" && decision !== "rejected") fail(back, "Choose approve or return.");
  if (decision === "rejected" && !remarks) fail(back, "Add remarks so the student knows what to fix.");
  const longRemarks = tooLongProblem([["Remarks", remarks, 1000]]);
  if (longRemarks) fail(back, longRemarks);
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
  await requireStaff(); // role first, before anything is read
  const id = str(form, "endorsement_id");
  const decision = str(form, "decision");
  const { data: e } = await db().from("student_hte_preference").select("*").eq("preference_id", id).maybeSingle();
  if (!e || e.status !== "requested") fail(back, "That request was already handled.");
  const { me, placement, student } = await staffPlacement(e.placement_id as string, back);
  const { data: company } = await db().from("hte_company").select("name").eq("hte_id", e.hte_id).single();
  const longRemarks = tooLongProblem([["Remarks", optional(form, "remarks"), 500]]);
  if (longRemarks) fail(back, longRemarks);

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
  // A record that failed its integrity check is never saved over: that would hide the change (SEC-1).
  if (placement.integrity_failed.some((g) => g !== "adviser_eval")) fail(back, INTEGRITY_REFUSAL);
  const score = num(form, "presentation_score");
  if (score !== null && (score < 0 || score > 100)) fail(back, "Presentation score must be 0 to 100.");
  const presentationAt = optional(form, "presentation_at");
  if (presentationAt && !isDateTimeLocal(presentationAt)) fail(back, "Enter the presentation date and time, like 2026-12-05 10:00.");
  const longField = tooLongProblem([["Final grade", optional(form, "final_grade"), 20], ["Presentation comments", optional(form, "presentation_comments"), 4000], ["Grade notes", optional(form, "grade_notes"), 1000]]);
  if (longField) fail(back, longField);

  // The grade rules (length cap, C2 lock, who may encode) live in lib/grade-rules.ts, shared with the
  // grade sheet. Length and lock are checked before anything is saved; the role after the presentation.
  const grade = optional(form, "final_grade");
  const decision = decideGrade({
    current: { grade: placement.final_grade, notes: placement.grade_notes },
    next: { grade, notes: optional(form, "grade_notes") },
    missing: await missingDocTitles(placement.id, grade),
    canEncode: canEncodeGrade(me),
  });
  if (decision.kind === "refused" && decision.reason !== "not_coordinator") fail(back, decision.message);

  const comments = optional(form, "presentation_comments");
  const saved = await db()
    .from("placement")
    .update({
      presentation_at: optional(form, "presentation_at"),
      presentation_enc: score === null && !comments ? null : sealRecord("placement.presentation_enc", placement.id, { score, comments }),
      presentation_score: null,
      presentation_comments: null,
      updated_at: new Date().toISOString(),
    })
    .eq("placement_id", placement.id);
  check(saved, back);

  if (decision.kind === "refused") fail(back, `Presentation saved. ${decision.message}`);
  const error = await applyGrade(me, placement.id, student.id, decision);
  if (error) fail(back, `Could not save: ${error}`);
  await audit(me, "placement.grade", "placement", placement.id, undefined, {
    final_grade: grade,
    previous: placement.final_grade,
    presentation_score: score,
    previous_presentation_score: placement.presentation_score,
  });
  done(back, "Grade and presentation details saved.");
}

/** Only the program's practicum coordinator encodes final grades (admins see them but can't). */
function canEncodeGrade(me: Profile) {
  return me.role === "coordinator" && Boolean(me.coordinator_id);
}

/** Titles of the required documents not approved yet (C2). Skipped when no grade is being set. */
async function missingDocTitles(placementId: string, grade: string | null) {
  if (!grade) return [];
  const bundle = await loadPlacementBundle(placementId);
  return bundle ? missingRequirements(bundle.requirements).map((s) => s.title) : [];
}

/** Writes a decided grade and tells the student about a new one. Returns the database error, if any. */
async function applyGrade(me: Profile, placementId: string, studentUserId: string, decision: GradeDecision): Promise<string | null> {
  if (decision.kind === "set") {
    const { error } = await db()
      .from("final_grade")
      .upsert(
        {
          placement_id: placementId,
          coordinator_id: me.coordinator_id,
          grade_enc: sealRecord("final_grade.grade_enc", placementId, { grade: decision.grade, notes: decision.notes }),
          letter_grade: null,
          notes: null,
          date_encoded: new Date().toISOString(),
        },
        { onConflict: "placement_id" },
      );
    if (error) return error.message;
    if (decision.isNewGrade) await notify([studentUserId], "Your practicum grade was encoded", undefined, "/student");
  } else if (decision.kind === "clear") {
    const { error } = await db().from("final_grade").delete().eq("placement_id", placementId);
    if (error) return error.message;
    // Owner decision 2026-12-09 (walk finding C7): the student's last "grade was encoded" notice must not stand alone.
    if (decision.hadGrade) await notify([studentUserId], "Your practicum grade was removed. The coordinator will encode it again.", undefined, "/student");
  }
  return null;
}

/**
 * The class grade sheet (/coordinator/grades): saves the final grades that changed. Every row is
 * checked again here, never trusting the form: the placement must be one of this user's current
 * students (coordinatorRows scope), and the same rules as encodeGrade apply. A refused row is
 * reported and the others still save. Results go back as ?r=<placement>:<code>,...
 */
export async function saveGradeSheet(form: FormData) {
  const back = "/coordinator/grades";
  const { me, rows } = await coordinatorMonitoring();
  const byId = new Map(rows.map((r) => [r.id, r]));
  const ids = Array.from(new Set(form.getAll("placement_id").map(String).filter(Boolean))).slice(0, 2000);

  const results: string[] = [];
  let saved = 0;
  let outside = 0;
  const refusals = new Set<string>();
  for (const id of ids) {
    const raw = form.get(`grade:${id}`);
    if (typeof raw !== "string") continue; // a disabled (locked, empty) input sends nothing
    const row = byId.get(id);
    if (!row) {
      outside += 1;
      continue;
    }
    if (row.integrity_failed.includes("grade")) {
      results.push(`${id}:integrity`);
      refusals.add("A saved grade failed its integrity check. Ask the administrator to restore it from a backup.");
      continue;
    }
    const grade = raw.trim() || null;
    const decision = decideGrade({
      current: { grade: row.final_grade, notes: row.grade_notes },
      next: { grade, notes: row.grade_notes },
      missing: row.missingDocs.map((s) => s.title),
      canEncode: canEncodeGrade(me),
    });
    if (decision.kind === "unchanged") continue;
    if (decision.kind === "refused") {
      results.push(`${id}:${decision.reason}`);
      refusals.add(decision.message.replace(/ Still missing: .*$/, ""));
      continue;
    }
    const error = await applyGrade(me, id, row.student.id, decision);
    if (error) {
      results.push(`${id}:error`);
      refusals.add(`Could not save: ${error}`);
      continue;
    }
    await audit(me, "placement.grade", "placement", id, { via: "grade_sheet" }, { final_grade: grade, previous: row.final_grade });
    results.push(`${id}:saved`);
    saved += 1;
  }

  const path = results.length ? `${back}?r=${encodeURIComponent(results.join(","))}` : back;
  if (outside) refusals.add(`${outside} row${outside === 1 ? " was" : "s were"} refused: that student is not one of your current students.`);
  if (refusals.size) fail(path, `${saved} saved. Not saved: ${Array.from(refusals).join(" ")}`);
  done(path, saved ? `${saved} grade${saved === 1 ? "" : "s"} saved.` : "No grades changed.");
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
  const longField = tooLongProblem([["Title", title, 150], ["Message", optional(form, "body"), 2000]]);
  if (longField) fail(back, longField);
  const term = await getCurrentTerm();
  const programFilter = me.role === "coordinator" ? me.program_id : null;

  const roleTable: Record<string, string> = { students: "student", unplaced: "student", unfinished: "student", faculty: "faculty_adviser", hte: "hte_representative" };

  /** user_ids of the company supervisors of a program's interns this term (a coordinator's reach). */
  async function programSupervisorUserIds(programId: string) {
    if (!term) return [];
    const { data: students } = await db().from("student").select("student_id").eq("program_id", programId);
    const ids = (students ?? []).map((s) => s.student_id as string);
    if (!ids.length) return [];
    const { data: placements } = await db().from("placement").select("rep_id").eq("term_id", term.id).in("student_id", ids).not("rep_id", "is", null);
    const repIds = Array.from(new Set((placements ?? []).map((p) => p.rep_id as string)));
    if (!repIds.length) return [];
    const { data: reps } = await db().from("hte_representative").select("user_id").in("rep_id", repIds);
    return (reps ?? []).map((r) => r.user_id as string);
  }

  let userIds: string[] = [];
  if (target === "everyone" && !programFilter) {
    // Administrators: the whole school.
    const { data } = await db().from("users").select("user_id").eq("status", "active");
    userIds = (data ?? []).map((r) => r.user_id);
  } else if (target === "everyone" && programFilter) {
    // Coordinators: everyone in their own program (students, advisers, their interns' supervisors),
    // never other programs, the admin or the OSPGE.
    const [{ data: s }, { data: f }] = await Promise.all([
      db().from("student").select("user_id").eq("program_id", programFilter),
      db().from("faculty_adviser").select("user_id").eq("program_id", programFilter),
    ]);
    userIds = [...(s ?? []), ...(f ?? [])].map((r) => r.user_id as string).concat(await programSupervisorUserIds(programFilter));
  } else if (target === "hte" && programFilter) {
    // Coordinators reach only the supervisors of their own program's interns.
    userIds = await programSupervisorUserIds(programFilter);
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
  } else {
    fail(back, "Choose who receives it.");
  }
  // Every audience: no duplicates and no deactivated accounts.
  userIds = Array.from(new Set(userIds));
  if (userIds.length) {
    const { data: active } = await db().from("users").select("user_id").in("user_id", userIds).eq("status", "active");
    const activeIds = new Set((active ?? []).map((r) => r.user_id));
    userIds = userIds.filter((id) => activeIds.has(id));
  }
  if (!userIds.length) fail(back, "No one is in that group yet, so nothing was sent.");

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
  // Server limits match the form (MF1, 2026-12-14; CLAUDE.md 16).
  const longDept = settingsTooLong("department", (f) => optional(form, f));
  if (longDept) fail(back, longDept);
  // Ad1: one department per code (case and spaces ignored), also when an existing one is renamed.
  const { data: others } = await db().from("department").select("department_id, code");
  if (taken(row.code, (others ?? []).map((d) => ({ id: d.department_id as string, value: d.code as string })), id))
    fail(back, `A department with the code ${row.code} already exists. Edit that one instead.`);
  if (id) {
    const { data, error } = await db().from("department").update(row).eq("department_id", id).select("department_id").maybeSingle();
    if (error) fail(back, error.message);
    if (!data) fail(back, "That department was not found.");
  } else {
    const { error } = await db().from("department").insert(row);
    if (error) fail(back, error.message);
  }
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
  const longProgram = settingsTooLong("program", (f) => optional(form, f)); // MF1
  if (longProgram) fail(back, longProgram);
  // Ad3, Ad4: plain messages instead of the database's own; the limits only keep the numbers storable.
  const numberProblem =
    wholeNumberProblem(row.required_hours, "Required hours", 0, 10000) ?? wholeNumberProblem(row.max_preferred_hte, "Max open endorsement requests", 1, 50, false);
  if (numberProblem) fail(back, numberProblem);
  const [{ data: dept }, { data: others }] = await Promise.all([
    db().from("department").select("department_id").eq("department_id", row.department_id).maybeSingle(),
    db().from("program").select("program_id, code"),
  ]);
  if (!dept) fail(back, "That department no longer exists. Choose another.");
  // Ad2: one program per code (case and spaces ignored).
  if (taken(row.code, (others ?? []).map((p) => ({ id: p.program_id as string, value: p.code as string })), id))
    fail(back, `A program with the code ${row.code} already exists. Edit that one instead.`);
  if (id) {
    const { data, error } = await db().from("program").update(row).eq("program_id", id).select("program_id").maybeSingle();
    if (error) fail(back, error.message);
    if (!data) fail(back, "That program was not found.");
  } else {
    const { error } = await db().from("program").insert(row);
    if (error) fail(back, error.message);
  }
  await audit(me, id ? "program.update" : "program.create", "program", id, row);
  done(back, `${row.code} saved.`);
}

export async function saveTerm(form: FormData) {
  const me = await requireRole("admin");
  const back = "/coordinator/settings";
  const name = str(form, "name");
  if (!name) fail(back, "Term name is required.");
  const longTerm = settingsTooLong("term", (f) => optional(form, f)); // MF1
  if (longTerm) fail(back, longTerm);
  const datesProblem = termDatesProblem(optional(form, "starts_on"), optional(form, "ends_on"));
  if (datesProblem) fail(back, datesProblem);
  // Ad5: the database only refuses the exact same name; "ay 2026-2027 term 2" is the same term.
  const { data: others } = await db().from("term").select("term_id, name");
  if (taken(name, (others ?? []).map((t) => ({ id: t.term_id as string, value: t.name as string }))))
    fail(back, `A term named ${name} already exists.`);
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
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
    fail("/coordinator/settings", "Choose a valid term.");
  }
  // Both updates run in one database transaction, so there is always exactly one current term.
  const { error } = await db().rpc("set_current_term", { p_term_id: id });
  if (error) fail("/coordinator/settings", `Could not change the current term: ${error.message}`);
  const { created, finished } = await ensurePlacementsForTerm(id);
  await audit(me, "term.set_current", "term", id, { placements_created: created, finished_skipped: finished });
  const skippedNote = finished ? ` ${finished} finished student${finished === 1 ? " was" : "s were"} skipped.` : "";
  done("/coordinator/settings", `Current term changed. ${created} student${created === 1 ? "" : "s"} got a practicum record for it.${skippedNote}`);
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
  const longStage = settingsTooLong("stage", (f) => optional(form, f)); // MF1
  if (longStage) fail(back, longStage);
  // Ad3, Ad6: plain messages, and only the "Done when" choices the form offers.
  const orderProblem = wholeNumberProblem(num(form, "sort"), "Order", 0, 9999);
  if (orderProblem) fail(back, orderProblem);
  if (!AUTO_KEYS.some((k) => k.key === (row.auto_key ?? ""))) fail(back, "Choose when the step is done from the list.");
  if (programId) {
    const { data: program } = await db().from("program").select("program_id").eq("program_id", programId).maybeSingle();
    if (!program) fail(back, "Choose a program from the list.");
  }
  if (id) {
    const { data, error } = await db().from("pre_deployment_stage").update(row).eq("stage_id", id).select("stage_id").maybeSingle();
    if (error) fail(back, error.message);
    if (!data) fail(back, "That checklist item was not found.");
  } else {
    const { error } = await db().from("pre_deployment_stage").insert(row);
    if (error) fail(back, error.message);
  }
  await audit(me, id ? "stage.update" : "stage.create", "pre_deployment_stage", id, { title: row.stage_name });
  done(back, "Checklist item saved.");
}

export async function saveCriterion(form: FormData) {
  const me = await requireRole("admin");
  const back = "/coordinator/settings?tab=evaluation";
  const id = optional(form, "id");
  const kind = str(form, "kind");
  if (kind !== "performance" && kind !== "host") fail(back, "Choose the evaluation type.");
  const row = { kind, section: optional(form, "section"), label: str(form, "label"), sort: num(form, "sort") ?? 0, source: optional(form, "source"), active: str(form, "active") !== "0" };
  if (!row.label) fail(back, "Criterion text is required.");
  // Server limits match the form (CLAUDE.md 16); the source too since MF1 (2026-12-14).
  const longCriterion = settingsTooLong("criterion", (f) => optional(form, f));
  if (longCriterion) fail(back, longCriterion);
  const orderProblem = wholeNumberProblem(num(form, "sort"), "Sort order", 0, 9999); // Ad3
  if (orderProblem) fail(back, orderProblem);
  if (id) {
    const { data, error } = await db().from("evaluation_criterion").update(row).eq("criterion_id", id).select("criterion_id").maybeSingle();
    if (error) fail(back, error.message);
    if (!data) fail(back, "That criterion was not found.");
  } else {
    const { error } = await db().from("evaluation_criterion").insert(row);
    if (error) fail(back, error.message);
  }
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
  const longAssessment = settingsTooLong("assessment", (f) => optional(form, f)); // MF1
  if (longAssessment) fail(back, longAssessment);
  const { data: program } = await db().from("program").select("program_id").eq("program_id", programId).maybeSingle();
  if (!program) fail(back, "That program no longer exists."); // Ad3
  const criteria = { items, source: optional(form, "source") };
  const id = optional(form, "assessment_id");
  const { data: saved, error } = id
    ? await db().from("skill_assessment").update({ title: optional(form, "title"), criteria }).eq("assessment_id", id).eq("program_id", programId).select("assessment_id")
    : await db().from("skill_assessment").insert({ program_id: programId, title: optional(form, "title"), criteria, created_by: me.id }).select("assessment_id");
  if (error) fail(back, error.message);
  // Ad7: an assessment of another program (or one removed meanwhile) changed nothing; say so instead of "saved".
  if (!saved?.length) fail(back, "That assessment was not found for this program. Reload the page and try again.");
  await audit(me, "assessment.save", "skill_assessment", id, { program_id: programId, items: items.length });
  done(back, `Assessment saved with ${items.length} items.`);
}

// ------------------------------------------------------------------ sections (DUR-2)
// A coordinator manages the sections of their own program in the current term; an admin, every program's.
// Sections only group students (aike, 2026-11-27).

const SECTIONS = "/coordinator/sections";

/** Loads a section the signed-in staff member may change, or stops with a message. */
async function sectionForStaff(me: Profile, sectionId: string, back: string): Promise<Section> {
  const section = await getSection(sectionId || null);
  if (!section || (me.role !== "admin" && section.program_id !== me.program_id)) fail(back, "That section is outside your program.");
  return section;
}

export async function createSection(form: FormData) {
  const me = await requireStaff();
  const programId = me.role === "admin" ? optional(form, "program_id") : me.program_id;
  if (!programId) fail(SECTIONS, "Choose a program.");
  const term = await getCurrentTerm();
  if (!term || !term.is_current) fail(SECTIONS, "No current term. The administrator sets one in Settings.");
  const name = normalizeSectionName(str(form, "name"));
  if (!name) fail(SECTIONS, "Section names are 1 to 40 characters.");
  if (sectionNameTaken(await listSections({ termId: term.id, programIds: [programId] }), name)) fail(SECTIONS, `${name} already exists this term.`);
  const result = await db().from("section").insert({ program_id: programId, term_id: term.id, name }).select("section_id").single();
  check(result, SECTIONS, `${name} already exists this term.`);
  await audit(me, "section.create", "section", result.data?.section_id ?? null, { name, program_id: programId, term_id: term.id });
  done(SECTIONS, `Section ${name} added.`);
}

export async function renameSection(form: FormData) {
  const me = await requireStaff();
  const section = await sectionForStaff(me, str(form, "section_id"), SECTIONS);
  const name = normalizeSectionName(str(form, "name"));
  if (!name) fail(SECTIONS, "Section names are 1 to 40 characters.");
  if (name === section.name) done(SECTIONS, "Nothing changed.");
  if (sectionNameTaken(await listSections({ termId: section.term_id, programIds: [section.program_id] }), name, section.id)) fail(SECTIONS, `${name} already exists this term.`);
  check(await db().from("section").update({ name }).eq("section_id", section.id), SECTIONS, `${name} already exists this term.`);
  await audit(me, "section.rename", "section", section.id, { from: section.name, to: name });
  done(SECTIONS, `${section.name} renamed to ${name}.`);
}

export async function deleteSection(form: FormData) {
  const me = await requireStaff();
  const section = await sectionForStaff(me, str(form, "section_id"), SECTIONS);
  const { count } = await db().from("placement").select("placement_id", { count: "exact", head: true }).eq("section_id", section.id);
  if (!canDeleteSection(count ?? 0)) fail(SECTIONS, `Move its ${count} student${count === 1 ? "" : "s"} to another section first.`);
  check(await db().from("section").delete().eq("section_id", section.id), SECTIONS);
  await audit(me, "section.delete", "section", section.id, { name: section.name });
  done(SECTIONS, `Section ${section.name} deleted.`);
}

/** Puts the ticked students (placement_id, repeated) in one section, or takes them out of theirs (section_id "none"). */
export async function assignSection(form: FormData) {
  const me = await requireStaff();
  const back = backPath(form, "/coordinator/students");
  const ids = Array.from(new Set(form.getAll("placement_id").map(String).filter(Boolean)));
  if (!ids.length) fail(back, "Tick at least one student first.");
  if (ids.length > 500) fail(back, "Move up to 500 students at a time.");
  const choice = parseSectionChoice(optional(form, "section_id"));
  if (!choice) fail(back, "Choose a section to move the ticked students to.");
  const section = "sectionId" in choice ? await sectionForStaff(me, choice.sectionId, back) : null;

  // Only placements the staff member covers; others are ignored as if they were not ticked.
  const scope = await staffStudentFilter(me);
  const { data } = await db().from("placement").select("placement_id, student_id, term_id").in("placement_id", ids);
  const placements = ((data ?? []) as { placement_id: string; student_id: string; term_id: string | null }[]).filter((p) => !scope || scope.includes(p.student_id));
  if (!placements.length) fail(back, "None of those students are in your program.");
  const { data: students } = await db().from("student").select("student_id, program_id").in("student_id", placements.map((p) => p.student_id));
  const programOf = new Map(((students ?? []) as { student_id: string; program_id: string }[]).map((s) => [s.student_id, s.program_id]));
  const rows = placements.map((p) => ({ ...p, programId: programOf.get(p.student_id) ?? null }));

  let fit = rows;
  let skipped = 0;
  if (section) {
    const split = splitByProgram(rows, section.program_id);
    fit = split.fit.filter((r) => sectionFitsPlacement(section, r, r.programId));
    skipped = rows.length - fit.length;
  }
  if (!fit.length) fail(back, `None of the ticked students can join ${section?.name ?? "that section"}: they are in another program or term.`);
  check(await db().from("placement").update({ section_id: section?.id ?? null, updated_at: new Date().toISOString() }).in("placement_id", fit.map((r) => r.placement_id)), back);
  await audit(me, "section.assign", "section", section?.id ?? null, { count: fit.length, skipped });
  const who = `${fit.length} student${fit.length === 1 ? "" : "s"}`;
  const skippedText = skipped ? ` Skipped ${skipped} from another program or term.` : "";
  done(back, section ? `Moved ${who} to ${section.name}.${skippedText}` : `Took ${who} out of their section.`);
}

/**
 * PRE-1: marks the ticked students (placement_id, repeated) qualified for this term's practicum,
 * or undoes the mark (qualified "0"). A mark and a filter only: it blocks nothing, because the
 * qualification rule is not confirmed for every program (system-definition §5).
 */
/**
 * ASM-5 (aike, 2026-12-13): reopens the skill assessment for one student, with a reason. Only for an
 * unforeseen problem (internet drop, misread scale, unclear instructions), never to improve a score.
 * Every take is kept; the reopen and its reason are logged.
 */
export async function reopenAssessment(form: FormData) {
  const placementId = str(form, "placement_id");
  const back = `/coordinator/students/${placementId}`;
  const { me, placement, student } = await staffPlacement(placementId, back);
  const reason = str(form, "reason").trim();
  const problem = retakeReasonProblem(reason);
  if (problem) fail(back, problem);
  const [latest, retakes] = await Promise.all([getLatestAssessment(placement.student_id), listRetakes(placement.student_id)]);
  if (latest.state !== "ok") fail(back, "The student can already take the assessment: there is nothing to reopen.");
  if (retakes.some((r) => !r.usedAt)) fail(back, "The assessment is already reopened for this student.");
  const { error } = await db().from("assessment_retake").insert({ student_id: placement.student_id, reason, opened_by: me.id });
  if (error) fail(back, error.code === "23505" ? "The assessment is already reopened for this student." : `Could not save: ${error.message}`);
  await audit(me, "assessment.reopen", "student", placement.student_id, { reason });
  await notify([student.id], "Your skill assessment is reopened", `You may take it once more. Reason: ${reason}`, "/student/assessment");
  done(back, `Reopened the skill assessment for ${student.full_name}.`);
}

/**
 * PRE-14 (aike, 2026-12-13): a placed student's endorsement form is greyed out. The coordinator opens it
 * again for one student (e.g. the placement fell through) and closes it when done ("allow" "1" or "0").
 */
export async function setNewEndorsementAllowed(form: FormData) {
  const placementId = str(form, "placement_id");
  const back = `/coordinator/students/${placementId}#endorsements`;
  const { me, student } = await staffPlacement(placementId, back);
  const allow = str(form, "allow") === "1";
  check(await db().from("placement").update({ new_endorsement_allowed: allow, updated_at: new Date().toISOString() }).eq("placement_id", placementId), back);
  await audit(me, "placement.new_endorsement", "placement", placementId, { allow });
  if (allow) await notify([student.id], "You may request a new endorsement", "Your coordinator opened a new endorsement request for you.", "/student/endorsements");
  done(back, allow ? `${student.full_name} can request a new endorsement.` : `Closed new endorsement requests for ${student.full_name}.`);
}

export async function setQualified(form: FormData) {
  const me = await requireStaff();
  const back = backPath(form, "/coordinator/students");
  const ids = Array.from(new Set(form.getAll("placement_id").map(String).filter(Boolean)));
  if (!ids.length) fail(back, "Tick at least one student first.");
  if (ids.length > 500) fail(back, "Mark up to 500 students at a time.");
  const qualified = parseQualifiedChoice(optional(form, "qualified"));
  if (qualified === null) fail(back, "Choose to mark the students qualified or to undo it.");

  // Only placements the staff member covers; others are ignored as if they were not ticked.
  const scope = await staffStudentFilter(me);
  const { data } = await db().from("placement").select("placement_id, student_id").in("placement_id", ids);
  const fit = ((data ?? []) as { placement_id: string; student_id: string }[]).filter((p) => !scope || scope.includes(p.student_id)).map((p) => p.placement_id);
  if (!fit.length) fail(back, "None of those students are in your program.");

  const now = new Date().toISOString();
  // Marking keeps the first date and who marked it for students who were already qualified.
  const update = db()
    .from("placement")
    .update(qualified ? { qualified_at: now, qualified_by: me.id, updated_at: now } : { qualified_at: null, qualified_by: null, updated_at: now })
    .in("placement_id", fit);
  check(await (qualified ? update.is("qualified_at", null) : update), back);
  await audit(me, "placement.qualified", "placement", fit.length === 1 ? fit[0] : null, { qualified, count: fit.length });
  const who = fit.length === 1 ? "1 student" : `${fit.length} students`;
  done(back, qualified ? `Marked ${who} qualified.` : `Removed the qualified mark from ${who}.`);
}

// The Students list's bulk buttons. A button with its own formAction loses its name/value (React uses the
// name for the action reference), so each bulk choice is its own action that sets "qualified" itself.
export async function markSelectedQualified(form: FormData) {
  form.set("qualified", "1");
  return setQualified(form);
}

export async function undoSelectedQualified(form: FormData) {
  form.set("qualified", "0");
  return setQualified(form);
}

// ------------------------------------------------------------------ sign-in and the practicum list
// (Microsoft sign-in plan, docs/superpowers/plans/2026-12-15-microsoft-login.md)

export type CodeState = { code?: string; expires?: string; error?: string; name?: string };

/**
 * A one-time activation code for a company supervisor, shown to the coordinator once (never put in
 * a URL or stored readable). It replaces any earlier unused code. First sign-in and forgotten passwords.
 */
export async function issueActivationCode(_prev: CodeState, form: FormData): Promise<CodeState> {
  const me = await requireStaff();
  const id = str(form, "id");
  const target = await getProfile(id);
  if (!target || target.role !== "hte") return { error: "Activation codes are for company supervisors only." };
  if (!target.active) return { error: "Reactivate the account first." };
  let allowed = await canManageAccount(me, target);
  if (!allowed && me.role === "coordinator") {
    // A coordinator may also issue codes to a supervisor they registered themselves, before any student is assigned.
    const { count } = await db().from("audit_log").select("log_id", { count: "exact", head: true }).eq("action", "account.create").eq("entity_id", id).eq("actor_id", me.id);
    allowed = Boolean(count);
  }
  if (!allowed) return { error: "You can't issue a code for that supervisor." };
  const code = generateCode();
  const now = new Date();
  await db().from("hte_activation").update({ revoked_at: now.toISOString() }).eq("user_id", id).is("used_at", null).is("revoked_at", null);
  const expires = expiryFrom(now);
  const { error } = await db().from("hte_activation").insert({ user_id: id, code_hash: keyedHash(codeMessage(id, code)), expires_at: expires.toISOString(), created_by: me.id });
  if (error) return { error: `Could not create the code: ${error.message}` };
  await audit(me, "account.activation_code_issued", "users", id, { expires_at: expires.toISOString() });
  return { code, expires: expires.toISOString(), name: target.full_name };
}

/** Removes or restores a student's place on the current term's practicum list (never deletes the student). */
export async function setEligibility(form: FormData) {
  const me = await requireStaff();
  const back = backPath(form, "/coordinator/accounts");
  const id = str(form, "id");
  const on = str(form, "on") === "1";
  const target = await getProfile(id);
  if (!target || target.role !== "student" || !target.student_id || !(await canManageAccount(me, target))) fail(back, "You can't change that student.");
  const term = await getCurrentTerm();
  if (!term?.is_current) fail(back, "Set a current term first.");
  const now = new Date().toISOString();
  check(
    await db()
      .from("student_term")
      .upsert(on ? { student_id: target.student_id, term_id: term.id, added_by: me.id, added_at: now, removed_at: null, removed_by: null } : { student_id: target.student_id, term_id: term.id, removed_at: now, removed_by: me.id }),
    back,
  );
  await audit(me, on ? "access.eligibility_restored" : "access.eligibility_removed", "student_term", target.student_id, { term_id: term.id, user_id: id });
  done(back, on ? `${target.full_name} is back on the ${term.name} list.` : `${target.full_name} is off the ${term.name} list and can't open the practicum pages. Their records are kept.`);
}

/** Approves (registers the student, linked to their Microsoft sign-in) or rejects with a reason. */
export async function decideAccessRequest(form: FormData) {
  const me = await requireStaff();
  const back = "/coordinator/access";
  const id = str(form, "id");
  const approve = str(form, "decision") === "approve";
  const reason = str(form, "reason");
  const { data: request } = await db().from("access_request").select("*").eq("request_id", id).maybeSingle();
  if (!request || request.status !== "pending") fail(back, "That request was already decided.");
  if (me.role === "coordinator" && request.program_id !== me.program_id) fail(back, "That request is for another program.");
  if (!approve) {
    if (reason.length < 3) fail(back, "Give the student a reason (at least 3 characters).");
    if (reason.length > 500) fail(back, "Keep the reason under 500 characters.");
  }
  if (approve) {
    const term = await getCurrentTerm();
    if (!term || term.id !== request.term_id) fail(back, "This request is for an earlier term. Reject it with a reason; the student can request again.");
    // Already registered (taken off the list, or uploaded after asking): put them back on the list instead.
    const email = String(request.email).toLowerCase();
    const { data: sameEmail } = await db().from("users").select("user_id, auth_user_id").eq("role", "student").ilike("email", email.replace(/[\\%_]/g, "\\$&")).maybeSingle();
    const existing = sameEmail ? await getProfile(sameEmail.user_id) : null;
    if (existing && (!existing.student_id || !(await canManageAccount(me, existing)))) fail(back, "This student is already registered in another program. Ask the administrator.");
    if (existing && !existing.active) fail(back, "This student's account is deactivated. Reactivate it on the Accounts page first.");
    if (existing) {
      if (!sameEmail?.auth_user_id) check(await db().from("users").update({ auth_user_id: request.auth_user_id }).eq("user_id", existing.id), back);
      check(
        await db().from("student_term").upsert({ student_id: existing.student_id, term_id: term.id, added_by: me.id, added_at: new Date().toISOString(), removed_at: null, removed_by: null }),
        back,
      );
    }
    const error = existing ? null : await createUser(me, {
      role: "student",
      name: request.name,
      email: String(request.email).toLowerCase(),
      password: "",
      program_id: request.program_id,
      student_number: request.student_number,
      section_id: null,
      year_level: null,
      hte_id: null,
      position: null,
      max_load: null,
      auth_user_id: request.auth_user_id,
    });
    if (error) fail(back, `Could not approve: ${error}`);
  }
  const { data: decided, error: decideError } = await db()
    .from("access_request")
    .update({ status: approve ? "approved" : "rejected", reason: approve ? null : reason, decided_by: me.id, decided_at: new Date().toISOString() })
    .eq("request_id", id)
    .eq("status", "pending")
    .select("request_id")
    .maybeSingle();
  if (decideError) fail(back, decideError.message);
  if (!decided) fail(back, "That request was already decided.");
  await audit(me, approve ? "access.request_approved" : "access.request_rejected", "access_request", id, { email: request.email, reason: approve ? null : reason });
  done(back, approve ? `${request.name} can now use the system. They check their details on their next sign-in.` : "Rejected. The student sees your reason.");
}

/** Marks a student's "Something is wrong" request as handled. */
export async function resolveCorrection(form: FormData) {
  const me = await requireStaff();
  const back = "/coordinator/access";
  const id = str(form, "id");
  const { data: request } = await db().from("correction_request").select("request_id, user_id, status").eq("request_id", id).maybeSingle();
  if (!request || request.status !== "open") fail(back, "That correction was already handled.");
  if (!(await canManageAccount(me, await getProfile(request.user_id)))) fail(back, "That student is outside your program.");
  check(await db().from("correction_request").update({ status: "resolved", resolved_by: me.id, resolved_at: new Date().toISOString() }).eq("request_id", id), back);
  await audit(me, "student.correction_resolved", "correction_request", id);
  done(back, "Marked as handled.");
}

export type ListState = { rows?: CheckedRow[]; counts?: ReturnType<typeof countVerdicts>; error?: string; saved?: string; csv?: string; termId?: string; fileName?: string };

/** What the checks compare against: programs, sections of the term, and existing accounts. */
async function listContext(me: Profile, termId: string, emails: string[], numbers: string[]): Promise<ListContext> {
  const ownProgramId = me.role === "admin" ? null : me.program_id;
  const [programs, sections] = await Promise.all([listPrograms(), listSections({ termId, programIds: ownProgramId ? [ownProgramId] : null })]);
  const sectionMap = new Map<string, Set<string>>();
  for (const s of sections) sectionMap.set(s.program_id, (sectionMap.get(s.program_id) ?? new Set()).add(s.name.toLowerCase()));

  const [{ data: byEmailUsers }, { data: byNumber }] = await Promise.all([
    emails.length ? db().from("users").select("user_id, email, name, role").in("email", emails) : Promise.resolve({ data: [] as { user_id: string; email: string; name: string; role: string }[] }),
    numbers.length ? db().from("student").select("student_id, user_id, student_number, program_id, year_level").in("student_number", numbers) : Promise.resolve({ data: [] as { student_id: string; user_id: string; student_number: string; program_id: string | null; year_level: number | null }[] }),
  ]);
  const studentUserIds = Array.from(new Set([...(byEmailUsers ?? []).filter((u) => u.role === "student").map((u) => u.user_id), ...(byNumber ?? []).map((s) => s.user_id)]));
  const [{ data: students }, { data: users }] = await Promise.all([
    studentUserIds.length ? db().from("student").select("student_id, user_id, student_number, program_id, year_level").in("user_id", studentUserIds) : Promise.resolve({ data: [] as { student_id: string; user_id: string; student_number: string; program_id: string | null; year_level: number | null }[] }),
    studentUserIds.length ? db().from("users").select("user_id, email, name").in("user_id", studentUserIds) : Promise.resolve({ data: [] as { user_id: string; email: string; name: string }[] }),
  ]);
  const studentIds = (students ?? []).map((s) => s.student_id);
  const { data: listed } = studentIds.length ? await db().from("student_term").select("student_id, removed_at").eq("term_id", termId).in("student_id", studentIds) : { data: [] };
  const listedSet = new Set((listed ?? []).filter((r) => !r.removed_at).map((r) => r.student_id));
  const userById = new Map((users ?? []).map((u) => [u.user_id, u]));
  const studentsByEmail = new Map<string, ExistingStudent>();
  const studentsByNumber = new Map<string, ExistingStudent>();
  for (const s of students ?? []) {
    const u = userById.get(s.user_id);
    if (!u) continue;
    const e: ExistingStudent = { user_id: s.user_id, student_id: s.student_id, email: String(u.email).toLowerCase(), student_number: s.student_number, name: u.name, program_id: s.program_id, year_level: s.year_level, listed: listedSet.has(s.student_id) };
    studentsByEmail.set(e.email, e);
    studentsByNumber.set(e.student_number, e);
  }
  return {
    programs: new Map(programs.map((p) => [p.code.toUpperCase(), p.id])),
    ownProgramId,
    sections: sectionMap,
    studentsByEmail,
    studentsByNumber,
    otherRoleEmails: new Set((byEmailUsers ?? []).filter((u) => u.role !== "student").map((u) => String(u.email).toLowerCase())),
    schoolDomains: schoolDomains(),
  };
}

async function checkUpload(me: Profile, form: FormData): Promise<{ rows: CheckedRow[]; csv: string; termId: string; fileName: string } | { error: string }> {
  const termId = str(form, "term_id");
  const { data: term } = await db().from("term").select("term_id").eq("term_id", termId).maybeSingle();
  if (!term) return { error: "Choose the term." };
  let csv = String(form.get("csv") ?? "");
  let fileName = String(form.get("file_name") ?? "");
  const file = form.get("file");
  if (file instanceof File && file.size > 0) {
    if (file.size > 1024 * 1024) return { error: "The file is over 1 MB. Split it into smaller lists." };
    csv = await file.text();
    fileName = file.name;
  }
  if (!csv.trim()) return { error: "Choose a CSV file." };
  const { rows, error } = readList(csv);
  if (error) return { error };
  const ctx = await listContext(me, termId, Array.from(new Set(rows.map((r) => r.school_email).filter(Boolean))), Array.from(new Set(rows.map((r) => r.student_number).filter(Boolean))));
  return { rows: checkList(rows, ctx), csv, termId, fileName: fileName.slice(0, 200) };
}

/** Step 1: the preview. Nothing is saved. */
export async function previewStudentList(_prev: ListState, form: FormData): Promise<ListState> {
  const me = await requireStaff();
  const result = await checkUpload(me, form);
  if ("error" in result) return { error: result.error };
  return { rows: result.rows, counts: countVerdicts(result.rows), csv: result.csv, termId: result.termId, fileName: result.fileName };
}

/** Step 2: saves the new and updated rows, checked again on the server. Never deletes anyone. */
export async function saveStudentList(_prev: ListState, form: FormData): Promise<ListState> {
  const me = await requireStaff();
  const result = await checkUpload(me, form);
  if ("error" in result) return { error: result.error };
  const { rows, termId, fileName } = result;
  const counts = countVerdicts(rows);
  const programId = me.role === "admin" ? (rows.find((r) => r.programId)?.programId ?? null) : me.program_id;
  if (!programId) return { error: "No valid rows to save." };
  const { data: upload, error: uploadError } = await db().from("csv_upload").insert({ uploaded_by: me.id, program_id: programId, term_id: termId, file_name: fileName || null, counts }).select("upload_id").single();
  if (uploadError || !upload) return { error: `Could not record the upload: ${uploadError?.message}` };

  const term = await getCurrentTerm();
  const sectionIds = new Map<string, string>();
  if (term?.id === termId) for (const s of await listSections({ termId, programIds: null })) sectionIds.set(`${s.program_id}:${s.name.toLowerCase()}`, s.id);
  const problems: string[] = [];
  let added = 0;
  let updated = 0;
  for (const r of rows) {
    if (r.verdict === "new") {
      const error = await createUser(me, {
        role: "student",
        name: r.name,
        email: r.row.school_email,
        password: "",
        program_id: r.programId ?? null,
        student_number: r.row.student_number,
        section_id: r.row.section ? (sectionIds.get(`${r.programId}:${r.row.section.toLowerCase()}`) ?? null) : null,
        year_level: r.yearLevel,
        hte_id: null,
        position: null,
        max_load: null,
        upload_id: upload.upload_id,
      });
      if (error) problems.push(`Line ${r.line}: ${error}`);
      else added += 1;
      // createUser lists the student for the current term; another term needs its own row.
      if (!error && term?.id !== termId) {
        const { data: s } = await db().from("student").select("student_id").eq("student_number", r.row.student_number).maybeSingle();
        if (s) await db().from("student_term").upsert({ student_id: s.student_id, term_id: termId, added_by: me.id, upload_id: upload.upload_id, removed_at: null, removed_by: null });
      }
    } else if ((r.verdict === "updated" || r.verdict === "unchanged") && r.existing) {
      const e = r.existing;
      if (r.verdict === "updated") {
        let rowProblem: string | null = null;
        if (e.name !== r.name) {
          const { error: uErr } = await db().from("users").update({ name: r.name, updated_at: new Date().toISOString() }).eq("user_id", e.user_id);
          if (uErr) rowProblem = uErr.message;
        }
        if (!rowProblem && r.yearLevel !== null && e.year_level !== r.yearLevel) {
          const { error: sErr } = await db().from("student").update({ year_level: r.yearLevel }).eq("student_id", e.student_id);
          if (sErr) rowProblem = sErr.message;
        }
        if (!rowProblem && !e.listed) {
          const { error: tErr } = await db().from("student_term").upsert({ student_id: e.student_id, term_id: termId, added_by: me.id, added_at: new Date().toISOString(), upload_id: upload.upload_id, removed_at: null, removed_by: null });
          if (tErr) rowProblem = tErr.message;
        }
        if (rowProblem) problems.push(`Line ${r.line}: ${rowProblem}`);
        else updated += 1;
      }
      const sectionId = r.row.section ? sectionIds.get(`${r.programId}:${r.row.section.toLowerCase()}`) : null;
      if (sectionId) {
        const profile = await getProfile(e.user_id);
        const placement = profile ? await ensureCurrentPlacement(profile) : null;
        if (placement) {
          const { error: pErr } = await db().from("placement").update({ section_id: sectionId }).eq("placement_id", placement.id);
          if (pErr) problems.push(`Line ${r.line}: ${pErr.message}`);
        }
      }
    }
  }
  const final = { ...counts, added, updated_saved: updated, problems: problems.length };
  await db().from("csv_upload").update({ counts: final }).eq("upload_id", upload.upload_id);
  await audit(me, "access.list_uploaded", "csv_upload", upload.upload_id, { file_name: fileName, term_id: termId, ...final });
  const skipped = counts.duplicate + counts.invalid;
  return {
    saved: `Saved: ${added} new, ${updated} updated, ${counts.unchanged} already on the list${skipped ? `, ${skipped} skipped (duplicates or errors)` : ""}. Nobody was removed.${problems.length ? ` Problems: ${problems.slice(0, 5).join("; ")}` : ""}`,
  };
}
