# Handoff (snapshot: 2026-12-07, role-by-role review merged into the definition; package 8 added)

## 0. Check first: this file is a snapshot, GitHub is the current state
The SessionStart hook (`.claude/hooks/github-state.sh`) prints this at startup; if it didn't, run:
1. `git fetch --prune`
2. `git for-each-ref refs/remotes/origin --format="%(refname:short) %(objectname:short) %(committerdate:short) %(subject)"`
3. `git log --oneline -5 origin/feature/coordinator` → what Vercel deploys.
4. `git status -sb` and `git branch --show-current`
Compare with section 7. If they differ, GitHub wins: tell aike what differs, then update section 7.

## 1. Task
Defense roadmap package 8, **Role review gaps**. Part 1, build: PRE-10 student location search, DUR-20 adviser forms page, DUR-21 section column on the adviser's list, DUR-22 supervisor announcements to own trainees, DUR-23 supervisor views the training plan. Part 2, fix and prove: DUR-24 a new term skips finished students, DUR-25 Settings tests, then the proofs in system-definition 4.7. Write the package plan in `docs/superpowers/plans/` before code. Scoreboard: **49/56 Must done** (1 partly: DUR-25; 6 missing).

## 2. Done
- 2026-12-02 to 2026-12-07 (docs only, change note `docs/changes/2026-12-07-role-review.md`): role-by-role review with aike, E-Practicum (thesis sitemap, hierarchy, test cases) against our features and tests. All 6 role lists approved and merged into `system-definition.md` section 3a, floor decisions in section 3, new requirements PRE-10 and DUR-20 to DUR-25, proofs missing in 4.7, scoreboard 49/56. Roadmap package 8 added. Checks 2026-12-07: build OK, lint 0 errors (1 old warning), `npm test` 77/77; e2e not run (no code changed).
- 2026-12-02: **PLT-2 ✅** (Vercel production `15fb9eb` Ready). This commit also carries that session's uncommitted docs.

## 3. Next, in order
1. Package 8 part 1: plan, then build PRE-10, DUR-20, DUR-21, DUR-22, DUR-23 with e2e tests.
2. ⏸ **aike:** define "finished" for DUR-24 (suggested: placement status Completed) and "stuck" for the coordinator (3a item 7).
3. ⏸ **aike:** delete `docs/role-scope-draft.md` now that it is merged? Its code-level tables per role exist only there.
4. ⏸ **aike:** parked intent form (fill in and print, fillable template, or blank); see the memory note. Needs a change to PRE-2.
5. ⏸ **aike:** live sign-in per role; seed sections; RETEST comments in `practicum-dev` (open since 2026-12-02).
6. On the laptop, once: `Copy-Item .claude\user-commands\startup.md $HOME\.claude\commands\`.

## 4. Decisions not yet in CLAUDE.md (each needs aike's OK to move there)
- CLAUDE.md section 1 (roles) should point to system-definition 3a and mention the coordinator's read-only Partner companies page (N1, approved 2026-11-21).
- Proposed rule (lessons-learned 2026-12-07): before proposing anything about a role, read system-definition sections 3 and 3a.
- Older proposed rules from 2026-11-30 are still in lessons-learned (a new e2e spec must run once; formAction buttons; bare alert waits; print check for wide tables).

## 5. Traps
- Unverified: the Program Chair split (coordinator: students and sections; admin: staff accounts and hours) is my wording from the merge; aike approved the admin list, not this exact text. Program Chairs were never asked about course records, adviser document review or the split.
- The Supabase MCP `execute_sql` failed on 2026-12-07 with a database password error; admin settings usage in `audit_log` is unverified.
- **Every e2e run changes the live site's data** (`practicum-dev`); never run e2e during a demo or while users are on it.
- Unverified: signed-in pages on the live site. No database backup on the PC; run `npm run backup`. `access.spec.ts` may hang once on `networkidle` (rerun alone first).
- The full suite takes about 41 min (a11y alone 17 min). Run it in the background.
- `test-results/` cannot be read by the tools; `audit_log` refuses deletes, so test runs leave rows.
- On Windows a stopped background `npm start` can keep port 3000. Check and stop the PID before `npm run build`.
- The e2e password is in `docs/status/features-by-role.md`; set it in the shell for one run only.
- Supabase client is untyped: take column names from `mapX` in `lib/db.ts` (`hte_company`, `internship_posting`).

## 6. State (2026-12-07)
Branch `feature/coordinator` at `15fb9eb`, level with GitHub before this docs commit. Docs commit: system definition, roadmap, handoff, status README, to-build list, system facts, lessons learned, change notes (2026-11-30 edit, 2026-12-07 new), role scope draft (new). Left out: `test-results/`. Checks on this tree: build OK, lint 0 errors, `npm test` 77/77; e2e not run.

## 7. Branches and deploys (expected after aike's push)
| Branch | Where | Commit | Role |
|---|---|---|---|
| `feature/coordinator` | GitHub | docs commit on top of `15fb9eb` | Vercel deploys it (docs only, no app change). |
| `main` | GitHub | `e0ba83d` | Initial commit only; kept. |
| `feature/coordinator` | this PC | same commit | Working branch, checked out. |
| `uat/coordinator-partners`, `uat/day2`, `claude/jarvis-improve-2026-11-10`, `fix/legion` | this PC only | old | Contained in `feature/coordinator`; not used. Deleting needs aike's OK. |
