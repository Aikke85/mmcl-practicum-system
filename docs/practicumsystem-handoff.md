# Handoff (snapshot: 2026-12-14, every role walked; aike's answers and the delegated staff fixes committed and pushed)

## 0. Check first: this file is a snapshot, GitHub is the current state
The SessionStart hook (`.claude/hooks/github-state.sh`) prints this at startup; if it didn't, run:
1. `git fetch --prune`
2. `git for-each-ref refs/remotes/origin --format="%(refname:short) %(objectname:short) %(committerdate:short) %(subject)"`
3. `git log --oneline -5 origin/feature/coordinator` → what Vercel deploys.
4. `git status -sb` and `git branch --show-current`
Compare with section 7. If they differ, GitHub wins: tell aike what differs, then update section 7.

## 1. Task
Roadmap package 10, **Defense walkthrough** (PLT-4), ⚠️. Every role is now walked with the walkthrough system (`docs/walkthrough/<role>.md`, `/walk`) and its handoffs are tests (`tests/e2e/handoffs/`). Scoreboard unchanged: **56/57 Must done, 1 partly (PLT-4)**.

## 2. Done (2026-12-14, all pushed: `fcbe74c`..`11136a0`)
- **Student walk 7–11** (`fcbe74c`): F1 slot-limit message; F3 host evaluation notice links adviser and coordinator to the student (aike: "Add link").
- **Notices about a student go to the program's coordinators only** (aike, D2/D4/D6), every admin only when the program has none (`programNoticeReceivers`). D5: kept, no notice (aike).
- **Staff fixes on aike's delegation** ("Do all what you suggested"): adviser and supervisor notices moved to the bell with Updates pages (`c10d691`, `44190d0`; HF1 aike: "Do what you recommend"); quiet menu badge for every role; coordinator endorsement count and phone tables (`ba34a7d`); OSPGE note (`2f43d5a`); Settings limits = form limits (`c1a90c3`); report (`11136a0`).
- Note: `docs/changes/2026-12-14-walkthrough-all-roles.md`. Report: `docs/walkthrough/2026-12-14-overnight-report.md`.
- Checks (2026-12-14, this tree): build OK, lint 0 errors (2 old warnings), `npm test` 184/184. Handoff e2e 26/26 earlier the same day (walk-queue session); not re-run after HF1.

## 3. Next, in order
1. **aike checks the Vercel deployment of `11136a0`**: adviser and supervisor homes have no Notifications column, bell opens the notices; coordinator dashboard on a phone shows "2 yes · 0 no" on one line.
2. **Question 3 for aike, unanswered:** accept Claude's staff verdicts as aike's, review them all, or a mix (Claude recommended the mix: accept, check today's visible changes). Then write "accepted by aike" in the ledgers; Supervisor 2 goes from 1 Walked to 2 Accepted.
3. Then PLT-4's rest: F12 (live-site timing, aike runs it), F13, the final demo script and a second run.
4. Still open from before: ASM-6 (`docs/superpowers/plans/2026-12-13-asm6-coordinator-skill-areas.md`, 4 questions one at a time); PRE-12/PRE-13 browser check; 030K print check; ⏸ aike: intent form code "OVPAA-030A", matrix row C-2, PRE-11.

## 4. Decisions not yet in CLAUDE.md (each needs aike's OK to move there)
- **Notices about a program's student go to its coordinators only**; admins only when the program has no coordinator (aike, 2026-12-14: "I don't see the reason why the admin gets it").
- **Every role's notices live under the bell**, not on the home page; the menu does not repeat the unread count (student 2026-12-12, adviser and supervisor 2026-12-14).
- From earlier, still pending: name "MMCL Practicum System"; Rate your company online plus 030K copy; automatic steps show progress; assessment taken once (ASM-5); coordinator manages skill areas (ASM-6).

## 5. Traps
- **The demo password is in the chat log** (2026-12-10). Never put it into anything a tool runs or prints.
- **Only one Playwright run at a time**: handoff tests share the live database and clean notices by time; overlapping runs gave 8 false failures.
- **Staff verdicts are Claude's calls**, not aike's words, until question 3 is answered. Do not report them as aike's.
- Files from another session, left uncommitted on purpose: `app/coordinator/checklist/page.tsx`, `docs/lessons-learned.md` (2026-12-13 password-filter lesson), `docs/defense/2026-12-13-coordinator-verdicts.md`, `tests/e2e/f12-timing.spec.ts`, `.playwright-mcp/`, `test-results/`. Ask aike before committing them.
- A handoff test should delete its notices before any final check (Coordinator 6 left 2 notices when a check failed first; fixed). Not yet in `lessons-learned.md` (that file has the other session's edit).
- **Unverified:** the live deployment of `11136a0`; "Mark all read" from the staff bell (not clicked, it changes demo read state).
- `npx tsc --noEmit` fails on `tests/demo-data.test.ts` lines 140 and 142 (old). Keep each file's line endings; don't run Prettier.

## 6. State (2026-12-14)
Branch `feature/coordinator` at `11136a0`, equal to GitHub. This handoff commit is local until aike's OK. Uncommitted: only the other session's files (section 5). No server running; port 3000 free.

## 7. Branches and deploys
| Branch | Where | Commit | Role |
|---|---|---|---|
| `feature/coordinator` | GitHub and this PC | `11136a0` + the handoff commit | Vercel deploys it. |
| `main` | GitHub | `e0ba83d` | Initial commit only; kept. |
| `uat/coordinator-partners`, `uat/day2`, `claude/jarvis-improve-2026-11-10`, `fix/legion` | this PC only | old | Contained in `feature/coordinator`; deleting needs aike's OK. |
