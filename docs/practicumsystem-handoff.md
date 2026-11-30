# Handoff (snapshot: 2026-11-30, package 7 part 1: every menu page at phone width (PLT-1 ✅), full e2e run, live database checked)

## 0. Check first: this file is a snapshot, GitHub is the current state
The SessionStart hook (`.claude/hooks/github-state.sh`) prints this at startup; if it didn't, run:
1. `git fetch --prune`
2. `git for-each-ref refs/remotes/origin --format="%(refname:short) %(objectname:short) %(committerdate:short) %(subject)"`
3. `git log --oneline -5 origin/feature/coordinator` → what Vercel deploys.
4. `git status -sb` and `git branch --show-current`
Compare with section 7. If they differ, GitHub wins: tell aike what differs, then update section 7.

## 1. Task
Defense roadmap package 7, **defense readiness**: PLT-1 ✅, PLT-2 ⚠️, full e2e suite ✅ (run), demo data ⏸. Plan: `docs/superpowers/plans/2026-11-30-defense-readiness.md` (Tasks 1-2 done, Task 3 half done). Scoreboard: **48/49 Must done**; only PLT-2 is left.

## 2. Done
- 2026-11-30 (earlier session): package 6, `715832a`.
- 2026-11-30 (this session), `db1c517` (pushed), change note `docs/changes/2026-11-30-defense-readiness.md`:
  - **PLT-1 ✅:** `a11y.spec.ts` covers every menu page of all 6 roles at 390 and 1440 px, plus a menu guard per role (seen failing) and a phone "More" menu test per role. Result: 143/143.
  - **Reports print bug fixed:** portrait A4 cut off 3 columns. That page now prints landscape; new test "report table fits the printed page" (failed, then passed).
  - **Full e2e suite in one run:** 270/271. One `networkidle` timeout in `access.spec.ts`, not reproduced (8/8 on rerun); see lessons-learned. The dev database was clean afterwards.
  - **Live database:** the Vercel site uses `practicum-dev` (aike); 13/13 migrations match the repo. Recorded in `system-facts.md`.
  - **Checks at handoff:** `npm run build` OK, lint 0 errors (1 old warning), `npm test` 77/77.

## 3. Next, in order
1. ⏸ **aike:** in the Vercel dashboard, confirm the production deployment is the latest commit and shows Ready. Send the live URL. Then load its `/login` (no sign-in, check the console), and aike signs in once. Then mark PLT-2 ✅ with the hash (plan Task 3, steps 3-5).
2. ⏸ **aike:** should `scripts/seed.mjs` (and `uat-data.mjs`) create sections? Open since 2026-11-27 (plan Task 4).
3. Plan Task 5: scoreboard to 49/49, roadmap package 7 ✅, finish the change note.
4. Optional, aike: delete the "RETEST …" comments in `practicum-dev`; they show on the printed Reports and Company ratings.
5. On the laptop, once: `Copy-Item .claude\user-commands\startup.md $HOME\.claude\commands\`.

## 4. Decisions not yet in CLAUDE.md (each needs aike's OK to move there)
- Migrations applied with the Supabase MCP get a server-stamped version; rename the repo file to it. Reason: `list_migrations` and the repo stay identical.
- Proposed rules (lessons-learned): "A new e2e spec is not done until it has run once; match demo names by prefix." "A `formAction` button cannot carry its own name/value." "Never wait on a bare `getByRole("alert")`." New: "A wide table in a scrolling box needs a print check."
- New fact (aike, 2026-11-30): live site, local development and e2e all use `practicum-dev`.

## 5. Traps
- **Every e2e run changes the live site's data.** The live site uses `practicum-dev`, so for example `terms.spec.ts` switches the current term for about 15 s. Never run e2e during a demo or while users are on it.
- Unverified: the Vercel deployment of `db1c517`. `access.spec.ts` may hang once on `networkidle` (cause unverified; rerun alone first).
- The full suite takes about 41 min (a11y alone 17 min). Run it in the background.
- `test-results/` cannot be read by the tools; debug with console output in the test. `audit_log` refuses deletes, so test runs leave rows.
- On Windows a stopped background `npm start` can keep port 3000. Check and stop the PID before `npm run build`.
- The e2e password is in `docs/status/features-by-role.md`; set it in the shell for one run only.
- Supabase client is untyped: take column names from `mapX` in `lib/db.ts` (for example `hte_company`, `internship_posting`, not `company`/`posting`).

## 6. State (2026-11-30, session close)
Branch `feature/coordinator` at `db1c517`, level with GitHub before the handoff commit. Handoff commit: this file, the scoreboard (48/49), the PLT-2 gap, the status README, features-by-role, and the change note. Left out: `test-results/`. Checks on this tree: build OK, lint 0 errors, `npm test` 77/77; e2e as in section 2.

## 7. Branches and deploys (expected after aike's push)
| Branch | Where | Commit | Role |
|---|---|---|---|
| `feature/coordinator` | GitHub | handoff commit on top of `db1c517` | Vercel deploys it; packages 1-6, package 7 part 1. |
| `main` | GitHub | `e0ba83d` | Initial commit only; kept. |
| `feature/coordinator` | this PC | same commit | Working branch, checked out. |
| `uat/coordinator-partners`, `uat/day2`, `claude/jarvis-improve-2026-11-10`, `fix/legion` | this PC only | old | Contained in `feature/coordinator`; not used. Deleting needs aike's OK. |
