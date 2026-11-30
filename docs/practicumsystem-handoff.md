# Handoff (snapshot: 2026-11-30, company feedback built and proven: roadmap package 5 ✅)

## 0. Check first: this file is a snapshot, GitHub is the current state
The SessionStart hook (`.claude/hooks/github-state.sh`) prints this at startup; if it didn't, run:
1. `git fetch --prune`
2. `git for-each-ref refs/remotes/origin --format="%(refname:short) %(objectname:short) %(committerdate:short) %(subject)"`
3. `git log --oneline -5 origin/feature/coordinator` → what Vercel deploys.
4. `git status -sb` and `git branch --show-current`
Compare with section 7. If they differ, GitHub wins: tell aike what differs, then update section 7.

## 1. Task
Defense roadmap (`docs/superpowers/plans/2026-11-27-defense-roadmap.md`). Packages 1-5 ✅. Next: **package 6, prove the unproven (DUR-1 CSV import and password reset, DUR-5 confirm acceptance, DUR-14 MOA and posting as OSPGE, DUR-2 terms)**: one e2e test each. Scoreboard: **43/49 Must done**.

## 2. Done
- 2026-11-30 (earlier session): package 4, DUR-16 profiles, `b4b82eb`, pushed.
- 2026-11-30 (this session): package 5, POST-8, POST-10, DUR-19. Plan `docs/superpowers/plans/2026-11-30-company-feedback.md`, note `docs/changes/2026-11-30-company-feedback.md`, in the handoff commit.
  - `/coordinator/companies/ratings` (OSPGE and admin): one section per company with trainees, printed one page each: student rating (overall and per item), supervisor rating of trainees, comments, yes/no/undecided counts and each adviser's latest "endorse next batch" mark. Term and MOA filters. Menu item + link on Companies. Pure logic in `lib/company-ratings.ts`.
  - DUR-19: no code; the existing adviser and coordinator student pages proven by test.
  - Print fix for every page: `AppShell.tsx` hides bars/menus in print and stops clipping to one screen; `globals.css` prints white.
  - Checks: `npm test` 77/77 (5 new in `company-ratings.test.ts`), lint 0 errors (1 old warning), build OK (re-run at handoff). e2e on a production build: `company-feedback.spec.ts` 12/12, `access` + `dashboard` 48/48. A Chromium PDF of the page checked by eye (two white pages, no menus).

## 3. Next, in order
1. Package 6: read DUR-1, DUR-5, DUR-14, DUR-2 in `system-definition.md` section 4, write the plan, add one e2e test each.
2. ⏸ aike: check the Vercel deployment after the push (OSPGE "Company ratings" and printing it; Profile and package 3 features if not checked yet).
3. ⏸ aike: should `scripts/seed.mjs` and `scripts/uat-data.mjs` create sections? (open since 2026-11-27)
4. On the laptop, once: `Copy-Item .claude\user-commands\startup.md $HOME\.claude\commands\`.

## 4. Decisions not yet in CLAUDE.md (each needs aike's OK to move there)
- Migrations applied with the Supabase MCP get a server-stamped version; rename the repo file to it. Reason: `list_migrations` and the repo stay identical.
- Claude's calls in package 5: the ratings page is OSPGE and admin only (coordinators keep Reports > "Feedback on HTE", owner decision 2026-11-10 that companies pages are the OSPGE's); default term is the current one with an "Every term" option; adviser recommendation stays per visit (system-definition section 7), the page shows each adviser's latest.
- Proposed rules (lessons-learned 2026-11-27 and 2026-11-30): "A new e2e spec is not done until it has run once; match demo names by prefix." "A `formAction` button cannot carry its own name/value; use one action per button."

## 5. Traps
- **Print change is global:** every page now prints without menus. The coordinator's Reports print was not re-checked by eye; a real browser print dialog was not tried (only Chromium PDF).
- Unverified: the live Vercel deployment; `a11y.spec.ts` not run and lists neither `/profile` nor the ratings page; full e2e suite (14 specs) not run in one go since before `d581d7a`; ratings with several advisers or a "no" mark only unit-tested (demo data has one rated company).
- **Deploy order** (from package 3 and 4): `users.phone_enc`, `placement.qualified_*`, `student_hte_preference.answered_at` must exist in any database before that code runs. Package 5 adds no migration.
- The e2e password was read from `docs/status/features-by-role.md` and set in the shell for the run only.
- On Windows a stopped background `npm start` keeps port 3000 (happened twice this session); check and stop the PID before `npm run build`.
- `test-results/` cannot be read by the tools; debug with console output in the test. `audit_log` refuses deletes, so test runs leave rows.
- Supabase client is untyped: take column names from `mapX` in `lib/db.ts` (host evaluation score is `hte_evaluation.rating`, performance is `performance_evaluation.score`).

## 6. State (2026-11-30, session close)
Branch `feature/coordinator`, level with GitHub at `b4b82eb` before the handoff commit; package 5 and this handoff go in one commit once aike approves. Left out: `test-results/`. Checks on this tree: build OK, lint 0 errors, `npm test` 77/77; e2e as in section 2.

## 7. Branches and deploys (expected after aike's push)
| Branch | Where | Commit | Role |
|---|---|---|---|
| `feature/coordinator` | GitHub | package 5 commit on top of `b4b82eb` | Vercel deploys it; concerns 1-4, map, sections, pre-practicum gaps, profiles, company feedback. |
| `main` | GitHub | `e0ba83d` | Initial commit only; kept. |
| `feature/coordinator` | this PC | same commit | Working branch, checked out. |
| `uat/coordinator-partners`, `uat/day2`, `claude/jarvis-improve-2026-11-10`, `fix/legion` | this PC only | old | Contained in `feature/coordinator`; not used. Deleting needs aike's OK. |
