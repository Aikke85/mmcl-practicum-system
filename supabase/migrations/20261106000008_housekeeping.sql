-- Phase 6 housekeeping. Safe to run on a database that already has 001 to 007.

-- 1. users.password_hash: passwords live in Supabase Auth. The column was never
--    written (0 of 12 rows on practicum-dev on 2026-11-06), so it is dropped.
alter table public.users drop column if exists password_hash;

-- 2. Keep updated_at honest on the tables that have it.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;
revoke all on function public.set_updated_at() from public, anon, authenticated;

do $$
declare t text;
begin
  foreach t in array array['users', 'moa', 'placement', 'internship_posting'] loop
    execute format('drop trigger if exists %I on public.%I', t || '_set_updated_at', t);
    execute format(
      'create trigger %I before update on public.%I for each row execute function public.set_updated_at()',
      t || '_set_updated_at', t);
  end loop;
end $$;

-- 3. Indexes on foreign key columns that had none (joins and cascades were scanning).
create index if not exists announcement_author_id_idx on public.announcement (author_id);
create index if not exists assessment_result_assessment_id_idx on public.assessment_result (assessment_id);
create index if not exists assessment_result_recommended_hte_id_idx on public.assessment_result (recommended_hte_id);
create index if not exists assessment_result_student_id_idx on public.assessment_result (student_id);
create index if not exists dtr_reviewed_by_idx on public.dtr (reviewed_by);
create index if not exists faculty_adviser_program_id_idx on public.faculty_adviser (program_id);
create index if not exists final_grade_coordinator_id_idx on public.final_grade (coordinator_id);
create index if not exists hte_evaluation_evaluator_id_idx on public.hte_evaluation (evaluator_id);
create index if not exists hte_evaluation_placement_id_idx on public.hte_evaluation (placement_id);
create index if not exists hte_representative_hte_id_idx on public.hte_representative (hte_id);
create index if not exists internship_posting_created_by_idx on public.internship_posting (created_by);
create index if not exists internship_posting_program_id_idx on public.internship_posting (program_id);
create index if not exists message_recipient_id_idx on public.message (recipient_id);
create index if not exists moa_hte_id_idx on public.moa (hte_id);
create index if not exists performance_evaluation_placement_id_idx on public.performance_evaluation (placement_id);
create index if not exists performance_evaluation_rep_id_idx on public.performance_evaluation (rep_id);
create index if not exists placement_coordinator_id_idx on public.placement (coordinator_id);
create index if not exists placement_hte_id_idx on public.placement (hte_id);
create index if not exists placement_term_id_idx on public.placement (term_id);
create index if not exists practicum_coordinator_program_id_idx on public.practicum_coordinator (program_id);
create index if not exists pre_deployment_stage_program_id_idx on public.pre_deployment_stage (program_id);
create index if not exists program_department_id_idx on public.program (department_id);
create index if not exists progress_report_adviser_id_idx on public.progress_report (adviser_id);
create index if not exists progress_report_placement_id_idx on public.progress_report (placement_id);
create index if not exists skill_assessment_created_by_idx on public.skill_assessment (created_by);
create index if not exists skill_assessment_program_id_idx on public.skill_assessment (program_id);
create index if not exists student_program_id_idx on public.student (program_id);
create index if not exists student_hte_preference_hte_id_idx on public.student_hte_preference (hte_id);
create index if not exists student_hte_preference_issued_by_idx on public.student_hte_preference (issued_by);
create index if not exists student_stage_submission_reviewed_by_idx on public.student_stage_submission (reviewed_by);
create index if not exists student_stage_submission_stage_id_idx on public.student_stage_submission (stage_id);
create index if not exists student_status_log_placement_id_idx on public.student_status_log (placement_id);
create index if not exists training_plan_placement_id_idx on public.training_plan (placement_id);

-- 4. Row level security stays deny-by-default. The app reads and writes only on the
--    server with the secret key, and 007 revoked table grants from anon and
--    authenticated, so no client policies are added: a browser key can read nothing.
--    This block makes sure no table was left with RLS off.
do $$
declare r record;
begin
  for r in select relname from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' and not relrowsecurity loop
    execute format('alter table public.%I enable row level security', r.relname);
  end loop;
end $$;
