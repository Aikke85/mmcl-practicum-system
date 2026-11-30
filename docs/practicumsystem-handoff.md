# Handoff (snapshot: 2026-11-30, the four unproven requirements proven by browser tests: roadmap package 6 ✅)

## 0. Check first: this file is a snapshot, GitHub is the current state
The SessionStart hook (`.claude/hooks/github-state.sh`) prints this at startup; if it didn't, run:
1. `git fetch --prune`
2. `git for-each-ref refs/remotes/origin --format="%(refname:short) %(objectname:short) %(committerdate:short) %(subject)"`
3. `git log --oneline -5 origin/feature/coordinator` → what Vercel deploys.
4. `git status -sb` and `git branch --show-current`
Compare with section 7. If they differ, GitHub wins: tell aike what differs, then update section 7.

## 1. Task
Defense roadmap (`docs/superpowers/plans/2026-11-27-defense-roadmap.md`). Packages 1-6 ✅. Next: **package 7, defense readiness (PLT-1 every page at phone width, PLT-2 Vercel deploy, full e2e suite, demo data)**. Scoreboard: **47/49 Must done** (the 2 left are PLT-1 and PLT-2).

## 2. Done
- 2026-11-30 (earlier session): package 5, POST-8, POST-10, DUR-19, `2195848`, pushed.
- 2026-11-30 (this session): package 6, DUR-1, DUR-2 terms, DUR-5, DUR-14. Tests only, no product code. Plan `docs/superpowers/plans/2026-11-30-prove-the-unproven.md`, note `docs/changes/2026-11-30-prove-the-unproven.md`, in the handoff commit.
  - `tests/e2e/accounts.spec.ts` (CSV import: section by name, unknown section refused per line, repeats skipped; hand reset: new password signs in, old one refused), `terms.spec.ts` (add, make current, switch back), `acceptance.spec.ts` (supervisor confirms; `/hte` and the coordinator's student page show it), `ospge.spec.ts` (MOA and posting saved as OSPGE, audit names the OSPGE account).
  - Checks: the 4 specs 5/5 and `lifecycle` + `access` 54/54 on a production build; cleanup checked in `practicum-dev` (one current term, no E2E rows, Gian's acceptance date restored). At handoff: `npm run build` OK, lint 0 errors (1 old warning), `npm test` 77/77.

## 3. Next, in order
1. Package 7: write its plan. Run the full e2e suite (now 18 specs) in one go, plus `a11y.spec.ts` with `/profile` and the ratings page added; check every menu page at phone width (PLT-1).
2. ⏸ aike: check the Vercel deployment after the push (PLT-2 needs it: latest commit, green). Also the OSPGE "Company ratings" page and printing it, if not checked yet.
3. ⏸ aike: should `scripts/seed.mjs` and `scripts/uat-data.mjs` create sections? (open since 2026-11-27; package 7 "demo data" needs the answer)
4. On the laptop, once: `Copy-Item .claude\user-commands\startup.md $HOME\.claude\commands\`.

## 4. Decisions not yet in CLAUDE.md (each needs aike's OK to move there)
- Migrations applied with the Supabase MCP get a server-stamped version; rename the repo file to it. Reason: `list_migrations` and the repo stay identical.
- Proposed rules (lessons-learned 2026-11-27 and 2026-11-30): "A new e2e spec is not done until it has run once; match demo names by prefix." "A `formAction` button cannot carry its own name/value; use one action per button." "Never wait on a bare `getByRole("alert")`: Next.js's route announcer has that role."

## 5. Traps
- **`terms.spec.ts` switches the current term on the shared dev database** for about 15 s; `afterAll` restores it first. Unverified whether the live Vercel site uses `practicum-dev` (if so, its users see the test term meanwhile). Don't run it during a demo.
- Unverified: the live Vercel deployment; full e2e suite in one run (not since before `d581d7a`); `a11y.spec.ts` (lists neither `/profile` nor the ratings page); the coordinator's Reports print by eye after the global print change.
- **Deploy order** (packages 3 and 4): `users.phone_enc`, `placement.qualified_*`, `student_hte_preference.answered_at` must exist in any database before that code runs. Packages 5 and 6 add no migration.
- The e2e password is in `docs/status/features-by-role.md`; set it in the shell for one run only.
- On Windows a stopped background `npm start` can keep port 3000; check and stop the PID before `npm run build`.
- `test-results/` cannot be read by the tools; debug with console output in the test. `audit_log` refuses deletes, so test runs leave rows.
- Supabase client is untyped: take column names from `mapX` in `lib/db.ts`.

## 6. State (2026-11-30, session close)
Branch `feature/coordinator`, level with GitHub at `2195848` before the handoff commit; package 6 and this handoff go in one commit once aike approves. Left out: `test-results/`. Checks on this tree: build OK, lint 0 errors, `npm test` 77/77; e2e as in section 2.

## 7. Branches and deploys (expected after aike's push)
| Branch | Where | Commit | Role |
|---|---|---|---|
| `feature/coordinator` | GitHub | package 6 commit on top of `2195848` | Vercel deploys it; concerns 1-4, map, sections, pre-practicum gaps, profiles, company feedback, package 6 tests. |
| `main` | GitHub | `e0ba83d` | Initial commit only; kept. |
| `feature/coordinator` | this PC | same commit | Working branch, checked out. |
| `uat/coordinator-partners`, `uat/day2`, `claude/jarvis-improve-2026-11-10`, `fix/legion` | this PC only | old | Contained in `feature/coordinator`; not used. Deleting needs aike's OK. |
