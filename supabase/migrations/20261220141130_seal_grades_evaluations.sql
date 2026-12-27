-- SEC-1: grades and evaluations as Encrypt-then-MAC tokens (AES-256-CBC + HMAC-SHA256, lib/sealed.ts).
-- Only adds empty columns, so the running site is not affected. Apply BEFORE deploying the code that writes them.
-- The old plain columns stay until every row is converted (scripts/encrypt-evaluations.mjs); a later migration drops them.
alter table public.final_grade add column if not exists grade_enc text;
alter table public.placement add column if not exists presentation_enc text;
alter table public.placement add column if not exists adviser_eval_enc text;
alter table public.performance_evaluation add column if not exists result_enc text;
