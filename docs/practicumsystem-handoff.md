# Handoff (snapshot: 2026-12-09, coordinator and adviser walkthroughs finished; next: the Practicum Coordinator's pages walked by hand, then Company Supervisor)

## 0. Check first: this file is a snapshot, GitHub is the current state
The SessionStart hook (`.claude/hooks/github-state.sh`) prints this at startup; if it didn't, run:
1. `git fetch --prune`
2. `git for-each-ref refs/remotes/origin --format="%(refname:short) %(objectname:short) %(committerdate:short) %(subject)"`
3. `git log --oneline -5 origin/feature/coordinator` → what Vercel deploys.
4. `git status -sb` and `git branch --show-current`
Compare with section 7. If they differ, GitHub wins: tell aike what differs, then update section 7.

## 1. Task
Roadmap package 10, **Defense walkthrough** (PLT-4), ⚠️: one role at a time. Student ✅, Practicum Adviser ✅ (2026-12-09), Practicum Coordinator ⚠️ (same-page freeze fixed and every repeated action checked, but its main functions were not walked by hand; see section 2a); **next (aike, 2026-12-09): circle back to the Practicum Coordinator's pages**, then Company Supervisor (`hte`). Scoreboard: **56/57 done, 1 partly (PLT-4)**; all Must done.

## 2. Done (2026-12-09, two sessions in parallel in this folder)
- **Coordinator** (record: `docs/changes/2026-12-09-coordinator-walkthrough.md`), pushed: `4008aa2` removed `app/coordinator/loading.tsx` and `app/coordinator/students/[id]/loading.tsx` (second "Save placement" froze on "Saving…"); `0d6b311` the 3 stale e2e tests seed their own data; `4fe0e53` `lifecycle.spec.ts` puts `endorsement_counter` back; `8cf91fc` report, lessons learned, cleanup. Every same-page action twice in a row and all 16 menu pages checked on a production build. Test student 2099-9903 deleted after a backup, plus the adviser's "assigned to you" notice it caused (missed by the script); counter 2026 = 25.
- **Adviser** (record: `docs/changes/2026-12-09-adviser-walkthrough.md`), `b89e56a` (pushed with `dbd28fb`): A1 `app/faculty/loading.tsx` removed (same freeze); A2 dashboard "to review" now uses `adviserCanReview` (`lib/journal-review.ts`); A3 not-found is a real 404. Test student 2099-9904 deleted on aike's OK (backup, script, 3 proof files).
- Trap seen: notices that name no student (e.g. "N students were assigned to you") escape `cleanup-test-data`; check staff notifications by time after a walkthrough.
- e2e run this session: `grade-sheet` + `access` 52/52, `lifecycle` 11/11 (counter before = after = 25), temporary walkthrough specs (coordinator 2/2, adviser 2/2).
- Checks on this tree (2026-12-09, after `b89e56a`): `npm run build` OK, `npm run lint` 0 errors (1 old warning), `npm test` 122/122.

## 2a. Gaps found when comparing the two walkthroughs (aike asked to note them, 2026-12-09)
1. **Coordinator's main functions not walked by hand.** The coordinator walkthrough checked lead (a) (each same-page action twice, 16 menu pages open) and fixed leads (b) and (c). Endorsements (request review, issue letter), document review (approve, return with remark), adviser and supervisor assignment through the placement form, the grade sheet and final grade, reports and SIP print, CSV import, step scans and the Checklist page rest on e2e tests only, not on a hand walk like the student's. → next session, item 1 below.
2. **Student → supervisor → adviser chain not walked today.** The adviser test inserted the journal weeks straight into the database; no student submitted them and no supervisor approved them in that run. The chain was walked in the student walkthrough (2026-12-08) and is covered by e2e, so it is covered, but not on today's build.
3. **Not tested in either:** sending announcements and the Checklist "Send" form buttons (they notify demo users: ⏸ aike's OK, SQL cleanup right after); a real touch phone; profile save for staff (same component as the student's).
4. **Type errors in a test file:** `npx tsc --noEmit` reports `tests/demo-data.test.ts` lines 140, 142 (`'gabriel' is possibly 'undefined'`), old since `6bce845`. The build does not type-check tests; not fixed yet.

## 3. Next, in order
1. **Practicum Coordinator pages, walked by hand** (aike, 2026-12-09; role `coordinator`, `app/coordinator/`; gap 1 in section 2a). Same method as the student and adviser walkthroughs: one throwaway student 2099-99xx "(test)" taken through every coordinator function in order (account, qualified mark, endorsement request review and letter issue, documents approve and return, placement form with company, adviser and supervisor, steps, sections, grade sheet and final grade, reports and SIP print, CSV import, Checklist page downloads). Repeated actions were already checked (2026-12-09); look at what the coordinator sees and whether each result is right. Announcements and "Send" only with aike's OK. If the letter is issued, put `endorsement_counter` 2026 back to 25. Done means: every coordinator function walked or listed as not tested, findings listed, fixes only on aike's OK, report in `docs/changes/`, cleanup.
2. **Company Supervisor walkthrough** (role `hte`, `app/hte/`), same method: production build, temporary untracked spec with `signIn` and `E2E_PASSWORD` read from `scripts/demo-password.mjs` for one shell run, throwaway student 2099-99xx "(test)", each action twice in a row, cleanup at the end. Lead: `app/hte/loading.tsx` very likely freezes the same way (ask aike before removing). Poll with `page.evaluate`, not `waitForFunction` (CSP, lessons-learned 2026-12-09).
   Walk the student → supervisor → adviser journal chain end to end here (gap 2).
3. Then OSPGE staff and admin walkthroughs (they use the coordinator shell, already without `loading.tsx`); `app/messages/loading.tsx` and `app/faq/loading.tsx` remain.
4. ⏸ **aike:** announcement and form Send tests for coordinator and adviser (they notify demo users); placeholder trade-off (no grey placeholder between pages in student, coordinator and adviser portals); F12 live timing; F13 texts.
5. Final script and dry run 2 on the live site and a **real phone** (PLT-4 Done means).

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
Branch `feature/coordinator`. GitHub `dbd28fb` (pushed 2026-12-09, includes `b89e56a`); this gaps update is one docs commit on top, not pushed. Uncommitted and left out: `tests/e2e/walkthrough-coordinator.spec.ts`, `tests/e2e/f12-timing.spec.ts` (temporary), `test-results/`, `.playwright-mcp/`. The adviser spec was deleted. Checks as in section 2.

## 7. Branches and deploys (expected after aike's push)
| Branch | Where | Commit | Role |
|---|---|---|---|
| `feature/coordinator` | GitHub | `dbd28fb` (+ this gaps commit once pushed) | Vercel deploys it (adviser fix A1–A3 is in `dbd28fb`). |
| `main` | GitHub | `e0ba83d` | Initial commit only; kept. |
| `feature/coordinator` | this PC | same commit | Working branch, checked out. |
| `uat/coordinator-partners`, `uat/day2`, `claude/jarvis-improve-2026-11-10`, `fix/legion` | this PC only | old | Contained in `feature/coordinator`; deleting needs aike's OK. |
