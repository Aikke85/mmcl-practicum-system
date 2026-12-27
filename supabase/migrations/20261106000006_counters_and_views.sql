-- 006: database-side counters, the current-term switch, approved hours,
-- and a separate attendance note on time records.
--
-- Database review 2026-11-05: H3 (endorsement numbers), L1 (approved hours),
-- L11 (two-step term switch). UX flow review 2026-11-06: item 6 (attendance
-- note overwrote the rejection reason).

begin;

-- ------------------------------------------------------------------ H3: endorsement reference numbers

-- One counter row per year. The UPDATE ... RETURNING takes a row lock, so two
-- coordinators issuing at the same moment get different numbers.
create table if not exists public.endorsement_counter (
  year integer primary key,
  last_no integer not null default 0
);
alter table public.endorsement_counter enable row level security;

-- Seed from letters already issued, so numbering continues where it is.
insert into public.endorsement_counter (year, last_no)
select substring(reference_no from 'END-(\d{4})-')::int,
       max(substring(reference_no from 'END-\d{4}-(\d+)$')::int)
  from public.student_hte_preference
 where reference_no ~ '^END-\d{4}-\d+$'
 group by 1
on conflict (year) do update set last_no = greatest(public.endorsement_counter.last_no, excluded.last_no);

create or replace function public.next_endorsement_reference()
returns text
language plpgsql
set search_path = ''
as $$
declare
  y integer := extract(year from (now() at time zone 'Asia/Manila'))::int;
  n integer;
begin
  insert into public.endorsement_counter (year, last_no) values (y, 1)
  on conflict (year) do update set last_no = public.endorsement_counter.last_no + 1
  returning last_no into n;
  return format('END-%s-%s', y, lpad(n::text, 4, '0'));
end $$;

-- ------------------------------------------------------------------ L11: switch the current term in one transaction

create or replace function public.set_current_term(p_term_id uuid)
returns void
language plpgsql
set search_path = ''
as $$
begin
  if not exists (select 1 from public.term where term_id = p_term_id) then
    raise exception 'term % not found', p_term_id;
  end if;
  update public.term set is_current = false where is_current and term_id <> p_term_id;
  update public.term set is_current = true where term_id = p_term_id;
end $$;

-- ------------------------------------------------------------------ L1: approved hours, one definition for every page

create or replace view public.approved_hours_by_placement
with (security_invoker = true) as
select placement_id,
       coalesce(sum(hours) filter (where status = 'approved'), 0) as approved_hours,
       coalesce(sum(hours) filter (where status = 'pending'), 0) as pending_hours
  from public.dtr
 group by placement_id;

-- ------------------------------------------------------------------ UX 6: attendance note

alter table public.dtr add column if not exists attendance_note text;

-- The server is the only caller (secret key). Keep these out of the public API roles.
revoke all on function public.next_endorsement_reference() from public, anon, authenticated;
revoke all on function public.set_current_term(uuid) from public, anon, authenticated;
revoke all on public.endorsement_counter from anon, authenticated;
revoke all on public.approved_hours_by_placement from anon, authenticated;
grant execute on function public.next_endorsement_reference() to service_role;
grant execute on function public.set_current_term(uuid) to service_role;
grant select, insert, update on public.endorsement_counter to service_role;
grant select on public.approved_hours_by_placement to service_role;

commit;
