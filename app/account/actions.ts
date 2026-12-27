"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import { db } from "@/lib/db";
import { audit } from "@/lib/audit";
import { fail, str } from "@/lib/flash";
import { getAuthUser, getSessionState, linkedRows, ROLE_COOKIE } from "@/lib/session";
import { getCurrentTerm } from "@/lib/practicum";
import { isSchoolEmail } from "@/lib/login-config";
import { requireRole } from "@/lib/auth";

export async function signOutAction() {
  (await cookies()).delete(ROLE_COOKIE);
  await (await createClient()).auth.signOut();
  redirect("/login");
}

/** Picks one of the person's own roles. Anything else is refused: the list comes from our records. */
export async function chooseRole(form: FormData) {
  const user = await getAuthUser();
  if (!user) redirect("/login");
  const id = str(form, "id");
  const row = (await linkedRows(user.id)).find((r) => r.user_id === id && r.status === "active");
  if (!row) fail("/account/choose-role", "Choose one of your roles.");
  (await cookies()).set(ROLE_COOKIE, row.user_id, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/" });
  await audit({ id: row.user_id, email: row.email }, "auth.role_chosen", "users", row.user_id, { role: row.role });
  redirect("/");
}

/** A school user who is not on this term's list asks the coordinator for access. */
export async function requestAccess(form: FormData) {
  const back = "/account/status";
  const state = await getSessionState();
  if (state.kind !== "not-eligible") redirect("/");
  if (state.provider !== "azure" || !isSchoolEmail(state.email)) fail(back, "Only students signed in with their MCL Microsoft account can request access.");
  const term = await getCurrentTerm();
  if (!term?.is_current) fail(back, "There is no current term yet. Try again later.");
  const studentNumber = str(form, "student_number");
  const programId = str(form, "program_id");
  const note = str(form, "note");
  if (!studentNumber) fail(back, "Enter your student number.");
  if (studentNumber.length > 40) fail(back, "Student numbers are up to 40 characters.");
  if (note.length > 500) fail(back, "The note is up to 500 characters.");
  const { data: program } = await db().from("program").select("program_id").eq("program_id", programId).maybeSingle();
  if (!program) fail(back, "Choose your program from the list.");
  const name = (state.name || state.email).slice(0, 150);
  const { error } = await db().from("access_request").insert({
    auth_user_id: state.authUserId,
    email: state.email,
    name,
    student_number: studentNumber,
    program_id: programId,
    term_id: term.id,
    note: note || null,
  });
  if (error) fail(back, error.code === "23505" ? "You already have a request waiting for this term." : `Could not send the request: ${error.message}`);
  await audit(null, "access.requested", "access_request", null, { email: state.email, program_id: programId, term_id: term.id });
  redirect(`${back}?ok=${encodeURIComponent("Request sent. Your coordinator will review it.")}`);
}

/** First sign-in: the student confirms the details from the list. */
export async function confirmDetails() {
  const me = await requireRole("student");
  await db().from("users").update({ details_confirmed_at: new Date().toISOString() }).eq("user_id", me.id);
  await audit(me, "student.details_confirmed", "users", me.id);
  redirect("/student");
}

/** "Something is wrong": a correction request to the coordinator. The student still continues. */
export async function reportDetailsProblem(form: FormData) {
  const me = await requireRole("student");
  const message = str(form, "message");
  if (message.length < 3) fail("/account/details", "Say what is wrong (at least 3 characters).");
  if (message.length > 1000) fail("/account/details", "Keep it under 1,000 characters.");
  const { error } = await db().from("correction_request").insert({ user_id: me.id, message });
  if (error) fail("/account/details", `Could not send it: ${error.message}`);
  await db().from("users").update({ details_confirmed_at: new Date().toISOString() }).eq("user_id", me.id);
  await audit(me, "student.correction_requested", "correction_request", null);
  redirect(`/student?ok=${encodeURIComponent("Sent to your coordinator. You can keep using the system while they check it.")}`);
}
