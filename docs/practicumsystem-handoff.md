# Handoff (snapshot: 2026-12-08, full e2e suite rerun after package 8: 300/300)

## 0. Check first: this file is a snapshot, GitHub is the current state
The SessionStart hook (`.claude/hooks/github-state.sh`) prints this at startup; if it didn't, run:
1. `git fetch --prune`
2. `git for-each-ref refs/remotes/origin --format="%(refname:short) %(objectname:short) %(committerdate:short) %(subject)"`
3. `git log --oneline -5 origin/feature/coordinator` → what Vercel deploys.
4. `git status -sb` and `git branch --show-current`
Compare with section 7. If they differ, GitHub wins: tell aike what differs, then update section 7.

## 1. Task
Every defense roadmap package is ✅. Package 7's demo data is ⏸ (no requirement ID, waits on aike). Scoreboard: **55/55 Must done** (unchanged). The assessment layer (ASM-1 to ASM-4) and DUR-12 are "Later" in the roadmap.

## 2. Done
- 2026-12-08, full e2e rerun (this session; docs-only commit "session close after the full e2e run"; note `docs/changes/2026-12-08-full-e2e-run.md`):
  - `npx playwright test`, all 24 spec files, production build of `f8ec099`: **300 passed, 0 failed, 0 flaky, 46.1 min**.
  - Afterwards no `UAT-TEST…`/`E2E…` value in any text column of any `public` table on `practicum-dev` (`audit_log` excluded).
  - Same tree: `npm run build` OK, `npm run lint` 0 errors (1 old warning), `npm test` 87/87.
  - Docs: roadmap package 7 row, status README "Last checked", system-facts Checks row, to-build A13 (was stale: said the 4.7 proofs were left).
- 2026-12-07 (`f8ec099`): the coordinator's 4.7 proofs (`coordinator-proofs.spec.ts` 7/7) and the SIP print fix.

## 3. Next, in order
1. ⏸ **aike:** what comes next now that the roadmap is done and proven: demo data (package 7, needs a requirement ID), DUR-12 or the assessment layer (ASM-1 to ASM-4), or defense preparation.
2. ⏸ **aike:** check my call that a finished student who signs in sees their latest Completed record (section 4).
3. ⏸ **aike:** define "stuck" for the coordinator (3a item 7); delete `docs/role-scope-draft.md`?; parked intent form (memory note; needs a change to PRE-2).
4. `.claude/user-commands/startup.md` still says "out of 49"; the count is 55. Fix it, then copy it to `$HOME\.claude\commands\` on the PC and once on the laptop.

## 4. Decisions not yet in CLAUDE.md (each needs aike's OK to move there)
- DUR-24 (aike, 2026-12-07): only Completed counts as finished; Not completed and Withdrawn get a new record.
- (Claude, 2026-12-07) A finished student who signs in during a new term is shown their latest Completed record instead of getting a new one.
- CLAUDE.md section 1 (roles) should point to system-definition 3a and mention the coordinator's read-only Partner companies page, the adviser's Forms page and the supervisor's announcements.
- Proposed rules in lessons-learned (2026-11-30 and 2026-12-07 entries), incl.: when fixing a layout bug in one table, search for the same pattern (`min-w-[` on a `<table>` with no `print:` class) and fix or test each.

## 5. Traps
- Unverified: a finished student logging time or uploading into their old Completed record. No test covers it.
- Unverified: the SIP and Reports print on real paper or in the browser's print preview; the tests measure the print layout in the browser engine only.
- **Every e2e run changes the live site's data** (`practicum-dev`); a full run takes ~46 min. Never during a demo.
- On Windows a stopped background `npm start` keeps port 3000: check and stop the PID before `npm run build`.
- The e2e password is in `docs/status/system-facts.md`; set it in the shell for one run only. Supabase client is untyped: take column names from `mapX` in `lib/db.ts`.

## 6. State (2026-12-08)
Branch `feature/coordinator`, level with GitHub at `f8ec099` before this session's commit. Commit: docs only (change note, roadmap, status README, system-facts, to-build, handoff). Left out: `test-results/`. Checks on this tree as in section 2.

## 7. Branches and deploys (expected after aike's push)
| Branch | Where | Commit | Role |
|---|---|---|---|
| `feature/coordinator` | GitHub | this session's commit on top of `f8ec099` | Vercel deploys it (docs only; no code or migration). |
| `main` | GitHub | `e0ba83d` | Initial commit only; kept. |
| `feature/coordinator` | this PC | same commit | Working branch, checked out. |
| `uat/coordinator-partners`, `uat/day2`, `claude/jarvis-improve-2026-11-10`, `fix/legion` | this PC only | old | Contained in `feature/coordinator`; not used. Deleting needs aike's OK. |
