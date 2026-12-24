import "server-only";
import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { keyedHash, sameHash } from "@/lib/crypto";
import { activationProblem } from "@/lib/activation";

// Server-only helpers for the supervisor activation page (not server actions: a browser can't call them).

export const ACTIVATION_COOKIE = "pms_activation";

/** A short-lived, signed note that this browser entered a valid code for this activation. */
export function signActivation(activationId: string, expires: number) {
  const body = `${activationId}.${expires}`;
  return `${body}.${keyedHash(`activation-cookie:${body}`)}`;
}

export async function readActivationCookie(): Promise<string | null> {
  const value = (await cookies()).get(ACTIVATION_COOKIE)?.value ?? "";
  const [id, expires, sig] = value.split(".");
  if (!id || !expires || !sig) return null;
  if (!sameHash(sig, keyedHash(`activation-cookie:${id}.${expires}`))) return null;
  if (Number(expires) < Date.now()) return null;
  return id;
}

export async function clearActivationCookie() {
  (await cookies()).delete(ACTIVATION_COOKIE);
}

/** The registered supervisor row for an email (active only). */
export async function supervisorRow(email: string) {
  const { data } = await db()
    .from("users")
    .select("user_id, email, auth_user_id, status")
    .eq("role", "hte")
    .eq("status", "active")
    .ilike("email", email.replace(/[\\%_]/g, "\\$&"))
    .maybeSingle();
  return data;
}

/** Loads what the activation page shows: the supervisor's registered details. */
export async function activationDetails() {
  const id = await readActivationCookie();
  if (!id) return null;
  const { data: activation } = await db().from("hte_activation").select("*").eq("activation_id", id).maybeSingle();
  if (!activation || activationProblem(activation)) return null;
  const { data: user } = await db().from("users").select("user_id, name, email, auth_user_id, status, role").eq("user_id", activation.user_id).maybeSingle();
  if (!user || user.role !== "hte" || user.status !== "active") return null;
  const { data: rep } = await db().from("hte_representative").select("position, hte_id").eq("user_id", user.user_id).maybeSingle();
  const { data: company } = rep?.hte_id ? await db().from("hte_company").select("name").eq("hte_id", rep.hte_id).maybeSingle() : { data: null };
  return { activation, user, position: rep?.position ?? null, company: company?.name ?? null };
}

