# The official site and its own database (2026-12-20)

**In progress.** Real users try the official site in UAT first; it is also the system presented at the defense. No student data has been saved in it yet.

| Site | Database | Use |
|---|---|---|
| `mmcl-practicum` (Vercel) | `practicum-live` | Official. Real users. Runs in Singapore, beside the database. |
| `mmcl-practicum-system` (Vercel, unchanged) | `practicum-dev` | Demo data, development, browser tests, the defense walkthrough. |

Both deploy from `feature/coordinator`: **every push updates the official site too.**

- **Why:** real students and staff will try the system. Their records must not share a database with demo accounts, or with browser tests that change grades and send notices.
- **Approval:** the owner reported aike's approval of the separate database and of real data in UAT (2026-12-20). **Still needed:** aike's own written note (whose data, how long, when it is deleted), recorded in decision A5; the school's permission; MCL IT's approval for Microsoft sign-in.
- **Old Supabase project:** "MMCL Practicum Management System" was paused to make room on the free plan. It was empty: 24 tables with 0 rows, no users, no files.
- **`practicum-live`** (first named `practicum-uat`; `jcdylmttdfpmcfufjtdq`, Singapore): all 21 migrations. Columns, constraints, indexes, functions, triggers, permissions, row-level security and the storage bucket match `practicum-dev` exactly. Applied in three batches through the connector; the migration history was then set to the repository's 21 versions.
- **Setup data:** `npm run setup-live` (dry run; `-- --apply` copies). Departments, programs, current term, checklist with 4 blank forms, active evaluation criteria, 201 partner companies and their agreements. Never accounts, students, placements, grades, sections or postings. Run 2026-12-20; a second run had nothing to copy. Counts checked: 201 companies, 28 steps, 29 criteria, 4 forms, 0 students.
- **Administrators:** two team members; one is the backup administrator (`/login/backup`).
- **Vercel:** 7 settings, production only, so preview builds never reach real data. Pages load and signed-out visitors are sent to the login page.
- **Not done yet:** Microsoft sign-in on this site, and a test of every role.
- **Keys:** the official site has its own encryption keys in `.env.uat.local` (not in the repository).

## Found on the way: this PC has the wrong encryption keys
The `ENCRYPTION_KEY` / `HMAC_KEY` in this PC's `.env.local` opened none of the records tried in `practicum-dev` (4 blank forms, 16 uploads, 8 assessments, 1 student's contact details), including an assessment saved the same day. How they came to differ is not known. Converting grades from this PC would have made them unreadable on the live site, so `encrypt-evaluations` now refuses when the keys can't open an existing record. Don't run `demo-data`, `uat-data`, `demo-timeline` or `upload-forms` from this PC until its keys match. In Vercel the demo site's keys are stored as "sensitive" and can't be read back, so never replace them: they may be the only working copy.
