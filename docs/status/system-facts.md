# System facts

Checked 2026-11-21 (branches, checks and code locations; database counts are still from 2026-11-16).

## Branches (GitHub `Aikke85/mmcl-practicum-system`)

Updated 2026-11-24. The current commits are in `docs/practicumsystem-handoff.md` section 7 (and on GitHub).

| Branch | Role |
|---|---|
| `feature/coordinator` | Main branch. Vercel deploys it for the team. The only branch work is committed to (aike, 2026-11-24). |
| `main` | Initial commit only (`e0ba83d`); kept. |

GitHub keeps only these two branches (aike, 2026-11-24: fewer branches to track). Other branches deleted on GitHub on 2026-11-24 were all contained in `feature/coordinator`. Old local copies on the PC (`uat/day2`, `uat/coordinator-partners`, `claude/jarvis-improve-2026-11-10`, `fix/legion`) are not used.

Rule: verified work goes to `feature/coordinator` only when aike says so. Every push gets a descriptive commit message and a `docs/changes/<date>-*.md` file.

## Computers

| Machine | Repo folder |
|---|---|
| AIKKE8 (PC, main) | `C:\Users\raikk\Projects\mmcl-practicum-system` |
| AIKE (laptop) | `C:\Users\raikk\Downloads\practicum-system\mmcl-practicum-system` |

Sync through GitHub: pull before work, push after. `.env.local` must be identical on both (never regenerate the encryption keys, never run `npm run setup:keys`).

## Live site (Vercel)

- URL: https://mmcl-practicum-system.vercel.app (Vercel project `mmcl-practicum-system`). Production branch: `feature/coordinator`. Checked 2026-12-02: `15fb9eb`, Ready. 2026-12-09: the live site serves `be8320d`'s student pages (no student loading placeholder in the HTML, coordinator still has one; checked from the site, not the Vercel dashboard).

## Database (Supabase project `practicum-dev`)

- **Two projects (aike, 2026-12-21):** `practicum-live` (created 2026-12-20) is the cleaned database; `practicum-dev` is the old one with the demo data. The live site still used `practicum-dev` on 2026-12-21 (its Microsoft sign-in redirects there). Everything below is about `practicum-dev`.

- **The live Vercel site uses this project** (aike, 2026-11-30), the same database as local development and the e2e tests. So a test run (for example `terms.spec.ts`) changes what live users see while it runs. The account also has an older project, "MMCL Practicum Management System" (created 2026-09-13), which the app does not use.
- 2026-12-07: `20261207121749_adviser_forms` applied with the Supabase MCP (14 migrations; `list_migrations` matches the repo). The same day the data API answered with a Cloudflare 526 error for a few minutes (host `hibernation-pool-ap-southeast-1.supabase.com`), so `npm run backup` failed; it came back without any change on our side. Cause not verified.
- All 13 migrations in `supabase/migrations/` are applied to it, and the list matches the repo exactly (checked 2026-11-30 with `list_migrations`): 001, 002, 003, 004, 005 to 008 (2026-11-06), `ospge_role` and `stage_templates` (2026-11-10), `20261127053733_sections` (2026-11-27), `20261130012844_pre_practicum_gaps` and `20261130034454_staff_contact_number` (2026-11-30). The last three were applied with the Supabase MCP, and each file is named after its recorded version.
- Synthetic data only (decision A5). Live counts on 2026-11-16: 13 users (6 students, 2 advisers, 1 coordinator, 2 supervisors, 1 admin, 1 OSPGE), 6 placements, 6 companies, 5 MOAs, 0 postings, 28 checklist items, 0 uploaded blank forms.
- Don't run `npm run seed` with old data.
- **Defense demo data (PLT-3, 2026-12-08):** `npm run demo-data` (dry run), `-- --apply` (needs today's `npm run backup`; refuses if demo records exist), `-- --remove` (deletes only demo records). Adds 37 accounts (emails `2099demo.<first>@live.mcl.edu.ph` for school accounts, `demo.<first>@example.com` for supervisors, same password as the seed accounts), 6 companies, 25 placements (6 pre, 11 during, 5 finished, 3 in the past term `AY 2025-2026 Term 3`), 1,461 time records and 115 encrypted documents. The seed records are left alone. Plan: `scripts/demo-data-plan.mjs` (unit tested in `tests/demo-data.test.ts`).
- **Test leftovers removed (2026-12-08):** `npm run cleanup-test-data` (dry run) / `-- --apply` (needs today's backup) removed the RETEST/UAT retest rows (4 test accounts, section RETEST, term RETEST Term 2099, department RTST, 3 test companies, announcements, notifications, Gian's retest rows), and 11 older "(test)" rows were deleted by hand. The Practicum Intent Form's blank form is now `Practicum-Intent-Form-sample.pdf` (synthetic sample, not the official OVPAA-030A). Gian's Resume is no longer uploaded. See `docs/changes/2026-12-08-test-data-cleanup.md`.

## Demo accounts (password in `.env.local`, `DEMO_PASSWORD`)

| Role | Email |
|---|---|
| Student Intern | `2099gstudent@live.mcl.edu.ph` |
| Practicum Adviser | `2099radviser@live.mcl.edu.ph` |
| Practicum Coordinator | `2099mcoordinator@live.mcl.edu.ph` |
| Company Supervisor | `northpeak@example.com` |
| OSPGE Staff | `2099oospge@live.mcl.edu.ph` |
| Administrator | `2099aadmin@live.mcl.edu.ph` |

## Checks

| Command | Result |
|---|---|
| `npm test` | 34 of 34 pass (2026-11-20, PC working tree): encryption, skill match, DTR hours, steps, time format, requirements, grade rules. |
| `npx tsc --noEmit` | Exit 0 (2026-11-20). |
| `npm run build` | Passed 2026-11-20 (PC working tree). |
| `npm run lint` | 0 errors, 1 old warning (`<img>` in `app/endorsement/[id]/page.tsx`) (2026-11-20). |
| `npm run e2e` on the defense demo data | 2026-12-08: 297/301 in 48.9 min, the other 4 passed on rerun after Gian's adviser was restored (see `docs/changes/2026-12-08-demo-data.md`). `npm test` 103/103, lint 0 errors (1 old warning), build OK. |
| `npm run e2e` (production build) | 2026-12-08: full suite, all 24 spec files, **300/300** in 46 min (`f8ec099`). Older lines in this table (2026-11-20) are kept for history; the same tree on 2026-12-08 also passed build, lint (0 errors, 1 old warning) and `npm test` 87/87. |

Test in a normal browser window: the desktop app's browser pane pauses hidden pages and leaves them on "Loading…".

## Where the code lives

| Part | Files |
|---|---|
| Role checks | `lib/auth.ts` (`requireRole`, `requireStaff`, `requireCompanyStaff`, `requireMoaStaff`, `requirePortalStaff`), `lib/access.ts` |
| Menus per role | `components/layout/RoleShell.tsx` |
| Database reads | `lib/db.ts`, `lib/practicum.ts`, `lib/student.ts`, `lib/coordinator.ts` (monitoring sheet, grade sheet) |
| Pure rules (unit tested) | `lib/requirements.ts` (missing documents, C2), `lib/grade-rules.ts` (grade lock, cap, who encodes), `lib/steps.ts`, `lib/time.ts`, `lib/alignment.ts` |
| Saves (server actions) | `app/student/actions.ts`, `app/faculty/actions.ts`, `app/hte/actions.ts`, `app/coordinator/actions.ts`, `app/coordinator/forms-actions.ts`, `app/companies-actions.ts`, `app/actions.ts` |
| Downloads and CSV | `app/api/files/[id]`, `app/api/templates/[id]`, `app/api/export/sip`, `app/api/export/report`, `app/api/export/students`, `app/api/export/grades` (CSV helper `toCsv` in `lib/reports.ts`) |
| Recommendation | `lib/alignment.ts` (scoring), `lib/recommend.ts` (loads and ranks) |
| Encryption | `lib/crypto.ts`, `lib/files.ts` |
| Reports | `lib/reports.ts` |
| Settings constants (role names, phases, statuses, skill clusters, Messages switch) | `lib/constants.ts` |

## Past reviews and change notes

- Change notes: `docs/changes/` in the repo (2026-11-10 improvements, 2026-11-11 Messages removed, 2026-11-12 school design).
- Review files (project shared folder): `reviews/legion-plan.md`, `backend-auth-audit-2026-11-05.md`, `database-review-2026-11-05.md`, `qa-security-2026-11-06.md`, `ux-refinement-2026-11-08.md`, `author-interview-system-gaps-2026-11-09.md`.
- Architecture and evidence: `docs/architecture/decision-record-a1-a5.md`, `institutional-verification-matrix.md`.
