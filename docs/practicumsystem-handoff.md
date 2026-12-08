# Handoff (snapshot: 2026-12-08, package 9 defense demo data (PLT-3) and grouped map pins)

## 0. Check first: this file is a snapshot, GitHub is the current state
The SessionStart hook (`.claude/hooks/github-state.sh`) prints this at startup; if it didn't, run:
1. `git fetch --prune`
2. `git for-each-ref refs/remotes/origin --format="%(refname:short) %(objectname:short) %(committerdate:short) %(subject)"`
3. `git log --oneline -5 origin/feature/coordinator` → what Vercel deploys.
4. `git status -sb` and `git branch --show-current`
Compare with section 7. If they differ, GitHub wins: tell aike what differs, then update section 7.

## 1. Task
Every defense roadmap package is ✅, including package 9 (PLT-3, added by aike 2026-12-08). Scoreboard: **56/56 Must done**. The assessment layer (ASM-1 to ASM-4) and DUR-12 are "Later" in the roadmap.

## 2. Done
- 2026-12-08, package 9 (this session; one commit "feat: package 9 defense demo data and grouped map pins"; note `docs/changes/2026-12-08-demo-data.md`):
  - `npm run demo-data` (`scripts/demo-data.mjs`, plan `scripts/demo-data-plan.mjs`): dry run, `--apply`, `--remove`. Applied to `practicum-dev`: 37 accounts, 25 placements (6 pre, 11 during, 5 finished, 3 past term), 6 companies, 1,461 time records, 115 encrypted documents. Second apply refused; remove returned the backup's counts; applied again (with varied comments).
  - Map: close pins become one group badge that zooms in on tap (`groupClosePins`, aike's choice), after the full run found two overlapping pins (axe target-size).
  - Checks: full e2e on the populated data 297/301 + the other 4 passed on rerun (cause: a timed-out map test had cleared Gian's adviser; lessons-learned 2026-12-08); `map.spec.ts` 9/9; axe on every map page 8/8; walkthrough of 8 accounts' menu pages; `npm run build` OK, `npm run lint` 0 errors (1 old warning), `npm test` 103/103 (final tree).
- 2026-12-08 (`56f87b8`): full e2e rerun after package 8, 300/300.

## 3. Next, in order
1. ⏸ **aike:** what comes next now that every package is done: DUR-12, the assessment layer (ASM-1 to ASM-4), or defense preparation.
2. ⏸ **aike:** three app texts seen in the walkthrough (not changed): a finished student sees "Your coordinator will encode your final grade" next to "Final grade: P"; a BSIT student sees "Every step is done" while 23 of 24 is shown; "Log a day" is offered on a Completed record.
3. ⏸ **aike:** check my call that a finished student who signs in sees their latest Completed record (section 4); confirmed working on the demo data's past-term students.
4. ⏸ **aike:** define "stuck" for the coordinator (3a item 7); delete `docs/role-scope-draft.md`?; parked intent form (memory note).
5. `.claude/user-commands/startup.md` line 31 still says "out of 49"; the count is 56. Fix it, then copy it to `$HOME\.claude\commands\` on the PC and once on the laptop.

## 4. Decisions not yet in CLAUDE.md (each needs aike's OK to move there)
- DUR-24 (aike, 2026-12-07): only Completed counts as finished; Not completed and Withdrawn get a new record.
- (Claude, 2026-12-07) A finished student who signs in during a new term is shown their latest Completed record instead of getting a new one.
- (aike, 2026-12-08) Map pins that would overlap are grouped into one badge that zooms in on tap; real partner companies will be close together too.
- Proposed rules in lessons-learned (2026-11-30, 2026-12-07, 2026-12-08), incl.: e2e tests that change seed data restore it in `afterEach`, not in a `finally`; check map and list layouts on the demo data, not only the seed.
- CLAUDE.md section 1 (roles) should point to system-definition 3a and mention the coordinator's read-only Partner companies page, the adviser's Forms page and the supervisor's announcements.

## 5. Traps
- **The live site now shows the demo data** (37 accounts, same password as the seed). Remove with `npm run demo-data -- --remove` (after `npm run backup`); never during a demo or an e2e run.
- After any e2e test that writes data times out, compare the seed placements with the day's backup (`../backups/<date>/tables/placement.json`) before the next run.
- Unverified: the group badge's popup at the closest zoom (companies at the same spot); group badges on a real touch phone; print preview of the SIP report by eye; a finished student logging time into their Completed record.
- **Every e2e run changes the live site's data**; a full run now takes ~49 min.
- On Windows a stopped background `npm start` keeps port 3000: check and stop the PID before `npm run build`.
- The e2e password: set `E2E_PASSWORD` in the shell for one run only (it is exported by `scripts/demo-password.mjs`). Supabase client is untyped: take column names from `mapX` in `lib/db.ts`.

## 6. State (2026-12-08)
Branch `feature/coordinator`, level with GitHub at `56f87b8` before this session's commit. Commit: the demo-data scripts and test, the map grouping (code and tests), the package 9 plan, docs. Left out: `test-results/`. Checks on this tree as in section 2.

## 7. Branches and deploys (expected after aike's push)
| Branch | Where | Commit | Role |
|---|---|---|---|
| `feature/coordinator` | GitHub | this session's commit on top of `56f87b8` | Vercel deploys it (map code change; no migration). |
| `main` | GitHub | `e0ba83d` | Initial commit only; kept. |
| `feature/coordinator` | this PC | same commit | Working branch, checked out. |
| `uat/coordinator-partners`, `uat/day2`, `claude/jarvis-improve-2026-11-10`, `fix/legion` | this PC only | old | Contained in `feature/coordinator`; not used. Deleting needs aike's OK. |
