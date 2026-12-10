# Handoff (snapshot: 2026-12-10, afternoon: OSPGE Staff walked by hand, O1–O5 fixed and pushed; next: admin)

## 0. Check first: this file is a snapshot, GitHub is the current state
The SessionStart hook (`.claude/hooks/github-state.sh`) prints this at startup; if it didn't, run:
1. `git fetch --prune`
2. `git for-each-ref refs/remotes/origin --format="%(refname:short) %(objectname:short) %(committerdate:short) %(subject)"`
3. `git log --oneline -5 origin/feature/coordinator` → what Vercel deploys.
4. `git status -sb` and `git branch --show-current`
Compare with section 7. If they differ, GitHub wins: tell aike what differs, then update section 7.

## 1. Task
Roadmap package 10, **Defense walkthrough** (PLT-4), ⚠️: one role at a time. Student ✅, Practicum Coordinator ✅ (2026-12-09), Practicum Adviser ✅, Company Supervisor ✅ and OSPGE Staff ✅ by hand (2026-12-10); next admin. Scoreboard: **56/57 done, 1 partly (PLT-4)**; all Must done.

## 2. Done
- **OSPGE hand walk** (afternoon 2026-12-10, on aike's go "do the ospge walkthrough with the testing and fixes"; record `docs/changes/2026-12-10-ospge-hand-walk.md`, commit `4a63cdc`, pushed on aike's OK). 7 functions as `2099oospge@live.mcl.edu.ph` on a production build; throwaway "Walkthrough OSPGE Company (test)". Fixed and re-tested on a rebuilt build:
  - O1 no second company with the same name (case and spaces ignored); O2 latitude and longitude both or neither, in range; O3 plain messages for negative slots and a forged company or program; O4 MOA and posting forms keep their dropdowns after a refusal; O5 a past closing date is named in the save message and listed "Closed: date passed". `lib/company-rules.ts`, `tests/company-rules.test.ts`.
  - Every coordinator, student, adviser and supervisor page, the exports, a real student document and adviser forms refuse OSPGE.
- Checks on this tree: build OK, lint 0 errors (1 old warning), `npm test` 129/129; e2e ospge + renewal-proofs + lifecycle + company-feedback + map 34/34 (counter 25 before and after).
- Cleanup: backup, `cleanup-test-data --apply` (dry run then 0); 11 companies, 11 MOAs, 0 new notices, counter 2026 = 25, 49 users (same as the backup taken before this walk; the supervisor walk's handoff said 50, cause not checked).
- Earlier the same day: Company Supervisor hand walk, H1–H4 (`7466e8a`).

## 3. Next, in order
1. **Admin walkthrough** (Settings: departments, programs, terms, checklist and blank forms, criteria, skill assessment; staff accounts; audit log; companies as backup). Same method as the OSPGE and supervisor records; findings Ad1, Ad2…; `app/messages/loading.tsx` and `app/faq/loading.tsx` remain.
2. ⏸ **aike:** the OSPGE observations (an "Active" MOA with no dates never expires, H-4 pending; renewal as a new row vs a changed expiry; Companies shows all terms, Company ratings one term); upload the 7 missing blank forms and adviser forms; F12 live timing; F13 texts; Checklist "Send" test; the two supervisor observations.
3. Final script and dry run 2 on the live site and a **real phone** (PLT-4 Done means).

## 4. Decisions not yet in CLAUDE.md (each needs aike's OK to move there)
- (aike, 2026-12-09) In every test Claude signs in to the demo/test accounts itself and announces each sign-in (role, email, host). Lesson 2026-12-10: never through a tool that echoes code; see Traps.
- (aike, 2026-12-09/10) Route `loading.tsx` removed per portal when it freezes same-page actions (student, coordinator, adviser, supervisor so far).
- (aike, 2026-12-09) Walkthrough specs may read the demo password from `scripts/demo-password.mjs` into `E2E_PASSWORD` for one run against localhost.
- (aike, 2026-12-08/09) One question at a time; tests that notify demo users only with aike's OK, cleaned up by SQL right after.
- Older, still open: synthetic Intent Form sample; BSIT/BSCS hours unset (T-1b); add `demo-data` and `cleanup-test-data` to CLAUDE.md section 10.

## 5. Traps
- **The demo password is in the chat log twice now** (2026-12-10 morning: a Bash command; afternoon: the Playwright MCP `browser_run_code_unsafe` echoed a generated sign-in snippet). aike may change it. Sign in by hand in the browser pane or through a spec that reads the helper; never inline it anywhere a tool runs or prints.
- Live site and dev DB are the same. Notices with no link and no test account escape `cleanup-test-data`: check `notification` by `created_at`. Issuing a letter moves `endorsement_counter`: put it back to 25.
- The Playwright MCP may only read files under `C:\Users\raikk\Projects` (it uses `C:\Users\raikk\Projects\.playwright-mcp`); its code runs sandboxed (no `require`, `import` or `process`).
- Browser pane: `confirm()` answers Cancel; no file picker; `preview_start` may look in the wrong folder (start `npm start` in the background instead).
- Edits made with scripts must keep each file's line endings (some docs are CRLF, others LF; check with `file`).
- `npx tsc --noEmit` fails on `tests/demo-data.test.ts` lines 140, 142 (old); the build does not check tests.
- Unverified: a full e2e run after `4a63cdc` (only five related specs ran); a real touch phone; the Vercel deployment of `4a63cdc` (aike checks); the OSPGE pages on the live site.

## 6. State (2026-12-10)
Branch `feature/coordinator`, GitHub = local at `4a63cdc` plus this handoff commit. Left out, uncommitted: `tests/e2e/walkthrough-coordinator.spec.ts`, `tests/e2e/f12-timing.spec.ts` (temporary), `test-results/`, `.playwright-mcp/`.

## 7. Branches and deploys
| Branch | Where | Commit | Role |
|---|---|---|---|
| `feature/coordinator` | GitHub and this PC | this handoff commit (on `4a63cdc`) | Vercel deploys it. |
| `main` | GitHub | `e0ba83d` | Initial commit only; kept. |
| `uat/coordinator-partners`, `uat/day2`, `claude/jarvis-improve-2026-11-10`, `fix/legion` | this PC only | old | Contained in `feature/coordinator`; deleting needs aike's OK. |
