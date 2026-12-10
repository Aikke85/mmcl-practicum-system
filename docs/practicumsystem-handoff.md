# Handoff (snapshot: 2026-12-10, evening: Administrator walked by hand, Ad1–Ad8 fixed; every role now walked)

## 0. Check first: this file is a snapshot, GitHub is the current state
The SessionStart hook (`.claude/hooks/github-state.sh`) prints this at startup; if it didn't, run:
1. `git fetch --prune`
2. `git for-each-ref refs/remotes/origin --format="%(refname:short) %(objectname:short) %(committerdate:short) %(subject)"`
3. `git log --oneline -5 origin/feature/coordinator` → what Vercel deploys.
4. `git status -sb` and `git branch --show-current`
Compare with section 7. If they differ, GitHub wins: tell aike what differs, then update section 7.

## 1. Task
Roadmap package 10, **Defense walkthrough** (PLT-4), ⚠️. All six roles are now walked by hand: Student, Practicum Coordinator (2026-12-09), Practicum Adviser, Company Supervisor, OSPGE Staff and Administrator (2026-12-10). Left for PLT-4: F12, F13, the final script and dry run 2 on the live site and a real phone. Scoreboard: **56/57 done, 1 partly (PLT-4)**; all Must done.

## 2. Done
- **Admin hand walk** (evening 2026-12-10, on aike's go "start it"; record `docs/changes/2026-12-10-admin-hand-walk.md`, this session's commit). 11 functions as `2099aadmin@live.mcl.edu.ph` on a production build, plus one sign-in as the walk's own test coordinator. Fixed and re-tested on a rebuilt build (walk 3/3 parts passed):
  - Ad1/Ad2 no duplicate department or program code (case ignored; no rename onto another code); Ad3 plain messages for bad hours, order, dates, forged department, program or company (Settings and Accounts); Ad4 endorsement limit 1–50; Ad5 term names unique ignoring case; Ad6 checklist "done when" must be on the list; Ad7 another program's assessment id is refused instead of "saved"; Ad8 any upload over 4 MB is stopped in the browser in every form (`components/ui/FileSizeGuard.tsx` in the root layout; before, over 5 MB gave "Something went wrong"). `lib/settings-rules.ts`, `tests/settings-rules.test.ts`.
  - Settings forms keep typed input and dropdowns after a refusal (`KeepDraft`).
- Checks on this tree (2026-12-10): build OK, lint 0 errors (1 old warning), `npm test` 134/134; e2e settings, terms, accounts, staff-accounts, forms, sections, role-gaps, pre-practicum 28/28.
- Cleanup: 49 users, no WTADM rows, no RETEST term, current term AY 2026-2027 Term 1, 0 notices, counter 2026 = 25; `cleanup-test-data` dry run 0.
- Earlier the same day: OSPGE hand walk O1–O5 (`4a63cdc`), Company Supervisor H1–H4 (`7466e8a`).

## 3. Next, in order
1. ⏸ **aike:** check the Vercel deployment of this push (try a large upload on the live site: Vercel's own limit is 4.5 MB, the guard stops at 4 MB).
2. **Final defense script** (`docs/defense/demo-walkthrough.md`) and dry run 2 on the live site and a **real phone** (PLT-4 Done means).
3. ⏸ **aike:** F12 live timing (`tests/e2e/f12-timing.spec.ts`), F13 texts; the OSPGE observations (Active MOA with no dates never expires, H-4 pending; renewal as a new row vs a changed expiry; ratings all terms vs one term); upload the 7 missing blank forms and adviser forms; Checklist "Send" test; the two supervisor observations; keep or delete the walk specs.

## 4. Decisions not yet in CLAUDE.md (each needs aike's OK to move there)
- (aike, 2026-12-09) In every test Claude signs in to the demo/test accounts itself and announces each sign-in (role, email, host).
- (aike, 2026-12-09/10) Route `loading.tsx` removed per portal when it freezes same-page actions (student, coordinator, adviser, supervisor). Admin walk: `app/faq/loading.tsx` and `app/messages/loading.tsx` left (FAQ has no actions; Messages is off).
- (aike, 2026-12-09) Walkthrough specs may read the demo password from `scripts/demo-password.mjs` into `E2E_PASSWORD` for one run against localhost.
- (aike, 2026-12-08/09) One question at a time; tests that notify demo users only with aike's OK, cleaned up by SQL right after.
- Older, still open: synthetic Intent Form sample; BSIT/BSCS hours unset (T-1b); add `demo-data` and `cleanup-test-data` to CLAUDE.md section 10.

## 5. Traps
- **The demo password is in the chat log twice** (2026-12-10 morning and afternoon); aike may change it. Never inline it anywhere a tool runs or prints.
- Live site and dev DB are the same. Notices with no link and no test account escape `cleanup-test-data`: check `notification` by `created_at`. Issuing a letter moves `endorsement_counter`: put it back to 25.
- The walk spec's cleanup ignores delete errors: on 2026-12-10 its first pass left the test coordinator (and so the WTADM program and department); a second delete by id worked. Cause unverified. Check counts after any cleanup.
- `FileSizeGuard` uses `window.alert`; Playwright dismisses dialogs by default, so a spec choosing a file over 4 MB sees no flash (the input is cleared).
- Edits made with scripts must keep each file's line endings (check with `file`).
- `npx tsc --noEmit` fails on `tests/demo-data.test.ts` lines 140, 142 (old); the build does not check tests.
- Unverified: a full e2e run after this commit (only eight related specs ran); `FileSizeGuard` on the live site and on a phone; the Vercel deployment (aike checks).

## 6. State (2026-12-10)
Branch `feature/coordinator`, GitHub = local at this session's commit after aike's push (on `c0b5e27`). Left out, uncommitted: `tests/e2e/walkthrough-admin.spec.ts`, `tests/e2e/walkthrough-coordinator.spec.ts`, `tests/e2e/f12-timing.spec.ts` (temporary), `test-results/`, `.playwright-mcp/`.

## 7. Branches and deploys
| Branch | Where | Commit | Role |
|---|---|---|---|
| `feature/coordinator` | GitHub and this PC | this session's commit (on `c0b5e27`) | Vercel deploys it. |
| `main` | GitHub | `e0ba83d` | Initial commit only; kept. |
| `uat/coordinator-partners`, `uat/day2`, `claude/jarvis-improve-2026-11-10`, `fix/legion` | this PC only | old | Contained in `feature/coordinator`; deleting needs aike's OK. |
