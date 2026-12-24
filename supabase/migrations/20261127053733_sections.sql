-- Practicum sections (DUR-2, docs/system-definition.md; design docs/superpowers/specs/2026-11-27-sections-design.md).
-- A coordinator creates the sections of their program for a term and puts students in them.
-- Sections only group students: every section follows the same process (aike, 2026-11-27).
-- The section is kept on the placement (one per student per term), so each term keeps its own.
-- student.section (free text) stays but the app no longer writes it.

begin;

create table if not exists public.section (
  section_id uuid primary key default gen_random_uuid(),
  program_id uuid not null references public.program(program_id),
  term_id uuid not null references public.term(term_id),
  name text not null check (char_length(name) between 1 and 40),
  created_at timestamptz not null default now()
);

create unique index if not exists section_program_term_name_key on public.section (program_id, term_id, lower(name));
create index if not exists section_term_id_idx on public.section (term_id);

alter table public.placement
  add column if not exists section_id uuid references public.section(section_id) on delete restrict;
create index if not exists placement_section_id_idx on public.placement (section_id);

-- Server only (secret key): RLS on with no policies, no privileges for the public API roles.
alter table public.section enable row level security;
revoke all on public.section from anon, authenticated;

-- Backfill: today's free-text sections become sections of the current term (none if no current term).
insert into public.section (program_id, term_id, name)
select distinct s.program_id, t.term_id, regexp_replace(btrim(s.section), '\s+', ' ', 'g')
from public.student s
cross join public.term t
where t.is_current
  and s.section is not null
  and char_length(regexp_replace(btrim(s.section), '\s+', ' ', 'g')) between 1 and 40
on conflict do nothing;

update public.placement p
set section_id = sec.section_id
from public.student s, public.section sec
where p.student_id = s.student_id
  and sec.term_id = p.term_id
  and sec.program_id = s.program_id
  and lower(sec.name) = lower(regexp_replace(btrim(s.section), '\s+', ' ', 'g'))
  and p.section_id is null;

commit;
