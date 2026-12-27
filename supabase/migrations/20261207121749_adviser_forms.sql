-- Adviser forms (DUR-20, aike 2026-12-07; plan docs/superpowers/plans/2026-12-07-package-8-part-1.md).
-- Blank forms the practicum adviser fills in themselves, kept apart from the students' checklist forms
-- (checklist items show on the student's tracker, so an adviser form there would become a student step).
-- The administrator uploads them in Settings, for one program or for all (program_id null).
-- Which forms exist is the school's choice, not a rule in the code.
-- The file is encrypted (AES-256-CBC + HMAC-SHA256) in the private "documents" bucket under adviser-forms/.

begin;

create table if not exists public.adviser_form (
  form_id uuid primary key default gen_random_uuid(),
  program_id uuid references public.program(program_id),
  name text not null check (char_length(name) between 1 and 150),
  file_path text not null,
  file_hmac text not null,
  file_name text not null,
  file_mime text,
  created_at timestamptz not null default now()
);

create index if not exists adviser_form_program_id_idx on public.adviser_form (program_id);

-- Server only (secret key): RLS on with no policies, no privileges for the public API roles.
alter table public.adviser_form enable row level security;
revoke all on public.adviser_form from anon, authenticated;

commit;
