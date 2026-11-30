# Handoff (snapshot: 2026-11-30, profiles for every role built and proven: roadmap package 4 ✅)

## 0. Check first: this file is a snapshot, GitHub is the current state
The SessionStart hook (`.claude/hooks/github-state.sh`) prints this at startup; if it didn't, run:
1. `git fetch --prune`
2. `git for-each-ref refs/remotes/origin --format="%(refname:short) %(objectname:short) %(committerdate:short) %(subject)"`
3. `git log --oneline -5 origin/feature/coordinator` → what Vercel deploys.
4. `git status -sb` and `git branch --show-current`
Compare with section 7. If they differ, GitHub wins: tell aike what differs, then update section 7.

## 1. Task
Defense roadmap (`docs/superpowers/plans/2026-11-27-defense-roadmap.md`). Packages 1-4 ✅. Next: **package 5, company feedback (POST-8, POST-10, DUR-19)**; several tasks, so it needs its own plan in `docs/superpowers/plans/` first. Scoreboard: **40/49 Must done**.

## 2. Done
- 2026-11-30 (earlier session): package 3, pre-practicum gaps (PRE-1, PRE-3, PRE-8), `bda82b0`, pushed.
- 2026-11-30 (this session): package 4, DUR-16. Plan `docs/superpowers/plans/2026-11-30-profiles.md`, note `docs/changes/2026-11-30-profiles.md`, in the handoff commit.
  - `/profile` for adviser, coordinator, admin, OSPGE and supervisor: read-only account rows, own contact number (encrypted), audit `profile.update`. Students sent to `/student/profile`. "Profile" menu item per role; `/profile` in the middleware's signed-in routes.
  - Migration `20261130034454_staff_contact_number.sql` (`users.phone_enc`) applied to `practicum-dev` with the Supabase MCP; file named after the server version.
  - Checks: `npm test` 72/72 (9 new in `profile.test.ts`), lint 0 errors (1 old warning), build OK (re-run at handoff). e2e on a production build: `profile.spec.ts` 7/7, `access` + `dashboard` 48/48. DB cleanup checked by SQL (no `users.phone_enc` set).

## 3. Next, in order
1. Package 5: read POST-8, POST-10, DUR-19 in `system-definition.md` section 4, write the plan, build.
2. ⏸ aike: check the Vercel deployment after the push (Profile menu item and `/profile` for a staff account; package 3's features if not checked yet).
3. ⏸ aike: should `scripts/seed.mjs` and `scripts/uat-data.mjs` create sections? (open since 2026-11-27)
4. On the laptop, once: `Copy-Item .claude\user-commands\startup.md $HOME\.claude\commands\`.

## 4. Decisions not yet in CLAUDE.md (each needs aike's OK to move there)
- Migrations applied with the Supabase MCP get a server-stamped version; rename the repo file to it (done for `20261127053733`, `20261130012844`, `20261130034454`). Reason: `list_migrations` and the repo stay identical.
- Claude's calls in package 4: staff contact number lives on `users` (admin and OSPGE have no role table); one shared `/profile` route instead of one per portal; the number is shown only to its owner (DUR-16 asks no more).
- Proposed rules (lessons-learned 2026-11-27 and 2026-11-30): "A new e2e spec is not done until it has run once; match demo names by prefix." "A `formAction` button cannot carry its own name/value; use one action per button."

## 5. Traps
- **Deploy order:** saving a contact number writes `users.phone_enc`; package 3 writes `placement.qualified_*` and `student_hte_preference.answered_at`. The dev DB has them; any other database needs the migrations first.
- Unverified: the live Vercel deployment; `a11y.spec.ts` not run this session and does not list `/profile`; full e2e suite (13 specs) not run in one go since before `d581d7a`; "accepted" company answer never saved by a test.
- The e2e password was read from `docs/status/features-by-role.md` and set in the shell for the run only (aike's OK, 2026-11-30).
- Deferred minors from sections (change note 2026-11-27) still open.
- On Windows a stopped background `npm start` keeps port 3000; check it before `npm run build`. Run long e2e (a11y about 7.5 min) in the background.
- `test-results/` cannot be read by the tools; debug with console output in the test.
- Supabase client is untyped: take column names from `mapX` in `lib/db.ts`. `audit_log` refuses deletes, so test runs leave rows.

## 6. State (2026-11-30, session close)
Branch `feature/coordinator`, level with GitHub at `bda82b0` before the handoff commit; package 4 and this handoff go in one commit once aike approves. Left out: `test-results/`. Checks on this tree: build OK, lint 0 errors, `npm test` 72/72; e2e as in section 2.

## 7. Branches and deploys (expected after aike's push)
| Branch | Where | Commit | Role |
|---|---|---|---|
| `feature/coordinator` | GitHub | package 4 commit on top of `bda82b0` | Vercel deploys it; concerns 1-4, map, sections, pre-practicum gaps, profiles. |
| `main` | GitHub | `e0ba83d` | Initial commit only; kept. |
| `feature/coordinator` | this PC | same commit | Working branch, checked out. |
| `uat/coordinator-partners`, `uat/day2`, `claude/jarvis-improve-2026-11-10`, `fix/legion` | this PC only | old | Contained in `feature/coordinator`; not used. Deleting needs aike's OK. |
