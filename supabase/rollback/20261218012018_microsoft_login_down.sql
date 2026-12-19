-- Undoes 20261218012018_microsoft_login.sql. Kept outside supabase/migrations so the CLI never runs it.
-- Before running: set LOGIN_MODE=password, take `npm run backup`, and check no email is shared by two
-- rows (step 2 fails otherwise: deactivate or remove the extra role rows first).
-- Accounts created after the migration without a sign-in (auth_user_id null) can't sign in afterwards.
-- After running: npx supabase migration repair --status reverted 20261218012018

begin;

drop table if exists public.hte_activation;
drop table if exists public.access_request;
drop table if exists public.correction_request;
drop table if exists public.student_term;
drop table if exists public.csv_upload;

drop index if exists public.users_email_role_idx;
alter table public.users add constraint users_email_key unique (email);

alter table public.users drop column if exists backup_admin;
alter table public.users drop column if exists details_confirmed_at;
drop index if exists public.users_auth_user_id_idx;
alter table public.users drop column if exists auth_user_id;

commit;
