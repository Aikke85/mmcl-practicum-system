-- PRE-14 (aike, 2026-12-13): once a student is placed, the endorsement request form is greyed out.
-- The coordinator can turn it back on for one student (e.g. the placement fell through).
alter table public.placement
  add column if not exists new_endorsement_allowed boolean not null default false;
