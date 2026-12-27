-- Microsoft sign-in for school users, activation codes for company supervisors (plan:
-- docs/superpowers/plans/2026-12-15-microsoft-login.md). Additive only: existing accounts keep
-- working with their passwords, and the app keeps the old login until LOGIN_MODE changes.
-- Undo: supabase/rollback/20261218012018_microsoft_login_down.sql.

begin;

-- 1. A users row is linked to a sign-in (auth.users.id) by auth_user_id, not by being equal to it.
--    Registered people get a row before they ever sign in; the first Microsoft sign-in links it.
--    Existing accounts were created with user_id = their sign-in id, so they are linked as-is.
alter table public.users add column if not exists auth_user_id uuid;
update public.users u set auth_user_id = u.user_id
  where u.auth_user_id is null and exists (select 1 from auth.users a where a.id = u.user_id);
create index if not exists users_auth_user_id_idx on public.users (auth_user_id);

-- 2. One person may hold more than one role: one users row per role, all linked to the same sign-in.
--    The email stays unique per role, ignoring upper and lower case.
alter table public.users drop constraint if exists users_email_key;
create unique index if not exists users_email_role_idx on public.users (lower(email), role);

-- 3. Students confirm their official details on first sign-in. Existing students count as confirmed.
alter table public.users add column if not exists details_confirmed_at timestamptz;
update public.users set details_confirmed_at = now() where role = 'student' and details_confirmed_at is null;

-- 4. The one backup admin who may still sign in with a password when LOGIN_MODE is "microsoft".
alter table public.users add column if not exists backup_admin boolean not null default false;

-- 5. Each student list upload: who, when, which program and term, and the counts.
create table if not exists public.csv_upload (
  upload_id uuid primary key default gen_random_uuid(),
  uploaded_by uuid not null references public.users(user_id),
  program_id uuid not null references public.program(program_id),
  term_id uuid not null references public.term(term_id),
  file_name text check (char_length(file_name) <= 200),
  counts jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- 6. Practicum eligibility per term. Removing it sets removed_at; a row is never deleted by an upload.
create table if not exists public.student_term (
  student_id uuid not null references public.student(student_id) on delete cascade,
  term_id uuid not null references public.term(term_id) on delete cascade,
  added_by uuid references public.users(user_id),
  upload_id uuid references public.csv_upload(upload_id),
  added_at timestamptz not null default now(),
  removed_at timestamptz,
  removed_by uuid references public.users(user_id),
  primary key (student_id, term_id)
);
-- Every student keeps access to the terms they already have a placement in.
insert into public.student_term (student_id, term_id)
  select distinct p.student_id, p.term_id from public.placement p where p.term_id is not null
  on conflict do nothing;

-- 7. "Something is wrong" on the student's details: goes to the coordinator.
create table if not exists public.correction_request (
  request_id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(user_id) on delete cascade,
  message text not null check (char_length(message) between 3 and 1000),
  status text not null default 'open' check (status in ('open', 'resolved')),
  created_at timestamptz not null default now(),
  resolved_by uuid references public.users(user_id),
  resolved_at timestamptz
);

-- 8. A signed-in school user who is not on the list asks for access. One pending request per
--    sign-in and term. A rejection keeps its reason, shown to the student.
create table if not exists public.access_request (
  request_id uuid primary key default gen_random_uuid(),
  auth_user_id uuid not null,
  email text not null check (char_length(email) <= 200),
  name text not null check (char_length(name) <= 150),
  student_number text not null check (char_length(student_number) between 1 and 40),
  program_id uuid not null references public.program(program_id),
  term_id uuid not null references public.term(term_id),
  note text check (char_length(note) <= 500),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  reason text check (char_length(reason) <= 500),
  decided_by uuid references public.users(user_id),
  decided_at timestamptz,
  created_at timestamptz not null default now(),
  check (status <> 'rejected' or char_length(coalesce(reason, '')) >= 3)
);
create unique index if not exists access_request_one_pending_idx on public.access_request (auth_user_id, term_id) where status = 'pending';

-- 9. One-time activation codes for company supervisors: stored as an HMAC, 7 days, 5 tries.
create table if not exists public.hte_activation (
  activation_id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(user_id) on delete cascade,
  code_hash text not null,
  expires_at timestamptz not null,
  attempts integer not null default 0 check (attempts >= 0),
  used_at timestamptz,
  revoked_at timestamptz,
  created_by uuid not null references public.users(user_id),
  created_at timestamptz not null default now()
);
create index if not exists hte_activation_user_idx on public.hte_activation (user_id);

-- Server only (secret key): RLS on with no policies, no privileges for the public API roles.
alter table public.csv_upload enable row level security;
alter table public.student_term enable row level security;
alter table public.correction_request enable row level security;
alter table public.access_request enable row level security;
alter table public.hte_activation enable row level security;
revoke all on public.csv_upload, public.student_term, public.correction_request, public.access_request, public.hte_activation from anon, authenticated;

commit;
