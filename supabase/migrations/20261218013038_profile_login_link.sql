-- M3 moves to the sign-in link (Microsoft sign-in plan, docs/superpowers/plans/2026-12-15-microsoft-login.md).
-- Before: users.user_id had to be an auth.users id, so nobody could be registered before their first sign-in.
-- Now: a profile LINKED to a sign-in (auth_user_id) must point to a real one, and deleting the sign-in still
-- deletes every profile linked to it (the demo-data, cleanup and UAT scripts rely on that). Unlinked profiles
-- (registered people, CSV students, supervisors not yet activated, a second role) are allowed.
-- Every existing profile is linked (20261218012018 set auth_user_id = user_id), so nothing changes for them.
-- Undo: supabase/rollback/20261218013038_profile_login_link_down.sql.

begin;

alter table public.users
  add constraint users_auth_user_id_fkey foreign key (auth_user_id) references auth.users (id) on delete cascade;
alter table public.users drop constraint if exists users_user_id_auth_fkey;

commit;
