-- Adds the OSPGE role (Office for Strategic Partnerships and Global Engagement,
-- formerly OEP). OSPGE staff manage partner companies, MOAs and internship
-- postings. Like admins, they have a users row only (no role table).
alter table public.users drop constraint if exists users_role_check;
alter table public.users
  add constraint users_role_check check (role in ('student', 'faculty', 'coordinator', 'hte', 'admin', 'ospge'));
