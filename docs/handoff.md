# Handoff (2026-11-21)

## 1. Task and goal
Role-by-role review of the core roles: Practicum Coordinator first, then Practicum Adviser, then Student Intern (Company Supervisor, OSPGE, Admin are secondary). Goal: coordinators stop falling back to Excel. Tie every change to the IRR, the paper or the coordinator interviews (`docs/evidence/institutional/`). Review doc (9 concerns): https://claude.ai/artifact/BxCDc4ZuxfUbauouK5ZTqn

## 2. Done (2026-11-20, uncommitted)
- Concern 1: Students monitoring sheet `/coordinator/students` + `/api/export/students`. Note: `docs/changes/2026-11-20-coordinator-students-monitoring.md`.
- Concern 2: class grade sheet `/coordinator/grades` + `/api/export/grades`; grade rules shared with `encodeGrade` in `lib/grade-rules.ts`. Note: `docs/changes/2026-11-20-coordinator-grade-sheet.md`.
- Lifecycle documents test: `test.setTimeout(240_000)` in `tests/e2e/lifecycle.spec.ts`.
- Checks (2026-11-20, production build): tsc exit 0; lint 0 errors, 1 old warning; `npm test` 34/34; build OK; e2e grade-sheet 9/9, students-monitoring 6/6, coordinator/export/signed-out tests in a11y + access 57/57, lifecycle 11/11 (default config, after the timeout change).

## 3. Left, in order
3. Read-only partner companies + MOA status list for coordinators. Reopens the 2026-11-10 "companies belong to OSPGE" decision (read-only only): needs aike's yes first.
4. Dashboard counts as links + students placed per company.
5. List of students whose company said "not accepted".
6. Weekly journal compliance.
7. HTE summary with comments (IRR p.5).
8. Units-remaining qualification (needs registrar data).
9. Continuing students across terms (after the defense).
Then the Practicum Adviser review, then the Student Intern review.
Outside this thread: commit/back up the uncommitted `uat/day2` work, and the Day 5 push to `feature/coordinator` (owned by another thread; needs aike's go). Code freeze Sun 2026-11-22, UAT Mon 2026-11-23.

## 4. Decisions from chat (not in CLAUDE.md or docs/status)
- Bring aike ONE concern at a time, in plain words, with one decision card (the full list was overwhelming).
- Discuss ideas only; implement only when aike says so.
- aike approved concerns 1 and 2 for before the freeze because they keep coordinators off Excel.
- Grade sheet: grade stays free text (scale unconfirmed, matrix E-2); admins view and download but don't encode (unchanged rule).
- `E2E_PASSWORD` is set only in the shell session for a run, never saved to a file or a user environment variable.
- `claude/jarvis-improve-2026-11-10` is a backup branch; pushes to `feature/coordinator` (Vercel) only on aike's go.

## 5. Known bugs and traps
- All work since 2026-11-16 is on this PC only: Day 2-3 commits on local `uat/day2` (no remote branch) plus ~95 uncommitted changes. Risk of loss until committed and pushed.
- Checked out branch is `docs/claude-md-handoff` (created 2026-11-21 11:38 by another session, same commit as `uat/day2`); the working tree is the same. Confirm which branch to commit on.
- Live Vercel site still runs `9505bf3` (2026-11-12) and has not been retested (unverified: not checked against Vercel this session).
- Stop `next dev` before `next build`, and delete `.next` when switching between them.
- `audit_log` refuses deletes, so every test run leaves audit rows.
- Lifecycle documents test takes about 1.9 min.
- Live DB still has retest/test leftovers (RETEST companies, "Test New Student") and Gian's pre-lock grade "P" (Q3, kept).
- No BSIT demo student has every document approved, so newly setting a grade from the sheet is only unit-tested; clearing is tested end to end.
- The desktop app's browser pane pauses hidden pages; use Playwright with Edge (`channel: msedge`) for checks.

## 6. Files touched in this work (base commit `5facaa7`, branch `uat/day2`, uncommitted)
New: `app/coordinator/grades/page.tsx`, `app/api/export/students/route.ts`, `app/api/export/grades/route.ts`, `components/practicum/GradeSheetSave.tsx`, `lib/requirements.ts`, `lib/grade-rules.ts`, `tests/requirements.test.ts`, `tests/grade-rules.test.ts`, `tests/e2e/students-monitoring.spec.ts`, `tests/e2e/grade-sheet.spec.ts`, the two 2026-11-20 change notes, 4 screenshots in `docs/status/design/`.
Changed: `app/coordinator/students/page.tsx`, `app/coordinator/actions.ts`, `lib/coordinator.ts`, `lib/practicum.ts`, `components/layout/RoleShell.tsx`, `tests/e2e/lifecycle.spec.ts`, `docs/status/*`.
