# Handoff (snapshot: 2026-11-27, sections proven in the browser: roadmap package 2 ✅)

## 0. Check first: this file is a snapshot, GitHub is the current state
The SessionStart hook (`.claude/hooks/github-state.sh`) prints this at startup; if it didn't, run:
1. `git fetch --prune`
2. `git for-each-ref refs/remotes/origin --format="%(refname:short) %(objectname:short) %(committerdate:short) %(subject)"`
3. `git log --oneline -5 origin/feature/coordinator` → what Vercel deploys.
4. `git status -sb` and `git branch --show-current`
Compare with section 7. If they differ, GitHub wins: tell aike what differs, then update section 7.

## 1. Task
Defense roadmap (`docs/superpowers/plans/2026-11-27-defense-roadmap.md`). Packages 1 (map) and 2 (sections) ✅. Next: **package 3, pre-practicum gaps (PRE-1 qualified mark, PRE-3 optional scan on ticked steps, PRE-8 not-accepted list)**; it needs its own plan in `docs/superpowers/plans/` before code. Scoreboard: **36/49 Must done** (DUR-2 stays ⚠️ for its terms part, proven in package 6).

## 2. Done
- 2026-11-27 (earlier session): company map MAP-2 to MAP-7 ✅ (`5bc5559`..`1907e4d`, `cabb9b6`); sections built (`d7a6856`, note `docs/changes/2026-11-27-sections.md`).
- 2026-11-27 (this session): ran the browser tests on a production build. First run: 83 passed, 1 failed, 4 did not run. Cause (verified): `sections.spec.ts` matched "Gian Student" exactly; the seeded name is "Gian Student (demo)". Fixed the locator; `sections.spec.ts` 6/6. `lifecycle`, `a11y`, `grade-sheet`, `students-monitoring` passed. Test cleanup checked in the database (Gian's section restored, no `E2E-SEC-*` left). Sections part of DUR-2 ✅, package 2 ✅ (`38431d4`, pushed).
- Checks on this tree (2026-11-27, at handoff): `npm run build` OK, `npm run lint` 0 errors 1 old warning, `npm test` 58/58.

## 3. Next, in order
1. Package 3: write the plan for PRE-1, PRE-3, PRE-8 (read their rows in `system-definition.md` section 4 first), then build.
2. ⏸ aike: check the Vercel deployment of `38431d4` (Sections in the coordinator's Students menu).
3. ⏸ aike: should `scripts/seed.mjs` and `scripts/uat-data.mjs` create sections? Today they write only `student.section`, so a re-seeded database has no sections.
4. On the laptop, once: `Copy-Item .claude\user-commands\startup.md $HOME\.claude\commands\`.

## 4. Decisions not yet in CLAUDE.md (each needs aike's OK to move there)
- Migrations applied with the Supabase MCP get a version stamped by the server; rename the repo file to that version (done for `20261127053733`). Reason: keeps `list_migrations` and the repo identical.
- Claude's calls in the Sections design (in the change note): an unknown section name in the import is refused; `student.section` kept but unused; saving the grade sheet drops the section filter.
- Proposed rule (from lessons-learned 2026-11-27): "A new e2e spec is not done until it has run once; match demo names by prefix, never `exact` on a typed name."

## 5. Traps
- Deferred minors (change note): forged posts can remove, rename or delete a past term's section; `createUser` ignores an error writing the new placement's section; an admin posting an unknown program sees a raw foreign-key message.
- Unverified: the live Vercel deployment; from the map session, split pin colours on screen, the adviser "Plain map" toggle and the admin map view. The full e2e suite (all 11 specs) has not run in one go since before `d581d7a`; this session ran 5 of them.
- On Windows, a stopped background `npm start` keeps port 3000 (happened again this session); check the port before `npm run build`.
- The a11y spec alone takes about 7.5 minutes; the 5-spec run took 17 minutes. Run it in the background.
- Supabase client is untyped: take column names from `mapX` in `lib/db.ts`.
- `audit_log` refuses deletes, so test runs leave rows. Live DB has test leftovers (RETEST companies, "Test New Student") and Gian's pre-lock grade "P" (kept, Q3).
- `docs/status/features-by-role.md` contains the demo accounts' password (committed before; not changed).

## 6. State (2026-11-27, session close)
Branch `feature/coordinator`; `38431d4` pushed (level with GitHub), plus the handoff commit once aike approves. Left out: `test-results/`. Checks: build OK, lint 0 errors, `npm test` 58/58; e2e 5 specs passed.

## 7. Branches and deploys (expected after aike's push)
| Branch | Where | Commit | Role |
|---|---|---|---|
| `feature/coordinator` | GitHub | handoff commit on top of `38431d4` | Vercel deploys it; concerns 1-4, company map, sections. |
| `main` | GitHub | `e0ba83d` | Initial commit only; kept. |
| `feature/coordinator` | this PC | same commit | Working branch, checked out. |
| `uat/coordinator-partners`, `uat/day2`, `claude/jarvis-improve-2026-11-10`, `fix/legion` | this PC only | old | Contained in `feature/coordinator`; not used. Deleting needs aike's OK. |
