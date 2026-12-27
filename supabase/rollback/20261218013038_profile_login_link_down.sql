-- Undoes 20261218013038_profile_login_link.sql. Kept outside supabase/migrations so the CLI never runs it.
-- Fails while any profile's user_id is not an auth.users id (registered but never signed in, CSV students,
-- supervisors not yet activated, second roles): remove or link those first.
-- After running: npx supabase migration repair --status reverted 20261218013038

begin;

alter table public.users
  add constraint users_user_id_auth_fkey foreign key (user_id) references auth.users (id) on delete cascade;
alter table public.users drop constraint if exists users_auth_user_id_fkey;

commit;
