"use server";

import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { sealOptional } from "@/lib/crypto";
import { check, done, fail, str } from "@/lib/flash";
import { normalizeContactNumber } from "@/lib/profile";

/** Staff and company supervisors change only their own contact number (DUR-16). */
export async function saveContactNumber(form: FormData) {
  const me = await requireRole("faculty", "coordinator", "hte", "admin", "ospge");
  const back = "/profile";
  const phone = normalizeContactNumber(str(form, "phone"));
  if (phone === "invalid") fail(back, "Use digits, spaces and + ( ) - only, at most 40 characters.");
  const saved = await db().from("users").update({ phone_enc: sealOptional(phone) }).eq("user_id", me.id);
  check(saved, back);
  await audit(me, "profile.update", "users", me.id);
  done(back, phone ? "Contact number saved." : "Contact number removed.");
}
