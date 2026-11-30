# Handoff (snapshot: 2026-11-30, pre-practicum gaps built and proven: roadmap package 3 ✅)

## 0. Check first: this file is a snapshot, GitHub is the current state
The SessionStart hook (`.claude/hooks/github-state.sh`) prints this at startup; if it didn't, run:
1. `git fetch --prune`
2. `git for-each-ref refs/remotes/origin --format="%(refname:short) %(objectname:short) %(committerdate:short) %(subject)"`
3. `git log --oneline -5 origin/feature/coordinator` → what Vercel deploys.
4. `git status -sb` and `git branch --show-current`
Compare with section 7. If they differ, GitHub wins: tell aike what differs, then update section 7.

## 1. Task
Defense roadmap (`docs/superpowers/plans/2026-11-27-defense-roadmap.md`). Packages 1 (map), 2 (sections) and 3 (pre-practicum gaps) ✅. Next: **package 4, profiles for every role (DUR-16)**; it needs its own plan in `docs/superpowers/plans/` if it has several tasks. Scoreboard: **39/49 Must done** (pre-practicum 9/9).

## 2. Done
- 2026-11-27: sections (`d7a6856`), browser-proven (`38431d4`), package 2 ✅.
- 2026-11-30 (this session): package 3, plan `docs/superpowers/plans/2026-11-30-pre-practicum-gaps.md`, note `docs/changes/2026-11-30-pre-practicum-gaps.md`, commit in the handoff commit.
  - PRE-1 qualified mark (student page, bulk on the Students list, filter, CSV column). PRE-3 optional encrypted scan on a ticked manual step (student and adviser can open it; untick removes it). PRE-8 `answered_at` saved and a "Not accepted by the company" table on Endorsements.
  - Migration `20261130012844_pre_practicum_gaps.sql` applied to `practicum-dev` with the Supabase MCP.
  - Checks: `npm test` 63/63, lint 0 errors (1 old warning), build OK (re-run at handoff). e2e on a production build: `pre-practicum.spec.ts` 3/3; `sections`, `students-monitoring`, `lifecycle`, `access`, `a11y` 121/122, the one failure the expected CSV header, then `students-monitoring` 6/6. DB cleanup checked by SQL.

## 3. Next, in order
1. Package 4: read DUR-16 in `system-definition.md` section 4, plan, build.
2. ⏸ aike: check the Vercel deployment after the push (Qualified filter on Students, "Not accepted by the company" on Endorsements, "Attach scan" under a ticked step).
3. ⏸ aike: should `scripts/seed.mjs` and `scripts/uat-data.mjs` create sections? (still open from 2026-11-27)
4. On the laptop, once: `Copy-Item .claude\user-commands\startup.md $HOME\.claude\commands\`.

## 4. Decisions not yet in CLAUDE.md (each needs aike's OK to move there)
- Migrations applied with the Supabase MCP get a server-stamped version; rename the repo file to it (done for `20261127053733`, `20261130012844`). Reason: `list_migrations` and the repo stay identical.
- Claude's calls in package 3: "Qualified" keeps the first date when re-marked; one scan per tick (replace = remove then attach); students with no next step lead the not-accepted list.
- Proposed rules (lessons-learned 2026-11-27 and 2026-11-30): "A new e2e spec is not done until it has run once; match demo names by prefix." "A `formAction` button cannot carry its own name/value; use one action per button."

## 5. Traps
- **Deploy order:** the code writes `placement.qualified_*` and `student_hte_preference.answered_at`. The dev DB has them; any other database must get the migration before this code runs there.
- Unverified: the live Vercel deployment; "accepted" answer never saved by a test; full e2e suite (11+ specs) not run in one go since before `d581d7a`.
- Deferred minors from sections (change note 2026-11-27) still open.
- On Windows a stopped background `npm start` keeps port 3000 (happened again); check the port before `npm run build`. The a11y spec alone takes about 7.5 minutes: run e2e in the background.
- `test-results/` cannot be read by the tools (permission denied); debug with console output in the test instead.
- Supabase client is untyped: take column names from `mapX` in `lib/db.ts`. `audit_log` refuses deletes, so test runs leave rows.
- `docs/status/features-by-role.md` contains the demo accounts' password (committed before; not changed).

## 6. State (2026-11-30, session close)
Branch `feature/coordinator`, level with GitHub at `f3e31cf` before the handoff commit; package 3 and this handoff go in one commit once aike approves. Left out: `test-results/`. Checks on this tree: build OK, lint 0 errors, `npm test` 63/63; e2e as in section 2.

## 7. Branches and deploys (expected after aike's push)
| Branch | Where | Commit | Role |
|---|---|---|---|
| `feature/coordinator` | GitHub | package 3 commit on top of `f3e31cf` | Vercel deploys it; concerns 1-4, map, sections, pre-practicum gaps. |
| `main` | GitHub | `e0ba83d` | Initial commit only; kept. |
| `feature/coordinator` | this PC | same commit | Working branch, checked out. |
| `uat/coordinator-partners`, `uat/day2`, `claude/jarvis-improve-2026-11-10`, `fix/legion` | this PC only | old | Contained in `feature/coordinator`; not used. Deleting needs aike's OK. |
