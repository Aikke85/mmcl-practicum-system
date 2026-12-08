# Handoff (snapshot: 2026-12-08, PLT-4 walkthrough findings F3 to F11 and F14 fixed one at a time)

## 0. Check first: this file is a snapshot, GitHub is the current state
The SessionStart hook (`.claude/hooks/github-state.sh`) prints this at startup; if it didn't, run:
1. `git fetch --prune`
2. `git for-each-ref refs/remotes/origin --format="%(refname:short) %(objectname:short) %(committerdate:short) %(subject)"`
3. `git log --oneline -5 origin/feature/coordinator` → what Vercel deploys.
4. `git status -sb` and `git branch --show-current`
Compare with section 7. If they differ, GitHub wins: tell aike what differs, then update section 7.

## 1. Task
Roadmap package 10, **Defense walkthrough** (PLT-4), ⚠️. Script: `docs/defense/demo-walkthrough.md`. Scoreboard: **56/57 done, 1 partly (PLT-4)**; all Must done.

## 2. Done (2026-12-08, this session; each fix on aike's OK, framed developer to client)
- `3bf8c68` F3 (Gian's leftover grade P removed after backup check, Gian marked qualified, h-left wording on the coordinator dashboard), F5 (company descriptions), F6/F6b/F6c (no repeated visit or student comments per company), F7 (Gabriel's visit removed so step 2.7 shows "Partly visited"; adviser Forms page stays empty), F8 (Maria's announcement reaches Andrea).
- `8205cd3` F14: no final-grade line before placement (`lib/next-action.ts`, 2 unit tests).
- `5f39338` F9: SIP print wraps between words; POST-7 e2e now checks no word is wider than its cell at 1000 px (failed on the old style, passes now).
- `6bce845` F10: Gabriel's rejected day is his last reviewed day (Nov 30), near the top of his list.
- `2911797` F11: all 25 letters END-2026-0001 to 0025 in issue order, counter 25; script numbers letters from the counter.
- Every DB change was made by SQL on `practicum-dev` and mirrored in `scripts/demo-data-plan.mjs`/`demo-data.mjs`; details per finding in `docs/changes/2026-12-08-f3-seed-fixes.md`.
- Checks on the final tree (2026-12-08): `npm run build` OK, `npm run lint` 0 errors (1 old warning), `npm test` 112/112; e2e `coordinator-proofs` POST-7 + POST-9 3/3 on a production build. Full e2e not run.

## 3. Next, in order
1. ⏸ **aike:** F12. Run the read-only timing test against the live site (command in the chat; `tests/e2e/f12-timing.spec.ts`, temporary, untracked) and paste the `F12` lines. Local was 2–4 s per signed-in page (each DB call crosses the internet; live server and DB are both in Singapore). Fast on live → presenter note, delete the spec; slow → cut sequential DB calls.
2. ⏸ **aike:** F13, the known texts ("Your coordinator will encode your final grade" next to "Final grade: P"; "Log a day" on a Completed record).
3. Final script and dry run 2 on the live site and a real phone (PLT-4 Done means). Before it: light reset (walkthrough "After the dry run").
4. ⏸ **aike:** DUR-12 and ASM-1 to ASM-4 after the defense prep; older open items in section 4.

## 4. Decisions not yet in CLAUDE.md (each needs aike's OK to move there)
- (aike, 2026-12-08) Ask aike one question at a time, as developer to client: what they see now, proposal with cost and risk, recommendation, choice (in memory).
- (aike, 2026-12-08) The adviser Forms page stays empty in the demo: no adviser form is named, forms are not invented.
- (aike, 2026-12-08) Demo letters use the real END-<year>-NNNN numbering in issue order; voided numbers are never reused by the app.
- Older, still open: synthetic Intent Form sample; BSIT/BSCS hours unset (T-1b); add `demo-data` and `cleanup-test-data` to CLAUDE.md section 10; DUR-24; lessons-learned rules 2026-11-30/12-07/12-08.

## 5. Traps
- Live site and dev DB are the same. After each dry run do the light reset: Dominic's letter back to requested + counter 25 (F11), delete Teresa's step 2.7 visit (F7). A full `demo-data --remove/--apply` breaks the letter order: renumber with the SQL in the change note.
- Unverified: the demo-data script's apply/remove paths for `coordinatorOf` announcements and letter numbering (not run, would reset the data); Gabriel's page and the Endorsements page by eye (checked in the DB only); signed-in timing on the live site; real touch phone.
- Gian, Bea and Elle's letter numbers in the DB no longer match `scripts/seed.mjs`.
- Reading the demo password from the shell was refused by the auto-mode classifier; sign-ins go through the e2e helpers with `E2E_PASSWORD` for one run.
- On Windows a stopped `npm start` can keep port 3000: check before `npm run build`.

## 6. State (2026-12-08)
Branch `feature/coordinator`, 5 commits ahead of GitHub (`51892be`) before this handoff commit. Uncommitted and left out: `tests/e2e/f12-timing.spec.ts` (temporary), `test-results/`, `.playwright-mcp/`. Checks as in section 2.

## 7. Branches and deploys (expected after aike's push)
| Branch | Where | Commit | Role |
|---|---|---|---|
| `feature/coordinator` | GitHub | this handoff commit on top of `2911797` | Vercel deploys it (UI text + SIP print; no migration; DB changes already live). |
| `main` | GitHub | `e0ba83d` | Initial commit only; kept. |
| `feature/coordinator` | this PC | same commit | Working branch, checked out. |
| `uat/coordinator-partners`, `uat/day2`, `claude/jarvis-improve-2026-11-10`, `fix/legion` | this PC only | old | Contained in `feature/coordinator`; deleting needs aike's OK. |
