-- Undoes 20261220140000_seal_grades_evaluations.sql. Kept outside supabase/migrations so the CLI never runs it.
-- Refuses while any sealed value exists: dropping the columns would destroy those grades. Decrypt them back first.
-- After running: npx supabase migration repair --status reverted 20261220140000

begin;

do $$
begin
  if exists (select 1 from public.final_grade where grade_enc is not null)
     or exists (select 1 from public.placement where presentation_enc is not null or adviser_eval_enc is not null)
     or exists (select 1 from public.performance_evaluation where result_enc is not null) then
    raise exception 'Sealed grades or evaluations exist. Decrypt them back to the plain columns first.';
  end if;
end $$;

alter table public.final_grade drop column if exists grade_enc;
alter table public.placement drop column if exists presentation_enc;
alter table public.placement drop column if exists adviser_eval_enc;
alter table public.performance_evaluation drop column if exists result_enc;

commit;
