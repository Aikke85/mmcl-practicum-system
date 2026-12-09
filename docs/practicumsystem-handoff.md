# Handoff (snapshot: 2026-12-09, Practicum Coordinator walked by hand and findings C1–C8 fixed; next: Company Supervisor)

## 0. Check first: this file is a snapshot, GitHub is the current state
The SessionStart hook (`.claude/hooks/github-state.sh`) prints this at startup; if it didn't, run:
1. `git fetch --prune`
2. `git for-each-ref refs/remotes/origin --format="%(refname:short) %(objectname:short) %(committerdate:short) %(subject)"`
3. `git log --oneline -5 origin/feature/coordinator` → what Vercel deploys.
4. `git status -sb` and `git branch --show-current`
Compare with section 7. If they differ, GitHub wins: tell aike what differs, then update section 7.

## 1. Task
Roadmap package 10, **Defense walkthrough** (PLT-4), ⚠️: one role at a time. Student ✅, Practicum Adviser ✅, Practicum Coordinator ✅ walked by hand and its findings fixed (2026-12-09); next Company Supervisor (`hte`), then OSPGE and admin. Scoreboard: **56/57 done, 1 partly (PLT-4)**; all Must done.

## 2. Done (2026-12-09)
- **Coordinator hand walk** (record: `docs/changes/2026-12-09-coordinator-hand-walk.md`, this session's commit): throwaway students 2099-9905 and 2099-9906 (import) taken through all 11 functions on a production build (`npm start`, localhost, `practicum-dev`): account, qualified mark, endorsement review and letter, documents approve/return, placement form, steps and scans, sections, grade sheet and final grade (C2 lock reached by approving all 8 documents), reports and SIP, CSV import, Checklist downloads. Signed in as coordinator, student, adviser and supervisor where a step reached them. Every success path worked and every refusal tried came from the server.
- **Findings, all handled the same evening** (fix commit after `e73a977`; each re-tested by hand with throwaway student 2099-9907, since removed; details in the record's "Fixes"): C1 `createUser` checks the student number first; C2 `whitespace-nowrap` on the letter; C3 `KeepDraft selects` on the placement form; C5 `components/ui/ConfirmSubmit.tsx` asks before a scan is deleted; C6 `Flash` on the grade sheet; C7 (aike: notify) "Your practicum grade was removed…" when a grade is cleared (`decideGrade` `hadGrade`); C8 `KeepDraft` on the import; C4 all 14 old "assigned to you" test notices on Prof. Ramon deleted (aike's OK). Original findings: C1 raw "duplicate key" message for a used student number (Accounts and import); C2 letter wraps the student number at its hyphen; C3 refused placement save resets the dropdowns; C4 7 old unread "assigned to you" notices on demo adviser Prof. Ramon; C5 step scan removed/unticked with no confirm; C6 grade sheet never shows the page message (a refused "not yours" row would be silent); C7 clearing a grade tells the student nothing; C8 a refused import empties the pasted lines. Suggested order in the record. Demo gap: only 1 of 8 blank forms and no adviser forms uploaded.
- **Cleanup** (on aike's OK): `npm run backup`; both emails added to `scripts/cleanup-test-data.mjs`, `--apply`, dry run 0; 22 staff notices naming the test student deleted by SQL; `endorsement_counter` 2026 = 25. Back to baseline (dashboard 12/8/1/2, Accounts 29, coordinator 26 unread), checked by SQL and in the app.
- Earlier the same day (pushed): coordinator walkthrough `4008aa2`, `0d6b311`, `4fe0e53`, `8cf91fc`; adviser `b89e56a`, `dbd28fb`; gaps note `97e27a8` (local, not pushed yet).
- Checks on this tree (2026-12-09, after the fixes): `npm run build` OK, `npm run lint` 0 errors (1 old warning), `npm test` 123/123. e2e not run (unverified that the e2e suite still passes with the new confirm on scan removal and the KeepDraft change).

## 3. Next, in order
1. Run the e2e suite once on the PC (dev database, `E2E_PASSWORD` for one run): the scan "Remove" and untick-with-scan buttons now ask `confirm`, so a spec that clicks them must accept the dialog (`pre-practicum.spec.ts` PRE-3 now does; not run yet).
2. **Company Supervisor walkthrough** (role `hte`, `app/hte/`), same method: production build, throwaway student 2099-99xx "(test)", one function at a time, sign in announced. Lead: `app/hte/loading.tsx` probably freezes same-page actions (ask aike before removing). Walk the student → supervisor → adviser journal chain end to end here.
3. OSPGE staff and admin walkthroughs; `app/messages/loading.tsx` and `app/faq/loading.tsx` remain.
4. ⏸ **aike:** Checklist "Send" and announcement tests (notify demo users; SQL cleanup right after); upload the 7 missing blank forms and adviser forms (Settings) before the defense; F12 live timing; F13 texts.
5. Final script and dry run 2 on the live site and a **real phone** (PLT-4 Done means).

## 4. Decisions not yet in CLAUDE.md (each needs aike's OK to move there)
- (aike, 2026-12-09) In every test Claude signs in to the demo/test accounts itself and announces each sign-in (role, email, host).
- (aike, 2026-12-09) Route `loading.tsx` removed per portal when it freezes same-page actions (student, coordinator, adviser so far).
- (aike, 2026-12-09) Walkthrough specs may read the demo password from `scripts/demo-password.mjs` into `E2E_PASSWORD` for one run against localhost.
- (aike, 2026-12-08/09) One question at a time; tests that notify demo users only with aike's OK, cleaned up by SQL right after.
- Older, still open: synthetic Intent Form sample; BSIT/BSCS hours unset (T-1b); add `demo-data` and `cleanup-test-data` to CLAUDE.md section 10.

## 5. Traps
- Live site and dev DB are the same. After a walk: notices that name no student, and staff notices from uploads/requests, escape `cleanup-test-data` unless linked to the test placement; check `notification` by `created_at` and delete by title. Issuing a letter moves `endorsement_counter`: put it back to 25.
- Browser pane: `confirm()` answers Cancel (override per page for Yes paths); no file picker (build synthetic PDFs in the page); a page loaded before a cleanup shows stale counts (fetch fresh).
- Not tested in the hand walk: Checklist Send, announcements, the printed SIP layout, the server's refusal to delete a section with students, whether the student sees their section. Import splits on every comma (no quoting): read from code, unverified by hand.
- `npx tsc --noEmit` fails on `tests/demo-data.test.ts` lines 140, 142 (old since `6bce845`); the build does not check tests.
- PowerShell here: use `npm.cmd`; `git commit -F <file>` for multi-line messages. A stopped `npm start` can keep port 3000.
- Unverified: a full e2e run after the recent fixes; a real touch phone; Vercel deployment of this push (aike checks).

## 6. State (2026-12-09)
Branch `feature/coordinator`. GitHub `dbd28fb`; local `97e27a8` (gaps note, not pushed) plus this session's docs commit on top (both go up with aike's OK). Left out, uncommitted: `tests/e2e/walkthrough-coordinator.spec.ts`, `tests/e2e/f12-timing.spec.ts` (temporary), `test-results/`, `.playwright-mcp/`. Checks as in section 2.

## 7. Branches and deploys (expected after aike's push)
| Branch | Where | Commit | Role |
|---|---|---|---|
| `feature/coordinator` | GitHub | this session's commit (on `97e27a8`) | Vercel deploys it (docs and a script only; no app change). |
| `main` | GitHub | `e0ba83d` | Initial commit only; kept. |
| `feature/coordinator` | this PC | same commit | Working branch, checked out. |
| `uat/coordinator-partners`, `uat/day2`, `claude/jarvis-improve-2026-11-10`, `fix/legion` | this PC only | old | Contained in `feature/coordinator`; deleting needs aike's OK. |
