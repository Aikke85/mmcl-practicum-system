# Handoff (snapshot: 2026-12-09, coordinator and adviser walkthroughs finished; next: Company Supervisor walkthrough)

## 0. Check first: this file is a snapshot, GitHub is the current state
The SessionStart hook (`.claude/hooks/github-state.sh`) prints this at startup; if it didn't, run:
1. `git fetch --prune`
2. `git for-each-ref refs/remotes/origin --format="%(refname:short) %(objectname:short) %(committerdate:short) %(subject)"`
3. `git log --oneline -5 origin/feature/coordinator` → what Vercel deploys.
4. `git status -sb` and `git branch --show-current`
Compare with section 7. If they differ, GitHub wins: tell aike what differs, then update section 7.

## 1. Task
Roadmap package 10, **Defense walkthrough** (PLT-4), ⚠️: one role at a time. Student ✅, Practicum Coordinator ✅, Practicum Adviser ✅ (2026-12-09); **next role: Company Supervisor** (`hte`). Scoreboard: **56/57 done, 1 partly (PLT-4)**; all Must done.

## 2. Done (2026-12-09, two sessions in parallel in this folder)
- **Coordinator** (record: `docs/changes/2026-12-09-coordinator-walkthrough.md`), pushed: `4008aa2` removed `app/coordinator/loading.tsx` and `app/coordinator/students/[id]/loading.tsx` (second "Save placement" froze on "Saving…"); `0d6b311` the 3 stale e2e tests seed their own data; `4fe0e53` `lifecycle.spec.ts` puts `endorsement_counter` back; `8cf91fc` report, lessons learned, cleanup. Every same-page action twice in a row and all 16 menu pages checked on a production build. Test student 2099-9903 deleted after a backup, plus the adviser's "assigned to you" notice it caused (missed by the script); counter 2026 = 25.
- **Adviser** (record: `docs/changes/2026-12-09-adviser-walkthrough.md`), `b89e56a` (not pushed yet): A1 `app/faculty/loading.tsx` removed (same freeze); A2 dashboard "to review" now uses `adviserCanReview` (`lib/journal-review.ts`); A3 not-found is a real 404. Test student 2099-9904 deleted on aike's OK (backup, script, 3 proof files).
- Trap seen: notices that name no student (e.g. "N students were assigned to you") escape `cleanup-test-data`; check staff notifications by time after a walkthrough.
- e2e run this session: `grade-sheet` + `access` 52/52, `lifecycle` 11/11 (counter before = after = 25), temporary walkthrough specs (coordinator 2/2, adviser 2/2).
- Checks on this tree (2026-12-09, after `b89e56a`): `npm run build` OK, `npm run lint` 0 errors (1 old warning), `npm test` 122/122.

## 3. Next, in order
1. **Company Supervisor walkthrough** (role `hte`, `app/hte/`), same method: production build, temporary untracked spec with `signIn` and `E2E_PASSWORD` read from `scripts/demo-password.mjs` for one shell run, throwaway student 2099-99xx "(test)", each action twice in a row, cleanup at the end. Lead: `app/hte/loading.tsx` very likely freezes the same way (ask aike before removing). Poll with `page.evaluate`, not `waitForFunction` (CSP, lessons-learned 2026-12-09).
2. Then OSPGE staff and admin walkthroughs (they use the coordinator shell, already without `loading.tsx`); `app/messages/loading.tsx` and `app/faq/loading.tsx` remain.
3. ⏸ **aike:** announcement and form Send tests for coordinator and adviser (they notify demo users); placeholder trade-off (no grey placeholder between pages in student, coordinator and adviser portals); F12 live timing; F13 texts.
4. Final script and dry run 2 on the live site and a **real phone** (PLT-4 Done means).

## 4. Decisions not yet in CLAUDE.md (each needs aike's OK to move there)
- (aike, 2026-12-09) Route `loading.tsx` removed per portal when it freezes same-page actions (student, coordinator, adviser so far), accepting no placeholder between pages.
- (aike, 2026-12-09) Walkthrough specs may read the demo password from `scripts/demo-password.mjs` into `E2E_PASSWORD` for one run against localhost.
- (aike, 2026-12-08/09) One question at a time; adviser Forms page empty in the demo; tests that notify demo users only with aike's OK, cleaned up by SQL right after.
- Older, still open: synthetic Intent Form sample; BSIT/BSCS hours unset (T-1b); add `demo-data` and `cleanup-test-data` to CLAUDE.md section 10; lessons-learned rules 2026-11-30 to 12-09.

## 5. Traps
- Live site and dev DB are the same. After a full e2e run, check `endorsement_counter` 2026 = 25 (`lifecycle` now resets it; unverified in a full run).
- Two sessions can share this folder and port 3000: agree on who owns the server, the handoff and which files before building or committing.
- PowerShell here has script execution disabled: use `npm.cmd`, and `git commit -F <file>` for multi-line messages.
- `npx tsc --noEmit` fails on `tests/demo-data.test.ts` lines 140, 142 (`'gabriel' is possibly 'undefined'`), old since `6bce845`; the build does not check tests.
- Unverified: a full e2e run after these fixes; supervisor, OSPGE, admin repeated actions; a real touch phone; Vercel deployment of `8cf91fc` (aike checks).
- On Windows a stopped `npm start` can keep port 3000: check before `npm run build`.

## 6. State (2026-12-09)
Branch `feature/coordinator`. GitHub `8cf91fc`; local adds `b89e56a` (adviser) and this handoff commit. Uncommitted and left out: `tests/e2e/walkthrough-coordinator.spec.ts`, `tests/e2e/walkthrough-adviser.spec.ts`, `tests/e2e/f12-timing.spec.ts` (all temporary), `test-results/`, `.playwright-mcp/`. Checks as in section 2.

## 7. Branches and deploys (expected after aike's push)
| Branch | Where | Commit | Role |
|---|---|---|---|
| `feature/coordinator` | GitHub | this handoff commit on top of `b89e56a` | Vercel deploys it (adviser fix A1–A3 goes live with it). |
| `main` | GitHub | `e0ba83d` | Initial commit only; kept. |
| `feature/coordinator` | this PC | same commit | Working branch, checked out. |
| `uat/coordinator-partners`, `uat/day2`, `claude/jarvis-improve-2026-11-10`, `fix/legion` | this PC only | old | Contained in `feature/coordinator`; deleting needs aike's OK. |
