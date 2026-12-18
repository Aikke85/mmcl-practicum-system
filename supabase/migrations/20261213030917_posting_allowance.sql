-- PRE-12: the allowance a company gives for a posting, in the OSPGE's own words (optional, information only).
-- The server limits it to 200 characters, the same as the form's maxLength.
alter table public.internship_posting add column if not exists allowance text;
