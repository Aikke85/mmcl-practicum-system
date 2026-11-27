# Handoff (snapshot: 2026-11-24, session close after concern 4)

## 0. Check first: this file is a snapshot, GitHub is the current state
The SessionStart hook (`.claude/hooks/github-state.sh`) prints this at startup; if it didn't, run:
1. `git fetch --prune`
2. `git for-each-ref refs/remotes/origin --format="%(refname:short) %(objectname:short) %(committerdate:short) %(subject)"`
3. `git log --oneline -5 origin/feature/coordinator` → what Vercel deploys.
4. `git status -sb` and `git branch --show-current`
Compare with section 7. If they differ, GitHub wins: tell aike what differs, then update section 7.

## 1. Task
Role-by-role review: Practicum Coordinator first, then Practicum Adviser, then Student Intern, so coordinators stop falling back to Excel. Tie every change to the IRR, the paper or the coordinator interviews. Review doc (9 concerns): https://claude.ai/artifact/BxCDc4ZuxfUbauouK5ZTqn

## 2. Done
- Concerns 1-2 (monitoring sheet, class grade sheet + CSV): `d581d7a`. e2e 9/9 + 6/6 (2026-11-20).
- Concern 3 (read-only `/coordinator/partners`): `1337b46`. e2e 8/8, full suite 138/138 (2026-11-21).
- Concern 4 (dashboard counts link to their lists, placed per company, Status card filled, Students "company" filter, "Documents to review" uses the queue's rule): `9d935d8`. Verified 2026-11-24: production build checked in the browser as the demo coordinator (counts 4/1/1/0 match their lists, phone width no sideways scroll); e2e `dashboard.spec.ts` 5/5; `students-monitoring` + coordinator/OSPGE/admin a11y 34/34. Note: `docs/changes/2026-11-24-coordinator-dashboard-links.md`.
- Branch decisions moved to `docs/status/system-facts.md`; grade-sheet and review decisions to `to-build-and-decisions.md` (C3, C8).

## 3. Next, in order
1. aike pushes, then checks the Vercel deployment (not checked for `d581d7a`, `1337b46` or concern 4: unverified).
2. Concern 5: list of students whose company said "not accepted".
3. Concern 6: weekly journal compliance. 4. Concern 7: HTE summary with comments (IRR p.5).
5. Concern 8: units-remaining qualification (needs registrar data). 6. Concern 9: continuing students across terms (after the defense).
Then the Practicum Adviser review, then the Student Intern review.

## 4. Decisions not yet in CLAUDE.md (aike, 2026-11-24; each belongs in CLAUDE.md, needs aike's OK)
- Commit only to `feature/coordinator`, checked out directly. Reason: one branch to track; it is what Vercel deploys.
- Session close: build, lint, tests → handoff → commit on aike's OK → aike pushes. Stop if a check fails. Reason: every push deploys live.
- `E2E_PASSWORD` only in the shell for a run, never saved in a file. Reason: keep the password out of the repo.

## 5. Traps
- Ultron plugin removed 2026-11-27; Claude can push again (tested: `git push origin feature/coordinator` → "Everything up-to-date"). Push still only on aike's OK.
- Full e2e suite NOT run on `d581d7a`, `1337b46` or `9d935d8` (only the subsets in section 2): unverified. Admin view of the new dashboard not checked by hand.
- SessionStart hook still never seen firing in a new session (this session started outside the project folder): unverified.
- Supabase client is untyped: tsc misses a wrong column in `.select()`; take names from `mapX` in `lib/db.ts` (lessons-learned 2026-11-24).
- Stop `next start`/`next dev` before `next build`; delete `.next` when switching. `audit_log` refuses deletes, so test runs leave rows.
- Live DB has test leftovers (RETEST companies, "Test New Student") and Gian's pre-lock grade "P" (kept, Q3).
- Desktop browser pane pauses hidden pages; for long checks use Playwright with Edge (`channel: msedge`).
- `docs/status/features-by-role.md` contains the demo accounts' password (committed before; not changed).

## 6. State (2026-11-24, before the session-close commit)
Branch `feature/coordinator` at `24f3d8b`, 2 commits ahead of GitHub (`9d935d8`, `24f3d8b`). Uncommitted: this file, `docs/status/system-facts.md`, `docs/status/to-build-and-decisions.md`. Left out: `test-results/`.
Checks on this tree (2026-11-24): `npm run build` OK, `npm run lint` 0 errors 1 old warning, `npm test` 34/34.

## 7. Branches and deploys (expected after aike's push)
| Branch | Where | Commit | Role |
|---|---|---|---|
| `feature/coordinator` | GitHub | session-close commit on top of `24f3d8b` | Vercel deploys it; concerns 1-4. |
| `main` | GitHub | `e0ba83d` | Initial commit only; kept. |
| `feature/coordinator` | this PC | same commit | Working branch, checked out. |
| `uat/coordinator-partners`, `uat/day2`, `claude/jarvis-improve-2026-11-10`, `fix/legion` | this PC only | old | Contained in `feature/coordinator`; not used. Deleting needs aike's OK. |
