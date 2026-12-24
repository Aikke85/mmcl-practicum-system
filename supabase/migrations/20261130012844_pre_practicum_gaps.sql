-- Pre-practicum gaps (package 3: PRE-1, PRE-8; plan docs/superpowers/plans/2026-11-30-pre-practicum-gaps.md).
-- PRE-1: the coordinator marks a student qualified for this term's practicum. A mark only: it blocks nothing,
-- because the qualification rule is not confirmed for every program.
-- PRE-8: when the student reported the company's answer to an endorsement letter.
-- PRE-3 (optional scan on a ticked step) needs no change: the tick row in student_stage_submission has file columns.

begin;

alter table public.placement
  add column if not exists qualified_at timestamptz,
  add column if not exists qualified_by uuid references public.users(user_id);

alter table public.student_hte_preference
  add column if not exists answered_at timestamptz;

commit;
