-- 003: features carried over from the E-Practicum reference system.
--
-- Additive only: new tables and new columns. Nothing is dropped or renamed.
-- Two UPDATE statements back-fill the new review columns from the existing
-- "verified" flags so earlier verifications keep showing as approved.
--
-- Same access model as 002: the app reads and writes only from the server
-- with the secret key, so the new tables get row-level security switched on
-- with no policies (the public key cannot read or write them). Role checks
-- happen in the server actions (lib/auth.ts, lib/access.ts).

-- =============================================================== DTR and journal review by the HTE supervisor

-- status: pending | approved | rejected. "verified" stays in step (approved = true).
-- attendance: present | late | absent, set by the supervisor. No time
-- threshold for "late" is hard-coded; the supervisor marks it.
alter table public.dtr
  add column if not exists status varchar not null default 'pending'
    check (status in ('pending', 'approved', 'rejected')),
  add column if not exists review_reason text,
  add column if not exists reviewed_at timestamptz,
  add column if not exists reviewed_by uuid references public.users(user_id),
  add column if not exists attendance varchar
    check (attendance in ('present', 'late', 'absent')),
  add column if not exists created_at timestamptz not null default now();
update public.dtr set status = 'approved' where verified and status = 'pending';
create index if not exists dtr_placement_idx on public.dtr(placement_id, date);

-- The supervisor's decision on a weekly journal, separate from the adviser's
-- status column. verified_by_rep stays in step (approved = true).
alter table public.daily_journal
  add column if not exists rep_status varchar not null default 'pending'
    check (rep_status in ('pending', 'approved', 'rejected')),
  add column if not exists rep_reason text,
  add column if not exists rep_reviewed_at timestamptz;
update public.daily_journal set rep_status = 'approved' where verified_by_rep and rep_status = 'pending';

-- =============================================================== company directory and MOA

alter table public.hte_company
  add column if not exists skill_tags text[] not null default '{}';

alter table public.moa
  add column if not exists notes text,
  add column if not exists created_at timestamptz not null default now(),
  add column if not exists updated_at timestamptz not null default now();

-- =============================================================== internship postings

create table if not exists public.internship_posting (
  posting_id uuid primary key default gen_random_uuid(),
  hte_id uuid not null references public.hte_company(hte_id) on delete cascade,
  title varchar not null,
  description text,
  skill_tags text[] not null default '{}',
  -- same shape as hte_company.competency_requirements; empty = use the company's
  competency_requirements jsonb not null default '{}'::jsonb,
  program_id uuid references public.program(program_id),  -- null = open to all programs
  ojt_type varchar check (ojt_type in ('on-site', 'remote', 'hybrid')),
  slots integer,
  status varchar not null default 'open' check (status in ('open', 'closed')),
  closes_on date,
  created_by uuid references public.users(user_id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists internship_posting_hte_idx on public.internship_posting(hte_id);

-- =============================================================== announcements

-- recipients holds users.user_id values, so each reader sees exactly the
-- announcements that were sent to them (students, advisees, a subset, ...).
create table if not exists public.announcement (
  announcement_id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.users(user_id) on delete cascade,
  title text not null,
  body text,
  audience varchar not null,
  recipients uuid[] not null default '{}',
  created_at timestamptz not null default now()
);
create index if not exists announcement_recipients_idx on public.announcement using gin (recipients);
create index if not exists announcement_created_idx on public.announcement(created_at desc);

-- =============================================================== lock down direct access

alter table public.internship_posting enable row level security;
alter table public.announcement enable row level security;
