-- One skill assessment take; a retake only when the coordinator reopens it (ASM-5, aike 2026-12-13).
-- A reopen is for an unforeseen problem (internet drop, misread scale, unclear instructions), never to
-- improve a score. Each reopen keeps its reason and who opened it; used_at is set when the student retakes.
-- Every take stays in assessment_result.

begin;

create table if not exists public.assessment_retake (
  retake_id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.student(student_id) on delete cascade,
  reason text not null check (char_length(reason) between 3 and 300),
  opened_by uuid not null references public.users(user_id),
  opened_at timestamptz not null default now(),
  used_at timestamptz
);

-- At most one open (unused) reopen per student.
create unique index if not exists assessment_retake_one_open_idx on public.assessment_retake (student_id) where used_at is null;

-- Server only (secret key): RLS on with no policies, no privileges for the public API roles.
alter table public.assessment_retake enable row level security;
revoke all on public.assessment_retake from anon, authenticated;

commit;
