# Microsoft sign-in for school users, activation codes for supervisors (2026-12-15)

Branch `claude/microsoft-login` (from `feature/coordinator` @ `0972457`). Requested by the owner in this session; **no requirement ID yet** (CLAUDE.md 1a): aike to add one (suggested SEC-4) and to update decision A2 (login identifier) in `docs/architecture/decision-record-a1-a5.md`.

## Decisions taken in the session

- **Option B (no MCL IT yet):** the app is registered by the team in its own Microsoft Entra directory as multi-tenant. The server accepts a Microsoft sign-in only when the token's tenant ID equals `MS_TENANT_ID` (MCL's tenant, read from the first test sign-in) **and** the email ends with a school domain (`SCHOOL_EMAIL_DOMAINS`, default `live.mcl.edu.ph`). Until `MS_TENANT_ID` is set, every Microsoft sign-in is refused and the tenant seen is written to the audit log. Unverified: whether MCL lets students consent to an unverified app ("Need admin approval").
- **Several roles:** one `users` row per role, all linked to one sign-in by `users.auth_user_id`; email unique per role (case ignored). Every page that expects one role per row keeps working.
- **RLS stays deny-all** (SEC-3); access is enforced on the server (`lib/session.ts`, `lib/auth.ts`). A signed-in person without an approved role has no `users` row, so the server gives them nothing.
- **`LOGIN_MODE`** (`password` default, `both`, `microsoft`) keeps the old login until Microsoft sign-in is tested. e2e tests and the demo accounts need `password` or `both`.

## Steps and status

| # | Step | Status |
|---|---|---|
| 0 | Branch; migration history repaired (4 files renamed to their recorded versions) | Done |
| 1 | Migrations `20261218012018_microsoft_login.sql` and `20261218013038_profile_login_link.sql` (undo: `supabase/rollback/`) | Applied 2026-12-18 on aike's OK, after backups |
| 2 | Session state and role check by `auth_user_id`; role chooser | Built |
| 3 | `LOGIN_MODE`, `MS_TENANT_ID`, `SCHOOL_EMAIL_DOMAINS` (`lib/login-config.ts`) | Built |
| 4 | Login page, `/auth/microsoft`, `/auth/callback`, `/account/status`, `/account/choose-role` | Built |
| 5 | Eligibility per term (`student_term`), uploads (`csv_upload`), requests, corrections | Built |
| 6 | Check your details, Something is wrong, Request access; coordinator `/coordinator/access` | Built |
| 7 | CSV template, preview, save (`/coordinator/accounts/upload`, `lib/student-list.ts`) | Built, unit tested |
| 8 | Supervisor sign-in `/login/supervisor`, activation codes (`hte_activation`, `lib/activation.ts`) | Built, unit tested |
| 9 | Backup admin `/login/backup`, `npm run backup-admin` | Built |
| 10 | Accounts without passwords; codes; Remove from list | Built |
| 11 | Tests, change note, status docs, manuscript list | Partly: unit 198/198, synthetic role checks 31/34 (3 explained), one real Microsoft sign-in; browser tests open. See `docs/changes/2026-12-18-microsoft-login.md` |

## How current accounts move

Every existing account gets `auth_user_id = user_id` (its current sign-in), every student an eligibility row for each term they have a placement in, and existing students count as having confirmed their details. With `LOGIN_MODE=password` nothing changes. With `microsoft`, a staff member's or student's first Microsoft sign-in with the same school email takes over their record (the old password sign-in stops working for them); supervisors keep their passwords; the backup admin keeps a password at `/login/backup`. The demo accounts (`2099…@live.mcl.edu.ph`) are not in MCL's tenant, so they work only with `password` or `both`.
