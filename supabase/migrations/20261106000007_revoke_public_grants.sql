-- 007: take table privileges away from the public API roles.
--
-- The app reads and writes only from the server with the secret key
-- (service_role). Row-level security already blocks anon and authenticated
-- through the API, but they still held every privilege, including TRUNCATE,
-- which RLS does not cover (database review 2026-11-05, M5). Sign-in uses
-- Supabase Auth, not these tables, so nothing in the app changes.

begin;

revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
revoke all on all functions in schema public from anon, authenticated;

alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges in schema public revoke all on functions from anon, authenticated;

commit;
