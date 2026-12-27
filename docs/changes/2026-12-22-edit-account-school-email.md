# Edit account details and the school-email check (DUR-1), 2026-12-22

**Why:** a coordinator registered a student with `@live.mcl.edu` (missing `.ph`). Microsoft sign-in finds accounts by email, so the student could never sign in, and nothing could correct the account. That account (never signed in, no work) was deleted from the official database on the owner's request; its audit rows are kept.

**What changed**
- Create an account: school users' emails must end with a school domain (`SCHOOL_EMAIL_DOMAINS`, default `live.mcl.edu.ph`), as the CSV upload already checked. Company supervisors are exempt. Skipped where only passwords are used (local testing).
- Accounts page, "Edit details": name, email and (students) student number. Administrators: any account; coordinators: the accounts they may manage (`canManageAccount`). Duplicate email (same role) and duplicate student number are refused. A changed email unlinks the old Microsoft sign-in so the next sign-in links the new address; a supervisor's sign-in email changes with it. Old and new values are sealed in the audit log (`account.edit`).

**Checked:** unit tests 224/224, lint 0 errors, type check, build. Not yet walked in the browser.
