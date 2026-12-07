# Handoff (snapshot: 2026-12-07, package 8 closed: the coordinator's 4.7 proofs and the SIP print fix)

## 0. Check first: this file is a snapshot, GitHub is the current state
The SessionStart hook (`.claude/hooks/github-state.sh`) prints this at startup; if it didn't, run:
1. `git fetch --prune`
2. `git for-each-ref refs/remotes/origin --format="%(refname:short) %(objectname:short) %(committerdate:short) %(subject)"`
3. `git log --oneline -5 origin/feature/coordinator` → what Vercel deploys.
4. `git status -sb` and `git branch --show-current`
Compare with section 7. If they differ, GitHub wins: tell aike what differs, then update section 7.

## 1. Task
Every defense roadmap package is ✅ (package 8 closed 2026-12-07). Package 7's demo data is ⏸ (no requirement ID, waits on aike). Scoreboard: **55/55 Must done** (unchanged). The assessment layer (ASM-1 to ASM-4) and DUR-12 are "Later" in the roadmap.

## 2. Done
- 2026-12-07, coordinator's 4.7 proofs (commit "the coordinator's 4.7 proofs and SIP print fix", this session; note `docs/changes/2026-12-07-coordinator-proofs.md`):
  - New `tests/e2e/coordinator-proofs.spec.ts` 7/7 on a production build: DUR-2 section rename (taken name refused), PRE-4 orientation untick and tick, PRE-9 Intent Form sent to interns (student downloads it), DUR-20 adviser form sent to advisers (other program's form refused), POST-9 Feedback on HTE (MOA filter, CSV, print) and honoraria (CSV, print), POST-7 SIP print.
  - Bug fixed: the SIP report was cut off in print (250 px too wide). `components/practicum/SipReport.tsx`: print-only landscape page, no minimum width, 10 px text, word break. Lesson added to `docs/lessons-learned.md`.
  - Checks 2026-12-07 on this tree: build OK, lint 0 errors (1 old warning), `npm test` 87/87; `a11y.spec.ts` for `/coordinator/export`, `/coordinator/reports` and "report table fits the printed page" passed; `npm run backup` worked. After the runs `practicum-dev` had no E2E-CP rows; Gian's orientation tick is back.
- 2026-12-07 (`2cd148a`): the other 4.7 proofs (DUR-1, DUR-7, DUR-8, DUR-14, PRE-5, PRE-6, MAP-7).

## 3. Next, in order
1. Rerun the **full e2e suite** in the background (last full run 2026-11-30, 270/271; about 41 min; never during a demo, it changes the live data).
2. ⏸ **aike:** what comes next now that the roadmap is done: demo data (package 7), DUR-12 or the assessment layer (ASM-1 to ASM-4), or defense preparation.
3. ⏸ **aike:** check my call that a finished student who signs in sees their latest Completed record (section 4).
4. ⏸ **aike:** define "stuck" for the coordinator (3a item 7); delete `docs/role-scope-draft.md`?; parked intent form (memory note; needs a change to PRE-2).
5. On the laptop, once: `Copy-Item .claude\user-commands\startup.md $HOME\.claude\commands\`. The `/startup` text still says "out of 49"; the count is 55.

## 4. Decisions not yet in CLAUDE.md (each needs aike's OK to move there)
- DUR-24 (aike, 2026-12-07): only Completed counts as finished; Not completed and Withdrawn get a new record.
- (Claude, 2026-12-07) A finished student who signs in during a new term is shown their latest Completed record instead of getting a new one.
- CLAUDE.md section 1 (roles) should point to system-definition 3a and mention the coordinator's read-only Partner companies page, the adviser's Forms page and the supervisor's announcements.
- Proposed rules in lessons-learned (2026-11-30 and 2026-12-07 entries), incl. the new one: when fixing a layout bug in one table, search for the same pattern (`min-w-[` on a `<table>` with no `print:` class) and fix or test each.

## 5. Traps
- Unverified: a finished student logging time or uploading into their old Completed record. No test covers it.
- Unverified: the SIP and Reports print on real paper or in the browser's print preview; the tests measure the print layout in the browser engine only.
- `coordinator-proofs.spec.ts` needs the Practicum Intent Form item with a blank form, and the "Practicum orientation attended" step; it unticks and reticks Gian's orientation (the tick's reviewer and time change).
- **Every e2e run changes the live site's data** (`practicum-dev`). On Windows a stopped background `npm start` keeps port 3000: check and stop the PID before `npm run build`.
- The e2e password is in `docs/status/system-facts.md`; set it in the shell for one run only. Supabase client is untyped: take column names from `mapX` in `lib/db.ts`.

## 6. State (2026-12-07)
Branch `feature/coordinator`, level with GitHub at `2cd148a` before this session's commit. Commit: the new spec, `SipReport.tsx`, change note, definition, roadmap, plan, status docs, lessons learned, handoff. Left out: `test-results/`. Checks on this tree as in section 2.

## 7. Branches and deploys (expected after aike's push)
| Branch | Where | Commit | Role |
|---|---|---|---|
| `feature/coordinator` | GitHub | this session's commit on top of `2cd148a` | Vercel deploys it (SIP print fix + tests and docs; no migration). |
| `main` | GitHub | `e0ba83d` | Initial commit only; kept. |
| `feature/coordinator` | this PC | same commit | Working branch, checked out. |
| `uat/coordinator-partners`, `uat/day2`, `claude/jarvis-improve-2026-11-10`, `fix/legion` | this PC only | old | Contained in `feature/coordinator`; not used. Deleting needs aike's OK. |
