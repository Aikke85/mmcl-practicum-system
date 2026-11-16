# System facts

Checked 2026-11-16.

## Branches (GitHub `Aikke85/mmcl-practicum-system`)

| Branch | Role | State on 2026-11-16 |
|---|---|---|
| `feature/coordinator` | Main branch. Deploys to Vercel for the team. | `9505bf3` (2026-11-12), "Sign-in page: remove the mcl.edu.ph and Blackboard links". |
| `claude/jarvis-improve-2026-11-10` | JARVIS test branch, kept separate. | 2 commits **behind** main (missing `fd5dc67` school design and `9505bf3`); has nothing main lacks. |

Rule: verified work goes to `feature/coordinator` only when aike says so. Every push gets a descriptive commit message and a `docs/changes/<date>-*.md` file.

## Computers

| Machine | Repo folder |
|---|---|
| AIKKE8 (PC, main) | `C:\Users\raikk\Projects\mmcl-practicum-system` |
| AIKE (laptop) | `C:\Users\raikk\Downloads\practicum-system\mmcl-practicum-system` |

Sync through GitHub: pull before work, push after. `.env.local` must be identical on both (never regenerate the encryption keys, never run `npm run setup:keys`).

## Database (Supabase project `practicum-dev`)

- All 10 migrations in `supabase/migrations/` are applied to the live dev database, and the list matches the repo exactly (checked 2026-11-16 with `list_migrations`): 001, 002, 003, 004, 005 to 008 (2026-11-06), `ospge_role` and `stage_templates` (2026-11-10).
- Synthetic data only (decision A5). Live counts on 2026-11-16: 13 users (6 students, 2 advisers, 1 coordinator, 2 supervisors, 1 admin, 1 OSPGE), 6 placements, 6 companies, 5 MOAs, 0 postings, 28 checklist items, 0 uploaded blank forms.
- Don't run `npm run seed` with old data.

## Demo accounts (password `Practicum2026!`)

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
| `npm test` | 11 of 11 pass (run 2026-11-16 on `9505bf3`): encryption tamper and wrong-key tests, skill match tests. |
| `npm run build` | Passed 2026-11-12 (school design change doc). |
| `npm run lint` | 0 errors, 1 old warning (2026-11-10). |

Test in a normal browser window: the desktop app's browser pane pauses hidden pages and leaves them on "Loading…".

## Where the code lives

| Part | Files |
|---|---|
| Role checks | `lib/auth.ts` (`requireRole`, `requireStaff`, `requireCompanyStaff`, `requireMoaStaff`, `requirePortalStaff`), `lib/access.ts` |
| Menus per role | `components/layout/RoleShell.tsx` |
| Database reads | `lib/db.ts`, `lib/practicum.ts`, `lib/student.ts`, `lib/coordinator.ts` |
| Saves (server actions) | `app/student/actions.ts`, `app/faculty/actions.ts`, `app/hte/actions.ts`, `app/coordinator/actions.ts`, `app/coordinator/forms-actions.ts`, `app/companies-actions.ts`, `app/actions.ts` |
| Downloads and CSV | `app/api/files/[id]`, `app/api/templates/[id]`, `app/api/export/sip`, `app/api/export/report` |
| Recommendation | `lib/alignment.ts` (scoring), `lib/recommend.ts` (loads and ranks) |
| Encryption | `lib/crypto.ts`, `lib/files.ts` |
| Reports | `lib/reports.ts` |
| Settings constants (role names, phases, statuses, skill clusters, Messages switch) | `lib/constants.ts` |

## Past reviews and change notes

- Change notes: `docs/changes/` in the repo (2026-11-10 improvements, 2026-11-11 Messages removed, 2026-11-12 school design).
- Review files (project shared folder): `reviews/legion-plan.md`, `backend-auth-audit-2026-11-05.md`, `database-review-2026-11-05.md`, `qa-security-2026-11-06.md`, `ux-refinement-2026-11-08.md`, `author-interview-system-gaps-2026-11-09.md`.
- Architecture and evidence: `docs/architecture/decision-record-a1-a5.md`, `institutional-verification-matrix.md`.
