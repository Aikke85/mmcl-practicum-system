# Handoff (snapshot: 2026-12-10, day: Company Supervisor walked by hand, H1–H4 fixed and pushed; next: OSPGE staff)

## 0. Check first: this file is a snapshot, GitHub is the current state
The SessionStart hook (`.claude/hooks/github-state.sh`) prints this at startup; if it didn't, run:
1. `git fetch --prune`
2. `git for-each-ref refs/remotes/origin --format="%(refname:short) %(objectname:short) %(committerdate:short) %(subject)"`
3. `git log --oneline -5 origin/feature/coordinator` → what Vercel deploys.
4. `git status -sb` and `git branch --show-current`
Compare with section 7. If they differ, GitHub wins: tell aike what differs, then update section 7.

## 1. Task
Roadmap package 10, **Defense walkthrough** (PLT-4), ⚠️: one role at a time. Student ✅, Practicum Coordinator ✅ (2026-12-09), Practicum Adviser ✅ and Company Supervisor ✅ by hand (2026-12-10); next OSPGE staff, then admin. Scoreboard: **56/57 done, 1 partly (PLT-4)**; all Must done.

## 2. Done (day 2026-12-10, on aike's go "continue the test and fix with the company supervisor")
- **Supervisor hand walk** (record `docs/changes/2026-12-10-supervisor-hand-walk.md`, commit `7466e8a`, pushed): 8 functions, throwaway student 2099-9909 placed with Ana Reyes. Findings fixed (aike approved removing the loading file and sending notices to demo accounts) and re-tested by hand on a rebuilt production build:
  - H1 `app/hte/loading.tsx` removed (second action in a row and "Mark all read" froze); `tests/hte-no-route-loading.test.ts`.
  - H2 the student's rejected-journal notice names the week.
  - H3 acceptance notice names the company ("NorthPeak … confirmed your acceptance"); acceptance and evaluation notices link the adviser and coordinator/admin to the student.
  - H4 attendance date picker stops at today.
- E2E updated: `acceptance.spec.ts` deletes notices by the new titles; DUR-7 in `review-proofs.spec.ts` checks the picker limit, then removes it to reach the server refusal.
- Cleanup: backup, `cleanup-test-data --apply` (dry run 0), 6 linkless walk notices to demo staff deleted by id, announcement deleted; counter 2026 = 25, 50 users, Ana 6 unread as before.
- Checks on this tree: build OK, lint 0 errors (1 old warning), `npm test` 124/124; e2e acceptance + review-proofs + role-gaps + access + forms + lifecycle 68/69 (the failure was DUR-7, stale after H4, fixed), `review-proofs` re-run 3/3.

## 3. Next, in order
1. **OSPGE staff walkthrough** (role `ospge`: companies, MOAs, postings in the coordinator shell). Same 8-step method as `docs/changes/2026-12-10-supervisor-hand-walk.md`: production build on port 3000, throwaway data added to `scripts/cleanup-test-data.mjs`, Claude signs in and announces it, one function at a time (normal path, then refusals), findings O1, O2…, fix and re-test, related e2e, record, cleanup, commit and push on aike's OK.
2. Admin walkthrough (Settings, staff accounts); `app/messages/loading.tsx` and `app/faq/loading.tsx` remain.
3. ⏸ **aike:** upload the 7 missing blank forms and adviser forms (Settings) before the defense; F12 live timing; F13 texts; Checklist "Send" test; decide on the two supervisor observations (old "was rejected" notice stays after Undo; forged action lands on the 404 page).
4. Final script and dry run 2 on the live site and a **real phone** (PLT-4 Done means).

## 4. Decisions not yet in CLAUDE.md (each needs aike's OK to move there)
- (aike, 2026-12-09) In every test Claude signs in to the demo/test accounts itself and announces each sign-in (role, email, host).
- (aike, 2026-12-09/10) Route `loading.tsx` removed per portal when it freezes same-page actions (student, coordinator, adviser, supervisor so far).
- (aike, 2026-12-09) Walkthrough specs may read the demo password from `scripts/demo-password.mjs` into `E2E_PASSWORD` for one run against localhost.
- (aike, 2026-12-08/09) One question at a time; tests that notify demo users only with aike's OK, cleaned up by SQL right after.
- Older, still open: synthetic Intent Form sample; BSIT/BSCS hours unset (T-1b); add `demo-data` and `cleanup-test-data` to CLAUDE.md section 10.

## 5. Traps
- Live site and dev DB are the same. Notices with no link and no test account escape `cleanup-test-data` (6 did this walk): check `notification` by `created_at`. Visit proof files stay in the `documents` bucket. Issuing a letter moves `endorsement_counter`: put it back to 25.
- Never type the demo password into a Bash command: this session did (`E2E_PASSWORD='…'` inline), so it is in the chat log. Read it from `scripts/demo-password.mjs` in the shell instead.
- Browser pane: `confirm()` answers Cancel (override per page for Yes paths); no file picker; `preview_start` may look in the wrong folder (start `npm start` in the background instead).
- Edits made with scripts must keep CRLF line endings.
- `npx tsc --noEmit` fails on `tests/demo-data.test.ts` lines 140, 142 (old); the build does not check tests. The cleanup script's "Kept: Gian's grade P" line is stale.
- Unverified: a full e2e run after `7466e8a` (only the six related specs ran); a real touch phone; the Vercel deployment of `7466e8a` (aike checks).

## 6. State (2026-12-10)
Branch `feature/coordinator`, GitHub = local (`7466e8a` plus this handoff commit). Left out, uncommitted: `tests/e2e/walkthrough-coordinator.spec.ts`, `tests/e2e/f12-timing.spec.ts` (temporary), `test-results/`, `.playwright-mcp/`.

## 7. Branches and deploys
| Branch | Where | Commit | Role |
|---|---|---|---|
| `feature/coordinator` | GitHub and this PC | this handoff commit (on `7466e8a`) | Vercel deploys it. |
| `main` | GitHub | `e0ba83d` | Initial commit only; kept. |
| `uat/coordinator-partners`, `uat/day2`, `claude/jarvis-improve-2026-11-10`, `fix/legion` | this PC only | old | Contained in `feature/coordinator`; deleting needs aike's OK. |
