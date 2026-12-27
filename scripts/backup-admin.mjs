// Creates or marks the one backup administrator: the admin who may still sign in with a password
// (at /login/backup) when LOGIN_MODE is "microsoft". Also the safe way to create the very first admin.
//
//   npm run backup-admin -- someone@live.mcl.edu.ph "Full Name"            (dry run: says what it would do)
//   npm run backup-admin -- someone@live.mcl.edu.ph "Full Name" --apply
//
// The password is never typed on the command line or in chat: put BACKUP_ADMIN_PASSWORD=... in
// .env.local yourself (at least 12 characters), run with --apply, then delete that line again.
// An existing admin with this email keeps their password unless BACKUP_ADMIN_PASSWORD is set.
// Any other admin previously marked as the backup loses the mark (there is only one).
import { createClient } from "@supabase/supabase-js";

const [email, name] = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const apply = process.argv.includes("--apply");
const password = process.env.BACKUP_ADMIN_PASSWORD ?? "";
if (!email || !email.includes("@")) {
  console.error('Usage: npm run backup-admin -- email "Full Name" [--apply]');
  process.exit(1);
}
const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } });
const lower = email.trim().toLowerCase();

const { data: existing, error } = await sb.from("users").select("user_id, auth_user_id, name, status").eq("role", "admin").ilike("email", lower).maybeSingle();
if (error) {
  console.error(`Could not read users: ${error.message}. Has migration 20261218012018_microsoft_login run?`);
  process.exit(1);
}
if (password && password.length < 12) {
  console.error("BACKUP_ADMIN_PASSWORD needs at least 12 characters.");
  process.exit(1);
}
if (!existing && !password) {
  console.error("No admin with that email yet. Put BACKUP_ADMIN_PASSWORD in .env.local to create one.");
  process.exit(1);
}
if (!existing && !name) {
  console.error('Give the full name for a new admin: npm run backup-admin -- email "Full Name" --apply');
  process.exit(1);
}

console.log(existing ? `Existing admin: ${existing.name} (${existing.status}).` : `Will create admin ${name} <${lower}>.`);
console.log(password ? "Will set the password from BACKUP_ADMIN_PASSWORD." : "Password unchanged.");
console.log("Will mark this admin as the only backup admin.");
if (!apply) {
  console.log("Dry run. Add --apply to do it.");
  process.exit(0);
}

let userId = existing?.user_id;
let authId = existing?.auth_user_id ?? null;
if (password) {
  if (authId) {
    const { error: e } = await sb.auth.admin.updateUserById(authId, { password, ban_duration: "none" });
    if (e) throw e;
  } else {
    const { data, error: e } = await sb.auth.admin.createUser({ email: lower, password, email_confirm: true });
    if (e) throw e;
    authId = data.user.id;
  }
}
if (!existing) {
  userId = authId;
  const { error: e1 } = await sb.from("users").insert({ user_id: userId, auth_user_id: authId, name, email: lower, role: "admin", status: "active" });
  if (e1) throw e1;
  const { error: e2 } = await sb.from("admin").insert({ user_id: userId });
  if (e2) throw e2;
} else if (authId && !existing.auth_user_id) {
  await sb.from("users").update({ auth_user_id: authId }).eq("user_id", userId);
}
await sb.from("users").update({ backup_admin: false }).eq("backup_admin", true).neq("user_id", userId);
const { error: e3 } = await sb.from("users").update({ backup_admin: true, status: "active" }).eq("user_id", userId);
if (e3) throw e3;
await sb.from("audit_log").insert({ actor_id: null, actor_email: "scripts/backup-admin.mjs", action: "account.backup_admin_set", entity: "users", entity_id: userId, details: { email: lower, password_set: Boolean(password) } });
console.log("Done. Sign in at /login/backup. Now delete BACKUP_ADMIN_PASSWORD from .env.local.");
