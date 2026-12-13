# Handoff (snapshot: 2026-12-13, Student walkthrough finished: functions 6 to 13 walked, Sign in and Home refinements done)

## 0. Check first: this file is a snapshot, GitHub is the current state
The SessionStart hook (`.claude/hooks/github-state.sh`) prints this at startup; if it didn't, run:
1. `git fetch --prune`
2. `git for-each-ref refs/remotes/origin --format="%(refname:short) %(objectname:short) %(committerdate:short) %(subject)"`
3. `git log --oneline -5 origin/feature/coordinator` → what Vercel deploys.
4. `git status -sb` and `git branch --show-current`
Compare with section 7. If they differ, GitHub wins: tell aike what differs, then update section 7.

## 1. Task
Roadmap package 10, **Defense walkthrough** (PLT-4), ⚠️. The **Student walkthrough with aike is finished**: all 13 functions have aike's verdict, and every Refine is built (`docs/defense/2026-12-12-student-verdicts.md`). Scoreboard unchanged: **56/57 Must done, 1 partly (PLT-4)**. PRE-12 and PRE-13 (S, not counted) are now ⚠️ (built, check incomplete).

## 2. Done (2026-12-13, all pushed)
- **Companies and endorsements** (`5f5bccb`, `307679a`, `e6d5b2f`, `689a1f0`, `7cc76db`, `6be074b`): company details, allowance per posting (PRE-12), one filter bar, company ratings for students (PRE-13), endorsement lock with coordinator switch (PRE-14 ✅), location on every request (PRE-6), student review fixes F1–F7 and B1. Functions 6 and 7: Good.
- **OVPAA forms** (`8a88f96`, `c56afae`, `41082cd`, `1a026be`): Rate your company follows 030K; blank forms aike supplied attached via `npm run upload-forms`; Bea's synthetic demo copies. Function 8 Requirements: Good (upload, approve, return with remark tested).
- Function 9 Daily time record: Good. Function 10 Weekly journal: prefill of a week still in review (`14eef9a`).
- Function 11 Rate your company: two columns, answered count, printable 030K copy at `/forms/030k/[id]` (`79d704f`, `e1ba468`).
- Function 12 FAQ: Good, unchanged. Function 13 Phone layout: Good (no page scrolls sideways at 375 px).
- Function 1 Sign in: aike named the system **"MMCL Practicum System"** (tab and sign-in title; college line removed). Function 2 Home: the hours step shows **"Ongoing, X of Y h"** (`9b348a1`).
- Notes: `docs/changes/2026-12-13-host-evaluation-030k.md`, `2026-12-13-030k-copy.md`, `2026-12-13-walkthrough-functions-8-13.md`.
- Checks (2026-12-13, this tree): build OK, lint 0 errors (2 old warnings), `npm test` 160/160. e2e not run.

## 3. Next, in order
0. **Walkthrough system** (2026-12-13, PLT-4; `docs/walkthrough/`, `/walk`): aike chose to start by **proving the Student handoffs** (`docs/walkthrough/student.md`: endorsements, requirements, time record, journal, rate your company), one function at a time with `/walk student <n>`.
1. **aike glances at the live sign-in page** (signed out): the longer title may wrap on the left card.
2. Ask aike which role to walk next, or **ASM-6** (`docs/superpowers/plans/2026-12-13-asm6-coordinator-skill-areas.md`, 4 open questions, one at a time).
3. Close PRE-12 and PRE-13 in a browser: OSPGE saves an allowance and Gian sees it; a company with 3+ ratings shows the average (needs demo ratings, aike's OK before `--apply`).
4. 030K copy: check print/PDF; decide with aike whether the adviser and coordinator get a link to it.
5. ⏸ **aike:** the intent form's checklist code still reads "OVPAA-030A"; evidence matrix row C-2 not updated; PRE-11 (work setups per program) not built.

## 4. Decisions not yet in CLAUDE.md (each needs aike's OK to move there)
- **The system's name is "MMCL Practicum System"** on screen (aike, 2026-12-13). "CCIS" in file names and the page description stays legacy.
- **Rate your company stays online, with a printable 030K copy** of the student's answers (aike: "Online plus 030K copy").
- **Automatic steps show progress, not "To submit"** (the hours step: "Ongoing, X of Y h"; aike).
- From the last session, still pending: the assessment is taken once (ASM-5); the coordinator manages skill areas (ASM-6); only the top three companies are labelled.

## 5. Traps
- **The demo password is in the chat log** (2026-12-10). Never put it into anything a tool runs or prints.
- **Show aike the dry run before any `--apply`/`--remove`**. The live site and the dev DB are the same database: check `notification` after any test.
- **Unverified:** sign-in page look; 030K print output and staff access; Bea's 030C re-upload (her 030D still waits in Maria's queue); PRE-12/PRE-13 in a browser.
- Gian's 030K rating (`hte_evaluation` `5e08cc29…`) is demo data, kept on purpose.
- `npx tsc --noEmit` fails on `tests/demo-data.test.ts` lines 140 and 142 (old, predates this work).
- The browser pane can't fetch other local ports, and app pages refuse to load in iframes; check pages one by one.
- Keep each file's line endings in script edits (some are CRLF, e.g. `docs/system-definition.md`, `app/layout.tsx`). Don't run Prettier.
- Commit `14eef9a`'s message says "(DUR-, PLT-4)" (number missing); pushed, left as is.

## 6. State (2026-12-13)
Branch `feature/coordinator`. `9b348a1` is on GitHub and deploying. This handoff commit is local until aike's OK. Untracked, left out: `tests/e2e/f12-timing.spec.ts`, `test-results/`, `.playwright-mcp/`. No server running.

## 7. Branches and deploys
| Branch | Where | Commit | Role |
|---|---|---|---|
| `feature/coordinator` | GitHub and this PC | `9b348a1` + the handoff commit | Vercel deploys it. |
| `main` | GitHub | `e0ba83d` | Initial commit only; kept. |
| `uat/coordinator-partners`, `uat/day2`, `claude/jarvis-improve-2026-11-10`, `fix/legion` | this PC only | old | Contained in `feature/coordinator`; deleting needs aike's OK. |
