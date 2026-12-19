# Microsoft sign-in for school users, activation codes for supervisors (2026-12-15 to 2026-12-18)

Branch `claude/microsoft-login` (from `feature/coordinator` @ `0972457`), **not committed, not pushed**. Plan: `docs/superpowers/plans/2026-12-15-microsoft-login.md`. **No requirement ID yet:** aike to add one (suggested SEC-4) and update decision A2 (login identifier, still "pending institutional confirmation").

## What changed

- **Sign-in** (`LOGIN_MODE` in `.env.local`: `password` default = old form only; `both` = Microsoft plus the old form under "Testing only"; `microsoft` = passwords only for supervisors and the backup admin). Login page keeps the MCL Seal frame (`app/login/LoginShell.tsx`): "Sign in with Microsoft" and "Company supervisor? Sign in here". No role picker, no sign-up.
- **Microsoft** (`app/auth/microsoft`, `app/auth/callback`): accepted only when the token's tenant equals `MS_TENANT_ID` and the email's domain is a school domain (`SCHOOL_EMAIL_DOMAINS`, default `live.mcl.edu.ph`); otherwise refused and logged (`auth.microsoft_refused`). First sign-in links the registered rows with that email (case ignored) to the sign-in's permanent ID (`users.auth_user_id`); later sign-ins use the ID. Supervisor rows are never linked to Microsoft.
- **Role from our records only** (`lib/session.ts`): ok, choose a role (several rows on one sign-in; the choice is checked against those rows), deactivated, password not allowed, or not eligible. Students also need a current-term row in `student_term` (removed = no access); first sign-in shows "Check your details" (`/account/details`: Confirm, or Something is wrong → `correction_request`, and the student continues).
- **Not on the list** (`/account/status`): the required message; Request access (name and email from Microsoft; student number, program, optional note), one pending request per sign-in and term, status shown on return, rejection reason shown. Only for Microsoft sign-ins with a school email.
- **Coordinator:** Accounts without a password (Microsoft or activation code links them later); "Activation code" per supervisor (shown once, never in a URL; stored as HMAC-SHA256 with `HMAC_KEY`; 7 days, 5 tries, one use, a new code replaces the old); "Remove from list" / "Add to list" per student; "Signed in" column. `/coordinator/accounts/upload`: template, preview (new, updated, no change, duplicate, error with reason), save; uploading again never duplicates or removes; each upload recorded in `csv_upload` (who, when, program, term, counts). `/coordinator/access` (menu "Access requests"): approve or reject (reason required) requests; mark corrections handled.
- **Supervisor** (`/login/supervisor`): email, then one field "Password or activation code" with one general error for every failure (no way to learn which emails are registered); a valid code opens `/login/supervisor/activate` (confirm details, set a password). A forgotten password = a new code.
- **Backup admin:** `/login/backup` (unlisted, not indexed, audited) accepts only the admin marked `backup_admin`; `npm run backup-admin` creates or marks it, password from `BACKUP_ADMIN_PASSWORD` in `.env.local` (never on the command line or in chat).
- **Audit log:** sign-ins and refusals, links, role choices, codes issued/accepted/wrong/refused, activations, list uploads, eligibility changes, access decisions, corrections, account creation.

## Database (`practicum-dev`, the live site's database)

- `20261218012018_microsoft_login.sql` (applied 2026-12-18 on aike's OK, after `npm run backup`): `users.auth_user_id` (every existing row linked to its current sign-in: 49/49), email unique per role (case ignored) instead of overall, `details_confirmed_at` (existing students confirmed: 30/30), `backup_admin`; tables `csv_upload`, `student_term` (filled from placements: 30 students), `correction_request`, `access_request`, `hte_activation`; RLS on, no public grants (checked: 0).
- `20261218013038_profile_login_link.sql` (applied the same day on aike's OK, after a second backup): moves M3 from `user_id` to `auth_user_id` (see `docs/lessons-learned.md`, 2026-12-18). Undo files: `supabase/rollback/`.
- The 2026-12-13 migration files were renamed to the versions recorded in the database (history matched 18/18 before these two).
- Both were applied with the Supabase connector (the CLI would not start on this PC), so each file is named after its recorded version.

## Checks (this session)

- `npx tsc --noEmit`: no errors in the new code (the old `tests/demo-data.test.ts` 140/142 errors remain). `npm run lint`: 0 errors (2 old warnings). `npm test`: 198/198 (new: `tests/student-list.test.ts`, `tests/activation.test.ts`).
- **Microsoft, real:** one sign-in with a real MCL account on localhost (2026-12-18, `LOGIN_MODE=both`): MCL allowed consent (no "Need admin approval"), tenant `3fb5364b-…` matched `MS_TENANT_ID` (from Microsoft's public discovery for `live.mcl.edu.ph`, "Malayan Colleges Laguna"), audit `auth.login` method `microsoft`, landed on "Not on the practicum list" (that account is not registered). That login (real name and email, no practicum data) is still in `auth.users`: delete it after Microsoft testing (A5).
- **Roles, synthetic accounts** (temporary script `tmp-login-check.mjs`, accounts `2099zz…`/`zz.…@example.com`, all deleted afterwards, checked 0 left): best run 31/34. Passed: student first sign-in → Check your details; student refused coordinator, upload, supervisor pages and the template (403); student off the list → Not on the practicum list, no request form for a password sign-in; deactivated adviser → Account deactivated; two roles → chooser lists only those two; each choice lands on its portal; a forged role cookie (another person's row) → back to the chooser; signed in with no record → status page from student and coordinator pages; coordinator opens Access requests, Upload and the template, is refused student, supervisor and Settings pages; existing rows keep their link. The 3 failures: one was the script's own write failing (confirmed in the database), two were the supervisor sent to /login while the connection to Supabase dropped (a separate probe: supervisor `/hte` 5/5 and coordinator 5/5 with fresh sessions).
- The connection from this PC to Supabase timed out repeatedly on 2026-12-15 to 12-18 (other sites worked), so several runs aborted.

## Tested in the browser (2026-12-18, later run)

Production build on localhost, synthetic accounts only, all deleted afterwards (their audit log rows stay). 59/59 checks:

- Supervisor: code issue, unknown email and wrong code (same error), expired, locked after 5 tries, replaced and used codes, set password, forgotten password, refused on another role's page.
- Coordinator: list upload preview and save, the same file again, Remove from list / Add to list, access requests (approve, reject with reason), correction request.
- `LOGIN_MODE=microsoft`: password sessions refused for students, coordinators and ordinary admins; supervisor and backup admin sign in. `npm run backup-admin` dry run and `--apply`.
- "Microsoft" students in these checks were simulated (a synthetic login marked as Microsoft), not real Microsoft sign-ins.
- **Bug found and fixed:** approving a request from a student who was already registered (removed from the list, or uploaded after asking) failed with "Student number is already used". It now puts them back on the list.
- **Password reset closed for real users** (owner, 2026-12-18): staff can't reset the password of a Microsoft account or a supervisor, checked on the server; it stays only for test accounts with a password. With `LOGIN_MODE=microsoft` the reset and every temporary-password field are gone. 4/4 browser checks.
- A registered student's first real Microsoft sign-in on localhost: the login was linked and the details confirmed (audit log `auth.microsoft_linked`).
- `npm run build` OK, `npm test` 198/198. Existing e2e: accounts, staff-accounts, profile, dashboard pass; access passes except the two "[Carlo]" refusals, where the test is out of date: the page is a 404, but the adviser's and supervisor's own bell (2026-12-14) names their own student Gian.

## Switch role, and the demo password out of the repository (2026-12-18, later)

- **Switch role** in the menu (computer and phone), only for people registered with more than one role; also on the status page, so nobody is stuck on a student role that is off the list. Each new sign-in asks for the role again. 16/16 browser checks.
- **Demo password:** the GitHub repository was made public for the Vercel deployment with the demo password in it. All 49 demo accounts got a new random password; the old one no longer signs in and their old sessions are closed. No app sign-in was recorded in between (audit log). The password is now `DEMO_PASSWORD` in `.env.local` on each machine, never in the repository.

## Live site: Microsoft only (2026-12-19)

- The live site's mode is `LIVE_LOGIN_MODE` in `lib/login-config.ts` (`microsoft`), not Vercel's `LOGIN_MODE`, so the team can change it with a push. To bring the password form back, set it to `both` and push. Localhost still uses `LOGIN_MODE` in `.env.local`.
- Real Microsoft sign-in on the live site works, with the role chooser (owner, 2026-12-19).
- No backup admin is set up yet.

## Not tested (say so in any demo)

- A second role on Microsoft; refusal of another tenant or a non-school email. These need real Microsoft accounts.
- The other e2e files (lifecycle, handoffs, sweep and the rest).

## Manuscript parts that must change

- **System architecture / security design:** authentication is Microsoft (Entra ID, OAuth 2.0/OIDC via Supabase Auth) for school users, restricted by tenant ID and email domain; passwords only for company supervisors (one-time HMAC-hashed activation codes) and one backup administrator.
- **User roles and access control:** roles come only from the system's records; one person may hold several roles; eligibility per term; "not eligible" and request-access flow.
- **Data model / ERD:** `users.auth_user_id`, `details_confirmed_at`, `backup_admin`; new tables `student_term`, `csv_upload`, `access_request`, `correction_request`, `hte_activation`; email unique per role.
- **Use cases / process flows:** sign-in (school, supervisor, backup admin), first-login check, request access, coordinator list upload and approvals, supervisor activation and reset.
- **Account provisioning section** (was: accounts with temporary passwords): coordinator CSV upload with preview; admin registers coordinators, OSPGE and admins.
- **Limitations:** the Azure app is registered in the team's own directory (multi-tenant) because MCL IT has not been consulted; production use needs MCL IT's approval and their own registration. No email or SMS.
- **Testing chapter:** the checks above, and the untested list.
