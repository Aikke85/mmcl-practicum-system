# Handoff (snapshot: 2026-11-27, sections built: roadmap package 2, DUR-2)

## 0. Check first: this file is a snapshot, GitHub is the current state
The SessionStart hook (`.claude/hooks/github-state.sh`) prints this at startup; if it didn't, run:
1. `git fetch --prune`
2. `git for-each-ref refs/remotes/origin --format="%(refname:short) %(objectname:short) %(committerdate:short) %(subject)"`
3. `git log --oneline -5 origin/feature/coordinator` → what Vercel deploys.
4. `git status -sb` and `git branch --show-current`
Compare with section 7. If they differ, GitHub wins: tell aike what differs, then update section 7.

## 1. Task
Defense roadmap (`docs/superpowers/plans/2026-11-27-defense-roadmap.md`). Package 1 (map) ✅. Package 2 (Sections, DUR-2) is built but not proven in the browser, so DUR-2 stays ⚠️. Scoreboard: **36/49 Must done** (unchanged).

## 2. Done
- 2026-11-27 (earlier session): company map, MAP-2 to MAP-7 ✅ (`5bc5559`..`1907e4d`, `cabb9b6`).
- 2026-11-27, sections (design `docs/superpowers/specs/2026-11-27-sections-design.md`, plan `docs/superpowers/plans/2026-11-27-sections.md`), commit `d7a6856`: `section` table per program and term + `placement.section_id`; migration `20261127053733_sections` applied to practicum-dev with aike's OK (5 sections, 8 placements backfilled from `student.section`, RLS on). Sections page, bulk "Move selected" and per-student picker, section filter on Students, Grade sheet and both CSVs, SIP report uses the term's section, account form and import pick an existing section. Note: `docs/changes/2026-11-27-sections.md`.
- Fresh whole-change review (Opus): access checks sound; fixed the bulk picker defaulting to "No section" and the broken `lifecycle.spec.ts` field.
- Checks on this tree (2026-11-27): `npm run build` OK, `npm run lint` 0 errors 1 old warning, `npm test` 58/58. **E2E not run** (aike skipped them).

## 3. Next, in order
1. Run the browser tests with `E2E_PASSWORD` in the shell on a production build: `npx playwright test sections.spec.ts lifecycle.spec.ts a11y.spec.ts grade-sheet.spec.ts students-monitoring.spec.ts`. If they pass: DUR-2 sections part ✅ in `system-definition.md` and `features-by-role.md` (terms part stays 🟡 until package 6), recount the scoreboard.
2. ⏸ aike: push `d7a6856` and the handoff commit, then check the Vercel deployment (Sections in the Students menu).
3. ⏸ aike: should `scripts/seed.mjs` and `scripts/uat-data.mjs` create sections? Today they write only `student.section`, so a re-seeded database has no sections.
4. Roadmap package 3: pre-practicum gaps (PRE-1, PRE-3, PRE-8).
5. On the laptop, once: `Copy-Item .claude\user-commands\startup.md $HOME\.claude\commands\`.

## 4. Decisions not yet in CLAUDE.md (each needs aike's OK to move there)
- Migrations applied with the Supabase MCP get a version stamped by the server; rename the repo file to that version (done for `20261127053733`, as for `ospge_role`). Reason: keeps `list_migrations` and the repo identical.
- Claude's calls in the Sections design (in the change note): an unknown section name in the import is refused; `student.section` kept but unused; saving the grade sheet drops the section filter.

## 5. Traps
- Sections are **unverified in the browser**: `sections.spec.ts` (6 tests) and the edited `lifecycle`, `a11y`, `students-monitoring` specs have not run.
- Deferred minors (change note): forged posts can remove, rename or delete a past term's section; `createUser` ignores an error writing the new placement's section; an admin posting an unknown program sees a raw foreign-key message.
- On Windows, a stopped background `npm start` can keep port 3000; check it is free before `npm run build` (lessons-learned 2026-11-27).
- From the map session, still unverified: split pin colors on screen, the adviser "Plain map" toggle, the admin map view; full e2e suite not run since before `d581d7a`.
- Supabase client is untyped: take column names from `mapX` in `lib/db.ts`.
- `audit_log` refuses deletes, so test runs leave rows. Live DB has test leftovers (RETEST companies, "Test New Student") and Gian's pre-lock grade "P" (kept, Q3).
- `docs/status/features-by-role.md` contains the demo accounts' password (committed before; not changed).

## 6. State (2026-11-27, session close)
Branch `feature/coordinator` at `d7a6856` plus the handoff commit, ahead of GitHub until aike pushes. Left out: `test-results/`. Checks on this tree: build OK, lint 0 errors, `npm test` 58/58; e2e not run.

## 7. Branches and deploys (expected after aike's push)
| Branch | Where | Commit | Role |
|---|---|---|---|
| `feature/coordinator` | GitHub | handoff commit on top of `d7a6856` | Vercel deploys it; concerns 1-4, company map, sections. |
| `main` | GitHub | `e0ba83d` | Initial commit only; kept. |
| `feature/coordinator` | this PC | same commit | Working branch, checked out. |
| `uat/coordinator-partners`, `uat/day2`, `claude/jarvis-improve-2026-11-10`, `fix/legion` | this PC only | old | Contained in `feature/coordinator`; not used. Deleting needs aike's OK. |
