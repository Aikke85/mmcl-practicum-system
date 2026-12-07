# Handoff (snapshot: 2026-12-07, package 8 part 2: DUR-24 and DUR-25 built and proven)

## 0. Check first: this file is a snapshot, GitHub is the current state
The SessionStart hook (`.claude/hooks/github-state.sh`) prints this at startup; if it didn't, run:
1. `git fetch --prune`
2. `git for-each-ref refs/remotes/origin --format="%(refname:short) %(objectname:short) %(committerdate:short) %(subject)"`
3. `git log --oneline -5 origin/feature/coordinator` → what Vercel deploys.
4. `git status -sb` and `git branch --show-current`
Compare with section 7. If they differ, GitHub wins: tell aike what differs, then update section 7.

## 1. Task
Defense roadmap package 8, **Role review gaps**. Part 1 ✅ (PRE-10, DUR-20, DUR-21, DUR-22; DUR-23 dropped). Part 2: DUR-24 ✅ and DUR-25 ✅ (2026-12-07). Still left in part 2: the proofs in system-definition section 4.7, so package 8 stays open. Scoreboard: **55/55 Must done**.

## 2. Done
- 2026-12-07, package 8 part 2 (commit "feat: package 8 part 2", this session; plan `docs/superpowers/plans/2026-12-07-package-8-part-2.md`, note `docs/changes/2026-12-07-package-8-part-2.md`):
  - **DUR-24:** "finished" = a placement in any term with status Completed (aike). The rule is in `lib/term-placements.ts`, used by `ensurePlacementsForTerm` and `ensureCurrentPlacement`. "Make current" now says how many finished students were skipped.
  - **DUR-25:** new e2e `settings.spec.ts` covering department and program with hours, checklist item with blank form, and evaluation criterion, each checked where it is used.
  - Checks 2026-12-07: build OK, lint 0 errors (1 old warning), `npm test` 87/87, e2e `terms.spec.ts` 1/1 and `settings.spec.ts` 3/3 on a production build. After the runs, `practicum-dev` had 0 test rows left and the original term current.
- 2026-12-07 (`859865f`): package 8 part 1 (PRE-10, DUR-20 to DUR-22), `role-gaps.spec.ts` 4/4, `a11y.spec.ts` 134/134.

## 3. Next, in order
1. Package 8 part 2, the 4.7 proofs, one e2e test each: adviser returns a journal (DUR-8); supervisor rejects a journal (DUR-8) and records an absence (DUR-7); OSPGE renews an MOA and closes a posting (DUR-14); admin creates staff accounts (DUR-1); then the coordinator's items (section rename, adviser account, orientation tick, forms Send, HTE feedback and honoraria reports, SIP print); student proposes a company (PRE-6) and searches postings (PRE-5); adviser's plain map (MAP-7). Then mark package 8 ✅.
2. ⏸ **aike:** check my call that a finished student who signs in sees their latest Completed record (see section 4).
3. ⏸ **aike:** define "stuck" for the coordinator (3a item 7).
4. ⏸ **aike:** delete `docs/role-scope-draft.md` now that it is merged? Its code-level tables per role exist only there.
5. ⏸ **aike:** parked intent form (memory note); needs a change to PRE-2. Live sign-in per role; seed sections; RETEST comments in `practicum-dev` (open since 2026-12-02).
6. On the laptop, once: `Copy-Item .claude\user-commands\startup.md $HOME\.claude\commands\`. The `/startup` text still says "out of 49"; the count is now 55.

## 4. Decisions not yet in CLAUDE.md (each needs aike's OK to move there)
- DUR-24 (aike, 2026-12-07): only Completed counts as finished; Not completed and Withdrawn get a new record (retake).
- (Claude, 2026-12-07) A finished student who signs in during a new term is shown their latest Completed record instead of getting a new one. Otherwise their first visit would undo DUR-24.
- CLAUDE.md section 1 (roles) should point to system-definition 3a and mention the coordinator's read-only Partner companies page, the adviser's Forms page and the supervisor's announcements.
- Proposed rules in lessons-learned: read system-definition 3 and 3a before proposing anything about a role; never assert a `Table` header is visible in e2e; two saves in one e2e test need different `?ok=` messages, and synthetic names must be stored the way the server stores them (2026-12-07); the older 2026-11-30 ones.
- Working rule from aike (memory): ask design questions one at a time.

## 5. Traps
- Unverified: a finished student logging time or uploading into their old Completed record. Nothing blocks it; no test covers it.
- Unverified: the coordinator's Send for adviser forms (no browser test). The full e2e suite was not rerun this session (last full run 2026-11-30, 270/271).
- There is still **no database backup on the PC** (`npm run backup` failed on 2026-12-07 during a Supabase outage, cause unverified). Run it before any migration.
- `terms.spec.ts` marks a demo student's placement Completed for the run and puts it back in afterAll. If a run is killed midway, check `placement.status` for the current term.
- **Every e2e run changes the live site's data** (`practicum-dev`); never run e2e during a demo. Full suite about 41 min; run in the background.
- `test-results/` can't be read by the tools; `audit_log` refuses deletes, so test runs leave rows.
- On Windows a stopped background `npm start` keeps port 3000. Check and stop the PID before `npm run build`.
- The e2e password is in `docs/status/system-facts.md`; set it in the shell for one run only. Supabase client is untyped: take column names from `mapX` in `lib/db.ts`.

## 6. State (2026-12-07)
Branch `feature/coordinator` at `859865f`, level with GitHub before this session's commit. Commit: `lib/term-placements.ts`, `lib/practicum.ts`, `app/coordinator/actions.ts`, tests (`term-placements.test.ts`, `terms.spec.ts`, `settings.spec.ts`), plan, change note, definition, roadmap, status docs, lessons learned, handoff. Left out: `test-results/`. Checks on this tree: build OK, lint 0 errors, `npm test` 87/87, e2e as in section 2.

## 7. Branches and deploys (expected after aike's push)
| Branch | Where | Commit | Role |
|---|---|---|---|
| `feature/coordinator` | GitHub | package 8 part 2 commit on top of `859865f` | Vercel deploys it (app change: term switch skips finished students; no migration). |
| `main` | GitHub | `e0ba83d` | Initial commit only; kept. |
| `feature/coordinator` | this PC | same commit | Working branch, checked out. |
| `uat/coordinator-partners`, `uat/day2`, `claude/jarvis-improve-2026-11-10`, `fix/legion` | this PC only | old | Contained in `feature/coordinator`; not used. Deleting needs aike's OK. |
