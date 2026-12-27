"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import { db } from "@/lib/db";
import { audit } from "@/lib/audit";
import { keyedHash, sameHash } from "@/lib/crypto";
import { ACTIVATION_MINUTES, activationProblem, codeMessage, looksLikeCode } from "@/lib/activation";
import { ACTIVATION_COOKIE, activationDetails, clearActivationCookie, signActivation, supervisorRow } from "@/lib/supervisor-activation";
import { getSessionState } from "@/lib/session";

export type SupervisorState = { step: "email" | "secret"; email: string; error?: string };

/** One message for every failure, so nobody can learn which emails are registered or activated. */
const GENERIC = "Wrong email, password or activation code. If your code stopped working, ask your practicum coordinator for a new one.";

function emailFrom(form: FormData) {
  const value = form.get("email");
  return typeof value === "string" ? value.trim().toLowerCase().slice(0, 200) : "";
}

/**
 * Step 1 takes the email only; step 2 takes "password or activation code" for every email alike.
 * A password signs in; a valid code opens the activation page (set a password).
 */
export async function supervisorSignIn(prev: SupervisorState, form: FormData): Promise<SupervisorState> {
  const email = emailFrom(form);
  if (prev.step === "email" || form.get("step") === "email") {
    if (!email.includes("@")) return { step: "email", email, error: "Enter your email." };
    return { step: "secret", email };
  }
  const secretValue = form.get("secret");
  const secret = typeof secretValue === "string" ? secretValue.slice(0, 200) : "";
  if (!email.includes("@") || !secret) return { step: "secret", email, error: "Enter your password or activation code." };

  // 1. A password.
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password: secret });
  if (!error) {
    const state = await getSessionState();
    if (state.kind === "ok" && state.profile.role === "hte") {
      await audit(state.profile, "auth.login", "profiles", state.profile.id, { method: "password", page: "supervisor" });
      redirect("/hte");
    }
    await supabase.auth.signOut();
    await audit(null, "auth.login_refused", "auth", null, { method: "password", page: "supervisor", reason: state.kind === "ok" ? "not a supervisor" : state.kind });
    return { step: "secret", email, error: GENERIC };
  }

  // 2. An activation code (first sign-in, or a new password after a forgotten one).
  if (looksLikeCode(secret)) {
    const row = await supervisorRow(email);
    const { data: activation } = row
      ? await db().from("hte_activation").select("*").eq("user_id", row.user_id).is("used_at", null).is("revoked_at", null).order("created_at", { ascending: false }).limit(1).maybeSingle()
      : { data: null };
    if (row && activation && !activationProblem(activation)) {
      if (sameHash(activation.code_hash, keyedHash(codeMessage(row.user_id, secret)))) {
        const expires = Date.now() + ACTIVATION_MINUTES * 60 * 1000;
        (await cookies()).set(ACTIVATION_COOKIE, signActivation(activation.activation_id, expires), {
          httpOnly: true,
          secure: process.env.NODE_ENV === "production",
          sameSite: "lax",
          path: "/login/supervisor",
          maxAge: ACTIVATION_MINUTES * 60,
        });
        await audit({ id: row.user_id, email }, "auth.activation_code_accepted", "hte_activation", activation.activation_id);
        redirect("/login/supervisor/activate");
      }
      await db().from("hte_activation").update({ attempts: activation.attempts + 1 }).eq("activation_id", activation.activation_id);
      await audit({ id: row.user_id, email }, "auth.activation_code_wrong", "hte_activation", activation.activation_id, { attempts: activation.attempts + 1 });
    } else if (row) {
      await audit({ id: row.user_id, email }, "auth.activation_code_refused", "hte_activation", activation?.activation_id ?? null, { reason: activationProblem(activation) });
    }
  }
  return { step: "secret", email, error: GENERIC };
}

export type ActivateState = { error?: string };

/** Sets the supervisor's password, links the sign-in, uses up the code and signs them in. */
export async function activateSupervisor(_prev: ActivateState, form: FormData): Promise<ActivateState> {
  const details = await activationDetails();
  if (!details) return { error: "This activation has expired. Sign in again with your code, or ask your coordinator for a new one." };
  const password = String(form.get("password") ?? "");
  const confirm = String(form.get("confirm") ?? "");
  if (form.get("details_ok") !== "on") return { error: "Confirm that your details are correct. If anything is wrong, contact your practicum coordinator first." };
  if (password.length < 8 || password.length > 72) return { error: "Choose a password of 8 to 72 characters." };
  if (password !== confirm) return { error: "The two passwords don't match." };

  const { activation, user } = details;
  let authId = user.auth_user_id as string | null;
  if (authId) {
    const { error } = await db().auth.admin.updateUserById(authId, { password, ban_duration: "none" });
    if (error) return { error: "Could not save the password. Try again or contact your coordinator." };
  } else {
    const { data, error } = await db().auth.admin.createUser({ email: user.email, password, email_confirm: true });
    if (error || !data.user) {
      await audit({ id: user.user_id, email: user.email }, "auth.activation_failed", "users", user.user_id, { reason: error?.message ?? "no user" });
      return { error: "Could not set up your sign-in. Contact your practicum coordinator." };
    }
    authId = data.user.id;
    await db().from("users").update({ auth_user_id: authId }).eq("user_id", user.user_id);
  }
  const now = new Date().toISOString();
  await db().from("hte_activation").update({ used_at: now }).eq("activation_id", activation.activation_id);
  await db().from("hte_activation").update({ revoked_at: now }).eq("user_id", user.user_id).is("used_at", null).is("revoked_at", null);
  await clearActivationCookie();
  await audit({ id: user.user_id, email: user.email }, "auth.supervisor_activated", "users", user.user_id, { first_time: !user.auth_user_id });

  const supabase = await createClient();
  const { error: signInError } = await supabase.auth.signInWithPassword({ email: user.email, password });
  if (signInError) redirect("/login/supervisor?activated=1");
  redirect("/hte");
}
