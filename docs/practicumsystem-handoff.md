# Handoff (snapshot: 2026-12-13, Student walkthrough functions 3 to 5: demo data in time order, Profile, red Cancel, assessment one take and Top match 1-3)

## 0. Check first: this file is a snapshot, GitHub is the current state
The SessionStart hook (`.claude/hooks/github-state.sh`) prints this at startup; if it didn't, run:
1. `git fetch --prune`
2. `git for-each-ref refs/remotes/origin --format="%(refname:short) %(objectname:short) %(committerdate:short) %(subject)"`
3. `git log --oneline -5 origin/feature/coordinator` → what Vercel deploys.
4. `git status -sb` and `git branch --show-current`
Compare with section 7. If they differ, GitHub wins: tell aike what differs, then update section 7.

## 1. Task
Roadmap package 10, **Defense walkthrough** (PLT-4), ⚠️. This is the live **Student walkthrough with aike**: one function at a time, each given a verdict of Good / Refine / Delete, recorded in `docs/defense/2026-12-12-student-verdicts.md`. Scoreboard unchanged: **56/57 Must done, 1 partly (PLT-4)**. New requirements ASM-5 and ASM-6 (priority L, not counted).

## 2. Done (2026-12-13, all pushed)
- **Demo data in time order** (`3d97b43`): `scripts/demo-timeline.mjs`. Gian is mid-training (Oct 19 to Jan 15, 480 h, 317.5 h logged). The letters are renumbered and the notices rebuilt from the records. His assessment takes are redated to Aug 3, 10 and 17.
- **Home** (`ea98c02`): Done / Ongoing ("2 of 3 done") / Upcoming. "To submit" is blue and a link only when the student can act.
- **Function 3, Notifications bell:** Good. **Function 4, Profile:** Good after refinements (`48791ee`, `358a7c5`). Contacts are visible to the coordinator and adviser only, not the admin; no address; Edit, Save and Cancel; equal-height cards.
- **Every Cancel is red** (`38e9ab0`). CLAUDE.md section 16 and the style guide are updated.
- **Function 5, Skill assessment:** Refine.
  - `b98c96a`: levels as a word and a percentage.
  - `b98bdb8`: **ASM-5**, one take; the coordinator reopens it with a reason. Table `assessment_retake` is on `practicum-dev`.
  - `89be173`: only the top three companies are labelled, "Top match 1-3", the same on Skill assessment and Companies.
- **ASM-6** is added (⬜) with its plan. Note: `docs/changes/2026-12-13-walkthrough-functions-3-5.md`.
- Checks (2026-12-13, this tree): build OK, lint 0 errors, `npm test` 154/154. e2e not run.

## 3. Next, in order
1. **aike checks function 5 on the live site** as Gian: the greyed-out Retake, Top match 1-3 with reasons, Companies labels. A reopen test sends Gian a notice: aike's OK first, then delete the notice and the reopen row.
2. **ASM-6** (`docs/superpowers/plans/2026-12-13-asm6-coordinator-skill-areas.md`). Ask aike its 4 open questions **one at a time**: supervisors posting openings; a posting for several programs; the company-level levels (ASM-3); ranking postings instead of companies. Rework the design, then build. aike may prefer to finish the walkthrough first: ask.
3. Resume the walkthrough at **function 6, Companies**, then 7–13. Function 1 Sign in wording is still to refine.
4. ⏸ **aike:** F12 live timing, F13 texts. (b) the Google-Forms-style question builder stays with ASM-2. Whether a test change reopens it for the whole program is not decided (aike allowed retakes only for unforeseen problems).

## 4. Decisions not yet in CLAUDE.md (each needs aike's OK to move there)
- **The skill assessment is taken once** and reopened only for an unforeseen problem, never to raise a score (aike; recorded as ASM-5).
- **The coordinator manages the skill areas and questions**, on their own page. This is a change to the 2026-11-10 "Settings is the admin's" decision for this part only (aike; ASM-6). Levels are set per job posting by the OSPGE or the company supervisor.
- **Only the top three companies are labelled** (Top match 1-3), so the label matches the rank (aike).

## 5. Traps
- **The demo password is in the chat log** (2026-12-10). Never put it into anything a tool runs or prints.
- **Show aike the dry run before any `--apply`/`--remove`** (lessons-learned 2026-12-13). `demo-timeline --apply` resets the read marks on the last 7 days of notices.
- The live site and the dev DB are the same database: check `notification` after any test. Keep `endorsement_counter` 2026 at 25.
- **Unverified:** the assessment, Companies and coordinator reopen pages were not seen in a browser; no reopen has been tried.
- Don't run Prettier (lessons-learned 2026-12-13). `npx tsc --noEmit` fails on `tests/demo-data.test.ts` lines 140 and 142 (old).
- Script edits must keep each file's line endings: some files are CRLF (e.g. `app/coordinator/students/[id]/page.tsx`, `docs/system-definition.md`).

## 6. State (2026-12-13)
Branch `feature/coordinator`. `89be173` is on GitHub and deploying. This handoff commit is local until aike's OK. Untracked, left out: `tests/e2e/f12-timing.spec.ts` (for F12), `test-results/`, `.playwright-mcp/`. No server running.

## 7. Branches and deploys
| Branch | Where | Commit | Role |
|---|---|---|---|
| `feature/coordinator` | GitHub and this PC | `89be173` + the handoff commit | Vercel deploys it. |
| `main` | GitHub | `e0ba83d` | Initial commit only; kept. |
| `uat/coordinator-partners`, `uat/day2`, `claude/jarvis-improve-2026-11-10`, `fix/legion` | this PC only | old | Contained in `feature/coordinator`; deleting needs aike's OK. |
