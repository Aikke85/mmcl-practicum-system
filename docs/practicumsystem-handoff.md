# Handoff (snapshot: 2026-12-11 morning, overnight: every role walked to the admin baseline, validation and UI fixes, 5 UI proposals)

## 0. Check first: this file is a snapshot, GitHub is the current state
The SessionStart hook (`.claude/hooks/github-state.sh`) prints this at startup; if it didn't, run:
1. `git fetch --prune`
2. `git for-each-ref refs/remotes/origin --format="%(refname:short) %(objectname:short) %(committerdate:short) %(subject)"`
3. `git log --oneline -5 origin/feature/coordinator` → what Vercel deploys.
4. `git status -sb` and `git branch --show-current`
Compare with section 7. If they differ, GitHub wins: tell aike what differs, then update section 7.

## 1. Task
Roadmap package 10, **Defense walkthrough** (PLT-4), ⚠️. Every role is now walked to the admin baseline: normal path, refusals with the browser checks removed, and forged ids from another program. Left for PLT-4: F12, F13, the final script, dry run 2 on the live site, a real phone. Scoreboard: **56/57 done, 1 partly (PLT-4)**; all Must done.

## 2. Done (overnight 2026-12-10 → 12-11, aike's free rein until Fri 06:00)
- **Read first: `docs/changes/2026-12-11-overnight-report.md`**. It holds the three deliverables: what was tested, a fix table with reason and before/after, the 5 UI proposals, and the assessment against the goal.
- Student walk S1–S6 (`1680224`); coordinator walk C1–C9 (`e99f48c`). Last commit: the server checks for the adviser, supervisor and OSPGE (21 gaps) and admin across programs (`2026-12-11-adviser-supervisor-ospge-sweep.md`).
- UI, also in the last commit:
  - field borders 3.73:1;
  - labels 14 px, hints 13 px;
  - banners with a left bar;
  - phone tab labels 12 px, with "SIP" and "Announce" short labels (0 cut-off labels at 360 px, all 6 roles).
- 5 UI proposals: `docs/design/2026-12-11-ui-proposals.md` and `.html` (recommended: 1 "Seal, Refined").
- Checks: build OK, lint 0 errors, `npm test` 140/140; full e2e 301/301 after the coordinator fixes; adviser, supervisor and OSPGE specs 100/100 after theirs; role-gaps, a11y and students-monitoring after the UI changes (result in section 6). Cleanup: 49 users, counter 2026 = 25.

## 3. Next, in order
1. ⏸ **aike:** read the overnight report. Pick a UI direction; it needs a requirement ID and a plan before building.
2. ⏸ **aike:** check the Vercel deployment of tonight's pushes.
3. **Final defense script** (`docs/defense/demo-walkthrough.md`), then dry run 2 on the live site and on a **real phone**. These are what PLT-4's "Done means" requires.
4. ⏸ **aike:**
   - F12 live timing, F13 texts;
   - the OSPGE observations: Active MOA with no dates, H-4 pending; renewal as a new row; ratings for all terms;
   - upload the 7 missing blank forms;
   - the two supervisor observations.

## 4. Decisions not yet in CLAUDE.md (each needs aike's OK to move there)
- (aike, 2026-12-09) In every test Claude signs in to the demo/test accounts itself and announces each sign-in (role, email, host).
- (aike, 2026-12-09/10) Route `loading.tsx` removed per portal when it freezes same-page actions.
- (aike, 2026-12-09) Walkthrough specs may read the demo password from `scripts/demo-password.mjs` into `E2E_PASSWORD` for one run against localhost.
- (aike, 2026-12-08/09) One question at a time. Tests may notify demo users only with aike's OK, and are cleaned up by SQL right after.
- (overnight 2026-12-11) Each server limit matches its box's `maxLength`, so no input that was allowed before is refused now. Half competency levels (0.5 steps) stay valid.
- Older, still open: the synthetic Intent Form sample; BSIT/BSCS hours unset (T-1b); add `demo-data` and `cleanup-test-data` to CLAUDE.md section 10.

## 5. Traps
- **The demo password is in the chat log** (2026-12-10). aike may change it. Never put it into anything a tool runs or prints.
- The live site and the dev DB are the same database:
  - check `notification` by `created_at` after any test;
  - issuing a letter moves `endorsement_counter`, so put it back to 25.
- The adviser, supervisor and OSPGE "before" column comes from reading the code. There was no before-fix browser run.
- Phone checks used a 360 px browser viewport, not a touch device.
- `npx tsc --noEmit` fails on `tests/demo-data.test.ts` lines 140 and 142 (old). The build does not check tests.
- Edits made with scripts must keep each file's line endings.
- `tests/e2e/f12-timing.spec.ts` was deleted by mistake in cleanup and restored from the 2026-12-08 transcript; the restored copy was not run (lessons-learned 2026-12-11).

## 6. State (2026-12-11)
Branch `feature/coordinator`; GitHub = local after the last overnight push (see `git log`). The temporary walk specs and scripts are deleted. Left out, untracked: `tests/e2e/f12-timing.spec.ts` (for F12), `test-results/`, `.playwright-mcp/`. Last e2e (role-gaps, a11y, students-monitoring on the final build): 158/159; the one failure (a11y "adviser menu: every link is checked", a 30 s page-load timeout) passed on re-run, cause unverified.

## 7. Branches and deploys
| Branch | Where | Commit | Role |
|---|---|---|---|
| `feature/coordinator` | GitHub and this PC | the last overnight commit | Vercel deploys it. |
| `main` | GitHub | `e0ba83d` | Initial commit only; kept. |
| `uat/coordinator-partners`, `uat/day2`, `claude/jarvis-improve-2026-11-10`, `fix/legion` | this PC only | old | Contained in `feature/coordinator`; deleting needs aike's OK. |
