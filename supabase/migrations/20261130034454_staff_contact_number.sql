-- DUR-16: own contact number for staff and company supervisors.
-- Encrypt-then-MAC token (AES-256-CBC + HMAC-SHA256), never plaintext. Students keep student.phone_enc.
alter table public.users add column if not exists phone_enc text;
