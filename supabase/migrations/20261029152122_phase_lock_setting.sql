-- 004: per-program setting that locks later-phase document uploads until the
-- earlier phase's documents are approved (tester feedback, 2026-10-29).
--
-- Additive only: two new columns on program. Nothing is dropped or renamed.
-- On by default for testing. It is a project setting, not a confirmed
-- institutional rule: the phase order and eligibility rules are still pending
-- (verification matrix rows N-5 and D-4), so each program can switch it off.

alter table public.program
  add column if not exists phase_lock boolean not null default true,
  add column if not exists phase_lock_source text;
