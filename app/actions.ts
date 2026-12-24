"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createAdminClient } from "@/utils/supabase/admin";
import { getCurrentProfile } from "@/lib/auth";
import { getContacts } from "@/lib/contacts";
import { notify } from "@/lib/audit";
import { back as backPath, fail, str } from "@/lib/flash";
import { MESSAGING_ENABLED } from "@/lib/constants";

export async function markNotificationsRead(form: FormData) {
  const me = await getCurrentProfile();
  if (!me) redirect("/login");
  await createAdminClient().from("notification").update({ read_at: new Date().toISOString() }).eq("user_id", me.id).is("read_at", null);
  const back = backPath(form, "/");
  revalidatePath(back);
  redirect(back);
}

export async function sendMessage(form: FormData) {
  const me = await getCurrentProfile();
  if (!me) redirect("/login");
  if (!MESSAGING_ENABLED) fail("/", "Messages are not part of the system. Use Announcements instead.");
  const to = str(form, "to");
  const body = str(form, "body");
  const back = `/messages?with=${to}`;
  if (!body) fail(back, "Write a message first.");
  if (body.length > 4000) fail(back, "Messages are limited to 4,000 characters.");
  const contacts = await getContacts(me);
  if (!contacts.some((c) => c.id === to)) fail("/messages", "You can't message that person.");

  await createAdminClient().from("message").insert({ sender_id: me.id, recipient_id: to, body });
  await notify([to], `New message from ${me.full_name}`, body.slice(0, 120), `/messages?with=${me.id}`);
  redirect(back);
}
