-- 002: additions the practicum system needs on top of the team schema (001).
--
-- Review this file before applying it to the main project. It is written to
-- be safe there: it only ADDS tables and nullable columns, with two
-- deliberate exceptions marked "CHANGES EXISTING BEHAVIOUR".
--
-- Conventions used by the app:
--   * users.user_id is the Supabase Auth user id (auth.users.id). Passwords
--     live in Supabase Auth; users.password_hash is left unused (null).
--   * users.role is one of: student, faculty, coordinator, hte, admin.
--   * The app reads and writes only from the server with the secret key.
--     Row-level security is enabled with no policies, so the public key
--     cannot read or write any table.
--   * Rules the institution has not confirmed (steps, documents, hours,
--     caps, criteria, assessment items) are stored as data with a source
--     label, never hard-coded (decision record A3/A4).

-- =============================================================== new tables

create table if not exists public.term (
  term_id uuid primary key default gen_random_uuid(),
  name varchar not null unique,
  starts_on date,
  ends_on date,
  is_current boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.evaluation_criterion (
  criterion_id uuid primary key default gen_random_uuid(),
  kind varchar not null check (kind in ('performance', 'host')),  -- performance: HTE rates student; host: student rates HTE
  sort smallint not null default 0,
  label text not null,
  source text,
  active boolean not null default true
);

create table if not exists public.notification (
  notification_id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(user_id) on delete cascade,
  title text not null,
  body text,
  link text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists notification_user_idx on public.notification(user_id, created_at desc);

create table if not exists public.message (
  message_id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references public.users(user_id) on delete cascade,
  recipient_id uuid not null references public.users(user_id) on delete cascade,
  body text not null,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists message_pair_idx on public.message(sender_id, recipient_id, created_at);

create table if not exists public.audit_log (
  log_id bigint generated always as identity primary key,
  actor_id uuid,
  actor_email varchar,
  action varchar not null,
  entity varchar,
  entity_id text,
  details jsonb,
  created_at timestamptz not null default now()
);
create index if not exists audit_log_created_idx on public.audit_log(created_at desc);

create or replace function public.audit_log_immutable() returns trigger
language plpgsql as $$
begin
  raise exception 'audit_log is append-only';
end $$;
drop trigger if exists audit_log_no_change on public.audit_log;
create trigger audit_log_no_change before update or delete on public.audit_log
  for each row execute function public.audit_log_immutable();

-- =============================================================== extend existing tables

alter table public.program
  add column if not exists code varchar,
  add column if not exists required_hours integer,              -- null = not set for this program
  add column if not exists hours_source text,
  add column if not exists max_preferred_hte smallint not null default 3,
  add column if not exists max_preferred_hte_source text;

alter table public.student
  add column if not exists section varchar,
  -- Encrypt-then-MAC tokens (AES-256-CBC + HMAC-SHA256), never plaintext
  add column if not exists phone_enc text,
  add column if not exists address_enc text,
  add column if not exists guardian_enc text;

alter table public.hte_company
  add column if not exists city varchar,
  add column if not exists lat double precision,
  add column if not exists lng double precision,
  add column if not exists contact_person varchar,
  add column if not exists contact_position varchar,
  add column if not exists description text,
  add column if not exists slots integer,
  -- documented requirements used by the recommendation: {"<cluster>": <min level 1-5>}
  add column if not exists competency_requirements jsonb not null default '{}'::jsonb,
  add column if not exists created_at timestamptz not null default now();

alter table public.placement
  add column if not exists term_id uuid references public.term(term_id),
  add column if not exists rep_id uuid references public.hte_representative(rep_id),  -- HTE supervisor
  add column if not exists position varchar,
  add column if not exists ojt_type varchar check (ojt_type in ('on-site', 'remote', 'hybrid')),
  add column if not exists acceptance_confirmed_at timestamptz,
  add column if not exists adviser_eval varchar check (adviser_eval in ('P', 'F', 'C')),
  add column if not exists adviser_eval_notes text,
  add column if not exists adviser_eval_at timestamptz,
  add column if not exists presentation_at timestamptz,
  add column if not exists presentation_score numeric(5, 2),
  add column if not exists presentation_comments text,
  add column if not exists created_at timestamptz not null default now(),
  add column if not exists updated_at timestamptz not null default now();

-- CHANGES EXISTING BEHAVIOUR: a student needs a placement record from the
-- pre-practicum stage on (intent form, endorsement requests), before a
-- company, adviser or coordinator is known. These three may now be blank.
alter table public.placement alter column hte_id drop not null;
alter table public.placement alter column adviser_id drop not null;
alter table public.placement alter column coordinator_id drop not null;

create unique index if not exists placement_student_term_key on public.placement(student_id, term_id);
create index if not exists placement_adviser_idx on public.placement(adviser_id);
create index if not exists placement_rep_idx on public.placement(rep_id);

alter table public.final_grade
  add column if not exists notes text;
create unique index if not exists final_grade_placement_key on public.final_grade(placement_id);

-- The stage list becomes a configurable checklist across all phases.
-- requires_file = true: the student uploads a document that is reviewed.
-- requires_file = false: a step that is ticked by the coordinator, or
-- automatically when auto_key is set.
alter table public.pre_deployment_stage
  add column if not exists program_id uuid references public.program(program_id),  -- null = all programs
  add column if not exists phase varchar not null default 'pre'
    check (phase in ('pre', 'deployment', 'monitoring', 'evaluation')),
  add column if not exists code varchar,
  add column if not exists responsible varchar,
  add column if not exists physical_original boolean not null default false,
  add column if not exists auto_key varchar,
  add column if not exists source text,
  add column if not exists verification text,
  add column if not exists active boolean not null default true;

-- status: pending (waiting for review) | approved | rejected
alter table public.student_stage_submission
  add column if not exists version integer not null default 1,
  add column if not exists file_name varchar,
  add column if not exists mime_type varchar,
  add column if not exists size_bytes integer,
  add column if not exists file_hmac text,   -- HMAC-SHA256 of the encrypted file
  add column if not exists note text;
create index if not exists stage_submission_placement_idx on public.student_stage_submission(placement_id);

-- Preferred HTEs double as endorsement letter requests.
-- status: requested | issued | declined_by_school | accepted | not_accepted
alter table public.student_hte_preference
  add column if not exists recipient_name varchar,
  add column if not exists recipient_position varchar,
  add column if not exists company_address text,
  add column if not exists status varchar not null default 'requested',
  add column if not exists reference_no varchar unique,
  add column if not exists issued_at timestamptz,
  add column if not exists issued_by uuid references public.users(user_id),
  add column if not exists remarks text;

-- status: submitted | acknowledged | returned
alter table public.daily_journal
  add column if not exists status varchar not null default 'submitted',
  add column if not exists adviser_remarks text,
  add column if not exists reviewed_at timestamptz;

alter table public.progress_report
  add column if not exists mode varchar check (mode in ('on-site', 'online', 'phone')),
  add column if not exists supervisor_feedback text,
  add column if not exists company_strengths text,
  add column if not exists endorse_next_batch varchar not null default 'undecided'
    check (endorse_next_batch in ('yes', 'no', 'undecided')),
  add column if not exists proof_hmac text,
  add column if not exists proof_name varchar,
  add column if not exists created_at timestamptz not null default now();

alter table public.performance_evaluation
  add column if not exists ratings jsonb;   -- {"<criterion_id>": 1-5}; score holds the average

alter table public.hte_evaluation
  add column if not exists ratings jsonb,
  add column if not exists created_at timestamptz not null default now();

-- criteria jsonb holds {"items": [{"id", "cluster", "prompt"}], "source": "..."}
alter table public.assessment_result
  add column if not exists result_enc text;  -- Encrypt-then-MAC of the full result

-- =============================================================== lock down direct access

do $$
declare t text;
begin
  foreach t in array array[
    'users','department','program','admin','practicum_coordinator','faculty_adviser','student',
    'hte_company','hte_representative','moa','placement','training_plan','dtr','daily_journal',
    'progress_report','performance_evaluation','hte_evaluation','final_grade','skill_assessment',
    'assessment_result','student_status_log','pre_deployment_stage','student_stage_submission',
    'student_hte_preference','term','evaluation_criterion','notification','message','audit_log'
  ] loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

-- =============================================================== private file storage

insert into storage.buckets (id, name, public)
values ('documents', 'documents', false)
on conflict (id) do nothing;
