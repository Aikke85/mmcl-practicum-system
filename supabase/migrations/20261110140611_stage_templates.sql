-- Blank forms for checklist items (owner request 2026-11-10). An administrator
-- uploads the school's blank form for an item; coordinators download it or send
-- its link to their interns, advisers and company supervisors.
-- The file is encrypted (AES-256-CBC + HMAC-SHA256) in the private "documents"
-- bucket under templates/, like student uploads. All columns are optional.
alter table public.pre_deployment_stage
  add column if not exists template_path text,
  add column if not exists template_hmac text,
  add column if not exists template_name text,
  add column if not exists template_mime text;
