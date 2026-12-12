# Handoff (snapshot: 2026-12-13, Student walkthrough with aike: Home refined, phases in order, four statuses, blue for actions)

## 0. Check first: this file is a snapshot, GitHub is the current state
The SessionStart hook (`.claude/hooks/github-state.sh`) prints this at startup; if it didn't, run:
1. `git fetch --prune`
2. `git for-each-ref refs/remotes/origin --format="%(refname:short) %(objectname:short) %(committerdate:short) %(subject)"`
3. `git log --oneline -5 origin/feature/coordinator` → what Vercel deploys.
4. `git status -sb` and `git branch --show-current`
Compare with section 7. If they differ, GitHub wins: tell aike what differs, then update section 7.

## 1. Task
Roadmap package 10, **Defense walkthrough** (PLT-4), ⚠️. Now: the live **Student walkthrough with aike**, one function at a time, verdict Good / Refine / Delete, recorded in `docs/defense/2026-12-12-student-verdicts.md`. Scoreboard unchanged: **56/57 done, 1 partly (PLT-4)**; all Must done.

## 2. Done (2026-12-12 and 12-13)
- **Function 2, Home** (`e63389d`, pushed, checked live): notes a–g built. Phases run in order (waterfall, aike) behind each program's Phase lock (`lib/phases.ts`, `tests/phases.test.ts`); notices moved to the bell pop-up and `/student/updates`; one button; clearer hours texts. Demo data fixed on aike's OK (Gian finished pre-practicum via the UI; Carlo back to pending; 3 students' hours null → 480; 9 duplicate notices removed). Note: `docs/changes/2026-12-12-student-home-waterfall.md`.
- **Statuses and colour** (`5ebe970`, pushed, checked live): student steps show To submit, For review, For revision (remark under it), Completed. New `action` blue #1F5BB0 for buttons and links in every role; red only for the logo, errors, rejections, danger buttons, Log out; amber for what a student must fix. Note: `docs/changes/2026-12-13-statuses-and-action-blue.md`; style guide updated.
- Checks (2026-12-13, this tree): build OK, lint 0 errors, `npm test` 147/147, e2e a11y + forms 156/156; 2026-12-12: e2e lifecycle 12/12 and 7 other specs 216/216.

## 3. Next, in order
1. **Resume the walkthrough at function 3, the Notifications bell** (aike signs in on the live site as Gian; Claude walks it, aike gives the verdict). Then functions 4–13.
2. Function 1 Sign in: Refine (title still "CCIS Practicum Information System", the texts under the boxes); agree wording with aike.
3. Then the final defense script, dry run 2 on the live site and a real phone (PLT-4 "Done means").
4. ⏸ **aike:** F12 live timing, F13 texts; BSIT and BSCS have no required hours in Settings; the 7 missing blank forms; the OSPGE and supervisor observations from 2026-12-11.

## 4. Decisions not yet in CLAUDE.md (each needs aike's OK to move there)
- (aike, 2026-12-12) Phases run in order: a student finishes every step of a phase before the next opens. From experience, not a school document, so it stays behind the per-program Phase lock.
- (aike, 2026-12-13) Blue #1F5BB0 for actions; red only for danger, errors and exits; amber for what a student must fix.
- (aike, 2026-12-09) In tests Claude signs in to demo accounts itself and announces each sign-in. On the live site aike signs in; Claude never types the password.
- (aike, 2026-12-08/09) One question at a time. Tests may notify demo users only with aike's OK, cleaned up right after.
- Older, still open: route `loading.tsx` removed when it freezes actions; server limits match `maxLength`; add `demo-data` and `cleanup-test-data` to CLAUDE.md section 10.

## 5. Traps
- **The demo password is in the chat log** (2026-12-10). Never put it into anything a tool runs or prints.
- The live site and the dev DB are the same database: check `notification` after any test; keep `endorsement_counter` 2026 at 25; 49 users.
- Staff pages still say "Returned"/"Rejected" in red; only the student's words changed. Unverified: the blue on a real phone.
- `npx tsc --noEmit` fails on `tests/demo-data.test.ts` lines 140 and 142 (old); the build does not check tests.
- Script edits must keep each file's line endings (many files are CRLF in Git).

## 6. State (2026-12-13)
Branch `feature/coordinator`; `5ebe970` is on GitHub and live. This handoff commit is local until aike's OK. Untracked, left out: `tests/e2e/f12-timing.spec.ts` (for F12), `test-results/`, `.playwright-mcp/`. No server running.

## 7. Branches and deploys
| Branch | Where | Commit | Role |
|---|---|---|---|
| `feature/coordinator` | GitHub and this PC | `5ebe970` + the handoff commit | Vercel deploys it. |
| `main` | GitHub | `e0ba83d` | Initial commit only; kept. |
| `uat/coordinator-partners`, `uat/day2`, `claude/jarvis-improve-2026-11-10`, `fix/legion` | this PC only | old | Contained in `feature/coordinator`; deleting needs aike's OK. |
