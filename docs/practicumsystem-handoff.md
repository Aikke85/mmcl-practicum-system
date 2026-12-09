# Handoff (snapshot: 2026-12-10, overnight: coordinator e2e green, Practicum Adviser walked by hand and A4–A7 fixed; next: Company Supervisor)

## 0. Check first: this file is a snapshot, GitHub is the current state
The SessionStart hook (`.claude/hooks/github-state.sh`) prints this at startup; if it didn't, run:
1. `git fetch --prune`
2. `git for-each-ref refs/remotes/origin --format="%(refname:short) %(objectname:short) %(committerdate:short) %(subject)"`
3. `git log --oneline -5 origin/feature/coordinator` → what Vercel deploys.
4. `git status -sb` and `git branch --show-current`
Compare with section 7. If they differ, GitHub wins: tell aike what differs, then update section 7.

## 1. Task
Roadmap package 10, **Defense walkthrough** (PLT-4), ⚠️: one role at a time. Student ✅, Practicum Coordinator ✅ (2026-12-09), Practicum Adviser ✅ by hand (2026-12-10); next Company Supervisor (`hte`), then OSPGE and admin. Scoreboard: **56/57 done, 1 partly (PLT-4)**; all Must done.

## 2. Done (night 2026-12-09/10, aike's overnight permission to test, fix, commit and push)
- **Overnight report (tables):** `docs/changes/2026-12-10-overnight-report.md`.
- **Coordinator:** full e2e after the C-fixes `8abb7ea`: **301/301 passed** (51.7 min). It showed two specs leaving notices on demo accounts (map: "assigned" notices, the source of C4; grade sheet: C7 "grade removed"); both now delete their own (`760e59f`), re-run 17/17.
- **Adviser hand walk** (record `docs/changes/2026-12-10-adviser-hand-walk.md`, commit `a594213`): 10 functions, throwaway student 2099-9908; the journal chain student → supervisor → adviser walked for real. Findings fixed and re-tested on a rebuilt production build: A4 adviser told when the supervisor approves a week (not at submission), A5 student's acknowledged/returned notice names the week, A6 no future visit dates, A7 Word files in the proof picker.
- Cleanup: backup, `cleanup-test-data --apply` (dry run 0), 1 visit proof file removed, announcement deleted; counter 2026 = 25, 49 users.
- Checks on this tree: build OK, lint 0 errors (1 old warning), `npm test` 123/123, e2e `review-proofs` + `lifecycle` + `access` 57/57.

## 3. Next, in order
1. **Company Supervisor walkthrough** (role `hte`, `app/hte/`). Leads: `app/hte/loading.tsx` may freeze same-page actions (ask aike before removing); the supervisor's "rejected a weekly journal" notice doesn't name the week (like A5). Method (as in `docs/changes/2026-12-10-adviser-hand-walk.md`):
   1. Production build on port 3000 (preview `prod-local`); never `next dev` while building.
   2. Make a throwaway student (`2099test.…@live.mcl.edu.ph`, number 2099-99xx) placed with the demo supervisor; add its email to `scripts/cleanup-test-data.mjs`.
   3. Sign in yourself and announce each sign-in in bold (role, email, host); never write the password in chat or files.
   4. One function at a time from the supervisor menu: try the normal path, then the refusals (wrong input, future dates, wrong order). Record each finding as H1, H2… with what the user sees.
   5. Fix, rebuild, re-test the finding in the browser; run the related e2e specs, `npm run build`, `npm run lint`, `npm test`.
   6. Write `docs/changes/<date>-supervisor-hand-walk.md` (summary table, findings, re-test evidence, checks, cleanup).
   7. Clean up: `npm run backup`, `cleanup-test-data` (dry run, then `--apply`, dry run shows 0), delete notices to demo accounts by `created_at`, remove proof files from the `documents` bucket, put `endorsement_counter` back to 25.
   8. Commit on `feature/coordinator` and push only on aike's OK.
2. OSPGE staff and admin walkthroughs; `app/messages/loading.tsx` and `app/faq/loading.tsx` remain.
3. ⏸ **aike:** upload the 7 missing blank forms and adviser forms (Settings) before the defense; F12 live timing; F13 texts; Checklist "Send" test.
4. Final script and dry run 2 on the live site and a **real phone** (PLT-4 Done means).

## 4. Decisions not yet in CLAUDE.md (each needs aike's OK to move there)
- (aike, 2026-12-09) In every test Claude signs in to the demo/test accounts itself and announces each sign-in (role, email, host).
- (aike, 2026-12-09) Route `loading.tsx` removed per portal when it freezes same-page actions (student, coordinator, adviser so far).
- (aike, 2026-12-09) Walkthrough specs may read the demo password from `scripts/demo-password.mjs` into `E2E_PASSWORD` for one run against localhost.
- (aike, 2026-12-08/09) One question at a time; tests that notify demo users only with aike's OK, cleaned up by SQL right after.
- Claude's call overnight (review): journal notice timing A4 follows the working decision A3 (supervisor first); no rule changed.
- Older, still open: synthetic Intent Form sample; BSIT/BSCS hours unset (T-1b); add `demo-data` and `cleanup-test-data` to CLAUDE.md section 10.

## 5. Traps
- Live site and dev DB are the same. Notices that name no student escape `cleanup-test-data`: check `notification` by `created_at`. The script also leaves visit proof files in the `documents` bucket. Issuing a letter moves `endorsement_counter`: put it back to 25.
- Browser pane: `confirm()` answers Cancel (override per page for Yes paths); no file picker (build files in the page); sign out by clearing cookies, sign in by typing.
- Edits made with scripts must keep CRLF line endings (these files use CRLF).
- The cleanup script's "Kept: Gian's grade P" line is stale: Gian has no grade since the 2026-12-08 demo change.
- `npx tsc --noEmit` fails on `tests/demo-data.test.ts` lines 140, 142 (old); the build does not check tests.
- Unverified: a full e2e run after `a594213` (only the three related specs ran); a real touch phone; the Vercel deployment of the overnight pushes (aike checks).

## 6. State (2026-12-10)
Branch `feature/coordinator`, GitHub = local (`a594213` plus this handoff commit). Left out, uncommitted: `tests/e2e/walkthrough-coordinator.spec.ts`, `tests/e2e/f12-timing.spec.ts` (temporary), `test-results/`, `.playwright-mcp/`.

## 7. Branches and deploys
| Branch | Where | Commit | Role |
|---|---|---|---|
| `feature/coordinator` | GitHub and this PC | this handoff commit (on `a594213`) | Vercel deploys it. |
| `main` | GitHub | `e0ba83d` | Initial commit only; kept. |
| `uat/coordinator-partners`, `uat/day2`, `claude/jarvis-improve-2026-11-10`, `fix/legion` | this PC only | old | Contained in `feature/coordinator`; deleting needs aike's OK. |
