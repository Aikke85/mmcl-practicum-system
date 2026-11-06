-- 005: integrity constraints
--
-- Moves rules the app already follows into the schema, so a code bug or a
-- double click can't save bad data (database review 2026-11-05: H1, H2, M2,
-- M3, M6, L2, L4, L5). Every constraint was checked against practicum-dev on
-- 2026-11-06 and today's rows all pass.
--
-- The status lists are the app's own working values (lib/types.ts). They are
-- project defaults, not institutional rules (decision record A3); changing a
-- list later is one ALTER in a new migration.

begin;

-- ------------------------------------------------------------------ H1: allowed values

alter table public.users
  add constraint users_role_check check (role in ('student', 'faculty', 'coordinator', 'hte', 'admin')),
  add constraint users_status_check check (status in ('active', 'inactive'));

alter table public.placement
  add constraint placement_status_check
  check (status in ('pending', 'endorsed', 'deployed', 'completed', 'not_completed', 'withdrawn'));

alter table public.student_stage_submission
  add constraint student_stage_submission_status_check check (status in ('pending', 'approved', 'rejected'));

alter table public.student_hte_preference
  add constraint student_hte_preference_status_check
  check (status in ('requested', 'issued', 'declined_by_school', 'accepted', 'not_accepted', 'withdrawn'));

alter table public.daily_journal
  add constraint daily_journal_status_check check (status in ('submitted', 'acknowledged', 'returned'));

alter table public.moa
  add constraint moa_status_check check (status in ('active', 'pending', 'expired'));

-- ------------------------------------------------------------------ H2: one per

create unique index student_user_key on public.student (user_id);
create unique index faculty_adviser_user_key on public.faculty_adviser (user_id);
create unique index practicum_coordinator_user_key on public.practicum_coordinator (user_id);
create unique index hte_representative_user_key on public.hte_representative (user_id);
create unique index admin_user_key on public.admin (user_id);

-- One time record per day. The app saves with upsert on this pair.
create unique index dtr_placement_date_key on public.dtr (placement_id, date);

-- One journal per week.
create unique index daily_journal_placement_week_key on public.daily_journal (placement_id, week_date);

-- One row per version of a requirement (also stops duplicate manual ticks).
create unique index student_stage_submission_version_key
  on public.student_stage_submission (placement_id, stage_id, version);

-- Endorsement preferences: unique rank, and one open request per company.
-- A company can be requested again after a decline or "not accepted".
create unique index student_hte_preference_rank_key on public.student_hte_preference (placement_id, rank);
create unique index student_hte_preference_open_company_key
  on public.student_hte_preference (placement_id, hte_id)
  where status in ('requested', 'issued');

-- ------------------------------------------------------------------ M2: one placement per student per term

drop index if exists public.placement_student_term_key;
create unique index placement_student_term_key on public.placement (student_id, term_id) nulls not distinct;

-- ------------------------------------------------------------------ M3: profile belongs to an Auth user

alter table public.users
  add constraint users_user_id_auth_fkey foreign key (user_id) references auth.users (id) on delete cascade;

-- ------------------------------------------------------------------ M6: ranges and ordering

alter table public.dtr
  add constraint dtr_hours_range check (hours is null or (hours >= 0 and hours <= 24)),
  add constraint dtr_time_order check (time_in is null or time_out is null or time_out >= time_in);

alter table public.placement
  add constraint placement_required_hours_range check (required_hours is null or required_hours >= 0),
  add constraint placement_presentation_score_range check (presentation_score is null or presentation_score between 0 and 100),
  add constraint placement_date_order check (start_date is null or end_date is null or end_date >= start_date);

alter table public.program
  add constraint program_required_hours_range check (required_hours is null or required_hours >= 0);

alter table public.faculty_adviser
  add constraint faculty_adviser_max_load_range check (max_load >= 0);

alter table public.hte_company
  add constraint hte_company_slots_range check (slots is null or slots >= 0);

alter table public.internship_posting
  add constraint internship_posting_slots_range check (slots is null or slots >= 0);

alter table public.performance_evaluation
  add constraint performance_evaluation_score_range check (score is null or score between 1 and 5);

alter table public.hte_evaluation
  add constraint hte_evaluation_rating_range check (rating is null or rating between 1 and 5);

alter table public.assessment_result
  add constraint assessment_result_score_range check (score is null or score between 0 and 5);

alter table public.moa
  add constraint moa_date_order check (date_signed is null or expiry_date is null or expiry_date >= date_signed);

alter table public.term
  add constraint term_date_order check (starts_on is null or ends_on is null or ends_on >= starts_on);

-- ------------------------------------------------------------------ L5: one current term

create unique index term_one_current on public.term ((true)) where is_current;

-- ------------------------------------------------------------------ L2: audit log hardening

alter function public.audit_log_immutable() set search_path = '';

drop trigger if exists audit_log_no_truncate on public.audit_log;
create trigger audit_log_no_truncate
  before truncate on public.audit_log
  for each statement execute function public.audit_log_immutable();

-- ------------------------------------------------------------------ L4: storage limits

-- Files are encrypted before upload, so every object is application/octet-stream.
-- 4 MB matches lib/files.ts (Vercel caps request bodies at 4.5 MB).
update storage.buckets
   set file_size_limit = 4194304 + 1024,
       allowed_mime_types = array['application/octet-stream']
 where id = 'documents';

commit;
