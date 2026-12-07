# Handoff (snapshot: 2026-12-07, package 8 part 2: the 4.7 proofs except the coordinator's list)

## 0. Check first: this file is a snapshot, GitHub is the current state
The SessionStart hook (`.claude/hooks/github-state.sh`) prints this at startup; if it didn't, run:
1. `git fetch --prune`
2. `git for-each-ref refs/remotes/origin --format="%(refname:short) %(objectname:short) %(committerdate:short) %(subject)"`
3. `git log --oneline -5 origin/feature/coordinator` → what Vercel deploys.
4. `git status -sb` and `git branch --show-current`
Compare with section 7. If they differ, GitHub wins: tell aike what differs, then update section 7.

## 1. Task
Defense roadmap package 8, **Role review gaps**. Part 1 ✅; part 2 DUR-24 ✅, DUR-25 ✅; the system-definition 4.7 proofs are done except the **coordinator's list**, so package 8 stays open. Scoreboard: **55/55 Must done** (unchanged).

## 2. Done
- 2026-12-07, 4.7 proofs (commit "test(e2e): package 8 part 2 proofs", this session; tests only, no app code; note `docs/changes/2026-12-07-package-8-proofs.md`):
  - `review-proofs.spec.ts` 3/3: DUR-8 supervisor rejects a journal (reason required), adviser returns one (remark required), student sees both; DUR-7 absent with and without a logged day, late, future day refused.
  - `renewal-proofs.spec.ts` 2/2: DUR-14 OSPGE renews an expired MOA, edits and closes a posting; PRE-5 student search and skill filter.
  - `staff-accounts.spec.ts` 2/2: DUR-1 admin creates coordinator, OSPGE and admin accounts; coordinator creates an adviser; each signs in.
  - `proposal-proofs.spec.ts` 1/1: PRE-6 proposed company, no duplicate, coordinator sees it. `map.spec.ts`: new "plain map toggle (adviser)" (MAP-7), both toggles 2/2.
  - Checks 2026-12-07: build OK, lint 0 errors (1 old warning), `npm test` 87/87, the specs above on a production build. After the runs `practicum-dev` had no E2E-RP/RN/PR or e2e.staff rows, no test Auth users.
- 2026-12-07 (`8d6c81a`): package 8 part 2, DUR-24 and DUR-25 (`terms.spec.ts` 1/1, `settings.spec.ts` 3/3).

## 3. Next, in order
1. The coordinator's 4.7 proofs, one e2e test each: section rename (`renameSection`), orientation tick (`toggleStep`), forms Send (`sendStageTemplate`, `sendAdviserForm`), HTE feedback and honoraria reports (`lib/reports.ts`), SIP print. Then mark package 8 ✅ in the roadmap.
2. ⏸ **aike:** check my call that a finished student who signs in sees their latest Completed record (section 4).
3. ⏸ **aike:** define "stuck" for the coordinator (3a item 7).
4. ⏸ **aike:** delete `docs/role-scope-draft.md` now that it is merged?
5. ⏸ **aike:** parked intent form (memory note; needs a change to PRE-2). Live sign-in per role; seed sections; RETEST comments in `practicum-dev`.
6. On the laptop, once: `Copy-Item .claude\user-commands\startup.md $HOME\.claude\commands\`. The `/startup` text still says "out of 49"; the count is 55.

## 4. Decisions not yet in CLAUDE.md (each needs aike's OK to move there)
- DUR-24 (aike, 2026-12-07): only Completed counts as finished; Not completed and Withdrawn get a new record.
- (Claude, 2026-12-07) A finished student who signs in during a new term is shown their latest Completed record instead of getting a new one.
- CLAUDE.md section 1 (roles) should point to system-definition 3a and mention the coordinator's read-only Partner companies page, the adviser's Forms page and the supervisor's announcements.
- Proposed rules in lessons-learned (2026-11-30 and 2026-12-07 entries), incl. the new one: locate `Field`-wrapped selects by `name`, and check whether a page folds the form for the demo account first.

## 5. Traps
- Unverified: a finished student logging time or uploading into their old Completed record. No test covers it.
- The full e2e suite was not rerun (last full run 2026-11-30, 270/271).
- Still **no database backup on the PC** (`npm run backup` failed 2026-12-07 during a Supabase outage, cause unverified). Run it before any migration.
- `proposal-proofs.spec.ts` needs Gian to have no open endorsement request (beforeAll checks it); `review-proofs.spec.ts` uses Gian's March 2025 dates.
- **Every e2e run changes the live site's data** (`practicum-dev`); never during a demo. Full suite about 41 min; run in the background.
- On Windows a stopped background `npm start` keeps port 3000: check and stop the PID before `npm run build`.
- The e2e password is in `docs/status/system-facts.md`; set it in the shell for one run only. Supabase client is untyped: take column names from `mapX` in `lib/db.ts`.

## 6. State (2026-12-07)
Branch `feature/coordinator` at `8d6c81a`, level with GitHub before this session's commit. Commit: the four new specs, `map.spec.ts`, change note, definition, roadmap, plan, status docs, lessons learned, handoff. Left out: `test-results/`. Checks on this tree: build OK, lint 0 errors, `npm test` 87/87, e2e as in section 2.

## 7. Branches and deploys (expected after aike's push)
| Branch | Where | Commit | Role |
|---|---|---|---|
| `feature/coordinator` | GitHub | the proofs commit on top of `8d6c81a` | Vercel deploys it (tests and docs only; no app change, no migration). |
| `main` | GitHub | `e0ba83d` | Initial commit only; kept. |
| `feature/coordinator` | this PC | same commit | Working branch, checked out. |
| `uat/coordinator-partners`, `uat/day2`, `claude/jarvis-improve-2026-11-10`, `fix/legion` | this PC only | old | Contained in `feature/coordinator`; not used. Deleting needs aike's OK. |
