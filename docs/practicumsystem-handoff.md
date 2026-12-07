# Handoff (snapshot: 2026-12-07, package 8 part 1 built and proven; DUR-23 dropped)

## 0. Check first: this file is a snapshot, GitHub is the current state
The SessionStart hook (`.claude/hooks/github-state.sh`) prints this at startup; if it didn't, run:
1. `git fetch --prune`
2. `git for-each-ref refs/remotes/origin --format="%(refname:short) %(objectname:short) %(committerdate:short) %(subject)"`
3. `git log --oneline -5 origin/feature/coordinator` → what Vercel deploys.
4. `git status -sb` and `git branch --show-current`
Compare with section 7. If they differ, GitHub wins: tell aike what differs, then update section 7.

## 1. Task
Defense roadmap package 8, **Role review gaps**. Part 1 ✅ (PRE-10, DUR-20, DUR-21, DUR-22; DUR-23 dropped). Part 2, fix and prove: DUR-24 a new term skips finished students, DUR-25 Settings tests, then the proofs in system-definition 4.7. Scoreboard: **53/55 Must done** (1 partly: DUR-25; 1 missing: DUR-24).

## 2. Done
- 2026-12-07 (commit "feat: package 8 part 1", this session; plan `docs/superpowers/plans/2026-12-07-package-8-part-1.md`, note `docs/changes/2026-12-07-package-8-part-1.md`): **PRE-10** one search on the student's Companies page (city, address, name, title, skill; narrows list, postings and map). **DUR-20** adviser Forms page ("Your forms" and "Your students' forms" apart), Settings tab "Adviser forms" (admin), coordinator Checklist section with Send, table `adviser_form` (migration `20261207121749` applied to `practicum-dev`). **DUR-21** Section column on the adviser's list. **DUR-22** supervisor Announcements, to all trainees or one. **DUR-23 dropped** by aike (supervisor writes the training plan outside the system). Checks 2026-12-07: build OK, lint 0 errors (1 old warning), `npm test` 83/83, e2e `role-gaps.spec.ts` 4/4, `a11y.spec.ts` 134/134 (adviser, supervisor, admin, student, coordinator; OSPGE and Reports print not rerun).
- 2026-12-02 to 2026-12-07 (`1fd5c4f`): role-by-role review merged into `system-definition.md` section 3a; package 8 added.

## 3. Next, in order
1. Package 8 part 2: ⏸ **aike** defines "finished" for DUR-24 (suggested: placement status Completed); then DUR-24 fix and test, DUR-25 Settings tests, the 4.7 proofs. Write the part 2 plan first.
2. ⏸ **aike:** define "stuck" for the coordinator (3a item 7).
3. ⏸ **aike:** delete `docs/role-scope-draft.md` now that it is merged? Its code-level tables per role exist only there.
4. ⏸ **aike:** parked intent form (see the memory note); needs a change to PRE-2.
5. ⏸ **aike:** live sign-in per role; seed sections; RETEST comments in `practicum-dev` (open since 2026-12-02).
6. On the laptop, once: `Copy-Item .claude\user-commands\startup.md $HOME\.claude\commands\`.

## 4. Decisions not yet in CLAUDE.md (each needs aike's OK to move there)
- CLAUDE.md section 1 (roles) should point to system-definition 3a, mention the coordinator's read-only Partner companies page (N1, 2026-11-21), the adviser's Forms page and the supervisor's announcements (2026-12-07).
- Proposed rules in lessons-learned: read system-definition 3 and 3a before proposing anything about a role (2026-12-07); never assert a `Table` header is visible in e2e (2026-12-07); the older 2026-11-30 ones.
- Working rule from aike (2026-12-07, saved as memory): ask design questions one at a time, never a batch.

## 5. Traps
- Not built: blocking deployment until the training plan is approved (aike mentioned it as practice; the matrix lists the training plan's timing as pending).
- Unverified: the coordinator's Send for adviser forms (no browser test, 🟡). Two calls were mine, not aike's: a separate `adviser_form` table, and the coordinator seeing and sending adviser forms.
- 2026-12-07: Supabase's data API returned Cloudflare 526 for a few minutes (host `hibernation-pool-...supabase.com`); `npm run backup` failed, so there is still **no database backup on the PC**. Cause unverified. The migration was additive only.
- Unverified: the Program Chair split wording; Program Chairs never asked about course records, adviser document review or the split.
- **Every e2e run changes the live site's data** (`practicum-dev`); never run e2e during a demo. Full suite about 41 min; run in the background. Playwright `--grep` can't anchor with `^` (titles start with the file name).
- `test-results/` cannot be read by the tools; `audit_log` refuses deletes, so test runs leave rows.
- On Windows a stopped background `npm start` keeps port 3000 (seen again today). Check and stop the PID before `npm run build`.
- The e2e password is in `docs/status/system-facts.md`; set it in the shell for one run only.
- Supabase client is untyped: take column names from `mapX` in `lib/db.ts`.

## 6. State (2026-12-07)
Branch `feature/coordinator` at `1fd5c4f`, level with GitHub before this session's commit. Commit: app code (PRE-10, DUR-20 to DUR-22), migration, tests (`company-search.test.ts`, `role-gaps.spec.ts`, `a11y.spec.ts` pages), plan, change note, definition, roadmap, status docs, lessons learned, handoff. Left out: `test-results/`. Checks on this tree: build OK, lint 0 errors, `npm test` 83/83, e2e as in section 2.

## 7. Branches and deploys (expected after aike's push)
| Branch | Where | Commit | Role |
|---|---|---|---|
| `feature/coordinator` | GitHub | package 8 part 1 commit on top of `1fd5c4f` | Vercel deploys it (app change: new pages, needs the `adviser_form` table, already on `practicum-dev`). |
| `main` | GitHub | `e0ba83d` | Initial commit only; kept. |
| `feature/coordinator` | this PC | same commit | Working branch, checked out. |
| `uat/coordinator-partners`, `uat/day2`, `claude/jarvis-improve-2026-11-10`, `fix/legion` | this PC only | old | Contained in `feature/coordinator`; not used. Deleting needs aike's OK. |
