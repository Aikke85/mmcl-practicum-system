# Handoff (snapshot: 2026-11-24, after concern 4)

## 0. Check first: this file is a snapshot, GitHub is the current state
The SessionStart hook (`.claude/hooks/github-state.sh`) prints this at startup; if it didn't, run:
1. `git fetch --prune`
2. `git for-each-ref refs/remotes/origin --format="%(refname:short) %(objectname:short) %(committerdate:short) %(subject)"`
3. `git log --oneline -5 origin/feature/coordinator` → what Vercel deploys.
4. `git status -sb` and `git branch --show-current`
Compare with section 7. If they differ, GitHub wins: tell aike what differs, then update section 7.

## 1. Task
Role-by-role review: Practicum Coordinator first, then Practicum Adviser, then Student Intern. Goal: coordinators stop falling back to Excel. Tie every change to the IRR, the paper or the coordinator interviews (`docs/evidence/institutional/`). Review doc (9 concerns): https://claude.ai/artifact/BxCDc4ZuxfUbauouK5ZTqn

## 2. Done
- Concerns 1-2 (students monitoring sheet, class grade sheet + CSV exports): on GitHub `feature/coordinator` since 2026-11-24 (`d581d7a`). Verified 2026-11-20: e2e 9/9 + 6/6; 2026-11-24 on a clean checkout of `d581d7a`: tsc 0, lint 0 errors, `npm test` 34/34, build OK.
- Concern 3 (read-only `/coordinator/partners`, MOA status): e2e `partners.spec.ts` 8/8 and full suite 138/138 on 2026-11-21; on GitHub `feature/coordinator` as `1337b46`.
- Concern 4 (dashboard counts as links, placed per company, Status card filled, Students "company" filter; "Documents to review" now uses the queue's rule): committed `9d935d8` on local `feature/coordinator`, NOT pushed. Checks 2026-11-24: tsc 0, lint 0 errors, `npm test` 34/34, build OK, e2e `dashboard.spec.ts` 5/5, `students-monitoring` + coordinator/OSPGE/admin a11y 34/34. Full e2e suite not run; admin view of the dashboard not checked by hand. See `docs/changes/2026-11-24-coordinator-dashboard-links.md`.
- GitHub cleanup 2026-11-24: only `main` and `feature/coordinator` remain (4 branches deleted, all contained in `feature/coordinator`; checked with `git rev-list` and `git cherry`).
- Session-start automation: SessionStart hook + CLAUDE.md section 0 step 0. Script verified by running it 2026-11-24; still not seen firing in a new session (the 2026-11-24 concern-4 session started outside the project folder, so the hook didn't run; unverified).

## 3. Next, in order
0. aike pushes `9d935d8` (`git push origin feature/coordinator`; deploys to Vercel), then check the Vercel deploy.
5. List of students whose company said "not accepted".
6. Weekly journal compliance.
7. HTE summary with comments (IRR p.5).
8. Units-remaining qualification (needs registrar data).
9. Continuing students across terms (after the defense).
Then the Practicum Adviser review, then the Student Intern review.

## 4. Decisions from chat (not in CLAUDE.md or docs/status)
- One concern at a time, in plain words, with one decision card; implement only when aike says so.
- Grade sheet: grade stays free text (scale unconfirmed, matrix E-2); admins view/download but don't encode.
- `E2E_PASSWORD` only in the shell for a run, never saved.
- GitHub keeps only `main` and `feature/coordinator` (aike, 2026-11-24: fewer branches to track). Belongs in CLAUDE.md.
- Session close: build, lint, tests → handoff → commit on aike's OK → push straight to `feature/coordinator` (deploys to Vercel). Stop if a check fails. Belongs in CLAUDE.md.
- Commit only to `feature/coordinator`, never to any other branch (aike, 2026-11-24). Work is done on `feature/coordinator` checked out directly; `uat/coordinator-partners` is no longer the working branch. Belongs in CLAUDE.md.
- Rename `feature/coordinator` → `SYSDEV`: undecided. If renamed, change Vercel's production branch (Settings → Environments → Production → Branch Tracking) at the same time.

## 5. Traps
- The Ultron plugin hook blocks every `git push` from Claude; aike runs pushes in PowerShell.
- Full e2e suite NOT run on `d581d7a`, `1337b46` or `9d935d8` (only the subsets listed in section 2). Vercel deployment of `d581d7a`/`1337b46` not checked in the dashboard (unverified).
- The Supabase client is untyped: tsc does not catch a wrong column name in `.select()`. Take names from the `mapX` functions in `lib/db.ts` (see `docs/lessons-learned.md`, 2026-11-24).
- Stop `next dev` before `next build`; delete `.next` when switching. `audit_log` refuses deletes, so test runs leave rows. Lifecycle test takes ~1.9 min.
- Live DB has test leftovers (RETEST companies, "Test New Student") and Gian's pre-lock grade "P" (kept).
- No BSIT demo student has every document approved, so setting a grade from the sheet is only unit-tested.
- Desktop browser pane pauses hidden pages; use Playwright with Edge (`channel: msedge`).
- `docs/status/features-by-role.md` already contains the demo accounts' password (committed before; not changed here).

## 6. State (2026-11-24, after the concern-4 commit)
Branch `feature/coordinator` checked out at `9d935d8`, 1 ahead of `origin/feature/coordinator` (`1337b46`). Uncommitted: this file only. Left out on purpose: `test-results/`.

## 7. Branches and deploys (expected once aike pushes `9d935d8`)
| Branch | Where | Commit | Role |
|---|---|---|---|
| `main` | GitHub | `e0ba83d` | Initial commit only; kept. |
| `feature/coordinator` | GitHub | `9d935d8` (until pushed: `1337b46`) | Vercel deploys from it; concerns 1-4. |
| `feature/coordinator` | this PC | `9d935d8` | Working branch, checked out. The only branch to commit to. |
| `uat/coordinator-partners` | this PC | `1337b46` | Old working branch; GitHub is ahead. |
| `uat/day2`, `claude/jarvis-improve-2026-11-10`, `fix/legion` | this PC | old copies | Their GitHub copies are deleted; contained in `feature/coordinator`. Deleting them locally needs aike's OK. |
