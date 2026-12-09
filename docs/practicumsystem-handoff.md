# Handoff (snapshot: 2026-12-09, student walkthrough finished; next: Practicum Coordinator walkthrough)

## 0. Check first: this file is a snapshot, GitHub is the current state
The SessionStart hook (`.claude/hooks/github-state.sh`) prints this at startup; if it didn't, run:
1. `git fetch --prune`
2. `git for-each-ref refs/remotes/origin --format="%(refname:short) %(objectname:short) %(committerdate:short) %(subject)"`
3. `git log --oneline -5 origin/feature/coordinator` → what Vercel deploys.
4. `git status -sb` and `git branch --show-current`
Compare with section 7. If they differ, GitHub wins: tell aike what differs, then update section 7.

## 1. Task
Roadmap package 10, **Defense walkthrough** (PLT-4), ⚠️: aike walks each role's functions one at a time. Student ✅ (phone left for dry run 2); **next role: Practicum Coordinator**. Scoreboard: **56/57 done, 1 partly (PLT-4)**; all Must done.

## 2. Done (2026-12-08 and 12-09, student walkthrough; full record in `docs/changes/2026-12-08-student-walkthrough.md`)
- Student findings fixed and pushed: `cff9f0c` (skill levels "between X and Y"), `7ecaa0a` (endorsement form keeps the chosen company), `d292e0c` (removed `app/student/loading.tsx`, which froze same-page action refreshes), `be8320d` (report).
- 2026-12-09 remaining checks, `9547e64` (pushed): full e2e 300 passed / 3 failed (stale coordinator test data, not student code); two requests and two withdrawals in a row OK (local and live); server refuses a grade while documents are missing; a coordinator announcement reaches the student (test announcement and its 5 notifications deleted right after); live site serves `be8320d` (checked from its HTML).
- Cleanup: throwaway students 2099-9901 and 2099-9902 deleted (script + SQL), backup `../backups/2026-12-09`, letter counter back to 25.
- Checks on this tree (2026-12-09): `npm run build` OK, `npm run lint` 0 errors (1 old warning), `npm test` 117/117.

## 3. Next, in order
1. **Practicum Coordinator walkthrough** (role `coordinator`, `app/coordinator/`), one function at a time, same method as the student one (production build, temporary untracked e2e spec with the `signIn` helper for sign-ins, synthetic throwaway records 2099-99xx `@live.mcl.edu.ph` named "(test)", cleanup at the end). Check these leads first:
   a. `app/coordinator/loading.tsx` likely freezes same-page action refreshes like student finding 3: test each action twice in a row and "Mark all read". Removing it costs the grey placeholder: ask aike first.
   b. Fix the 3 failing e2e tests so they set up their own data (do not put data back in the demo): `grade-sheet.spec.ts` "saving one changed grade…" and "a forged grade for a locked student…" (expect Gian to have a grade, removed in F3); `access.spec.ts` "a coordinator can't tick a document step (bug B1)" (hardcoded placement `2aad5b7d-…`, gone).
   c. A letter test in `lifecycle`, `pre-practicum` or `proposal-proofs` issues END-2026-NNNN and leaves `endorsement_counter` 2026 raised: find it and make it put the counter back.
   Done means: every coordinator function checked or listed as not tested; `docs/changes/2026-12-xx-coordinator-walkthrough.md`; build, lint, test pass; short report to aike.
2. Then adviser, company supervisor, OSPGE staff, admin walkthroughs (each likely has the same `loading.tsx` issue).
3. ⏸ **aike:** finding 3 trade-off (no placeholder between student pages, about 3.5 s; keep, or a loading sign on menu links); F12 live timing (`tests/e2e/f12-timing.spec.ts`, untracked); F13 texts.
4. Final script and dry run 2 on the live site and a **real phone** (PLT-4 Done means), after the light reset (walkthrough "After the dry run").

## 4. Decisions not yet in CLAUDE.md (each needs aike's OK to move there)
- (aike, 2026-12-08) Ask aike one question at a time, developer to client (in memory).
- (aike, 2026-12-08) Adviser Forms page stays empty in the demo; demo letters use END-<year>-NNNN in issue order.
- (2026-12-09) Walkthrough tests that notify demo users (announcements) only with aike's OK, and cleaned up by SQL right after.
- Older, still open: synthetic Intent Form sample; BSIT/BSCS hours unset (T-1b); add `demo-data` and `cleanup-test-data` to CLAUDE.md section 10; lessons-learned rules 2026-11-30 to 12-09.

## 5. Traps
- Live site and dev DB are the same. After a full e2e run, check `endorsement_counter` 2026 = 25 (lessons-learned 2026-12-09).
- The auto-mode check refuses typing the demo password through the Playwright MCP; use a temporary e2e spec with `E2E_PASSWORD` set for one shell run.
- Sub-sessions started over Remote Control cannot start sessions; start the next one from the desktop app.
- Unverified: other roles' repeated actions (likely frozen by their `loading.tsx`); a real touch phone; the demo-data script's apply/remove paths for announcements and letter numbering.
- On Windows a stopped `npm start` can keep port 3000: check before `npm run build`.

## 6. State (2026-12-09)
Branch `feature/coordinator`, `9547e64` on GitHub, plus this handoff commit (not pushed yet). Uncommitted and left out: `tests/e2e/f12-timing.spec.ts` (temporary), `test-results/`, `.playwright-mcp/`. Checks as in section 2.

## 7. Branches and deploys (expected after aike's push)
| Branch | Where | Commit | Role |
|---|---|---|---|
| `feature/coordinator` | GitHub | this handoff commit on top of `9547e64` | Vercel deploys it (docs only; no app change). |
| `main` | GitHub | `e0ba83d` | Initial commit only; kept. |
| `feature/coordinator` | this PC | same commit | Working branch, checked out. |
| `uat/coordinator-partners`, `uat/day2`, `claude/jarvis-improve-2026-11-10`, `fix/legion` | this PC only | old | Contained in `feature/coordinator`; deleting needs aike's OK. |
