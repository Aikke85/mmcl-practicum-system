# Handoff (snapshot: 2026-11-27, company map built: roadmap package 1, MAP-2 to MAP-7)

## 0. Check first: this file is a snapshot, GitHub is the current state
The SessionStart hook (`.claude/hooks/github-state.sh`) prints this at startup; if it didn't, run:
1. `git fetch --prune`
2. `git for-each-ref refs/remotes/origin --format="%(refname:short) %(objectname:short) %(committerdate:short) %(subject)"`
3. `git log --oneline -5 origin/feature/coordinator` → what Vercel deploys.
4. `git status -sb` and `git branch --show-current`
Compare with section 7. If they differ, GitHub wins: tell aike what differs, then update section 7.

## 1. Task
Defense roadmap (`docs/superpowers/plans/2026-11-27-defense-roadmap.md`): 7 one-session packages that close the Must gaps in `docs/system-definition.md` (the requirement list; every task needs an ID there). Package 1 (company map) is done. The coordinator review doc (https://claude.ai/artifact/BxCDc4ZuxfUbauouK5ZTqn) concerns 5-9 are folded into the roadmap.

## 2. Done
- 2026-11-27 (earlier session): `docs/system-definition.md` (49 Must requirements), roadmap and map plan: commit `857c7b1`.
- 2026-11-27, company map (plan `docs/superpowers/plans/2026-11-27-company-map.md`, executed inline): `5bc5559` pin logic `lib/map.ts`, `459b7fd` Leaflet 1.9.4 + react-leaflet 5.0.0 + CSP `img-src` for OSM tiles, `68a340b` `PracticumMap`/`LeafletMap`, `b8af8d5` coordinator/adviser/student pages, `686797c` e2e `map.spec.ts`, `1907e4d` docs (MAP-2..7 ✅, scoreboard 36/49). Note: `docs/changes/2026-11-27-company-map.md`.
- Fresh whole-branch review (Opus): 0 critical; 5 important fixed (screen-reader name, stale titles after toggle, cross-program assign in the admin popup, deactivated adviser's students, e2e restore); minors deferred (listed in the change note).
- Checks on this tree (2026-11-27): `npm run build` OK, `npm run lint` 0 errors 1 old warning, `npm test` 45/45. On a production build after the review fixes: `map.spec.ts` 6/6, `a11y.spec.ts` 54/54.

## 3. Next, in order
1. aike pushes (7 commits + this handoff), then checks the Vercel deployment: map tiles load on the live site (CSP), pins on `/coordinator/faculty`.
2. aike decides: delete the unused `components/practicum/CompanyMap.tsx` and drop `frame-src https://www.openstreetmap.org` from `next.config.mjs` (asked, not yet answered).
3. Roadmap package 2: Sections (DUR-2).
   On the laptop: copy `.claude/user-commands/startup.md` to `~/.claude/commands/` once, so `/startup` exists there.
4. Optional: the deferred map minors (18 px plain pins under the 24 px target, map re-fits after an assignment, plain map doesn't list unlocated companies).

## 4. Decisions not yet in CLAUDE.md (each needs aike's OK to move there)
- None open. On 2026-11-27 aike had CLAUDE.md updated: section 1a (system definition and roadmap as the scope), the 2026-11-24 branch/push rules, `E2E_PASSWORD` in the shell only, the port-3000 check, and `/startup`'s master copy in `.claude/user-commands/`.
- Map design details and Claude's map rulings are in `docs/changes/2026-11-27-company-map.md`.

## 5. Traps
- On Windows, stopping a background `npm start` from Claude (TaskStop) leaves `next start` listening on port 3000. Kill the PID on the port and check it is free before `npm run build` (lessons-learned 2026-11-27).
- Split pin colors and hotspot sizes are proven by unit tests only: the demo data has one company per coordinator/adviser. Unverified on screen.
- The adviser's "Plain map" toggle has no e2e test (the coordinator's does). Admin view of the map not checked by hand: unverified.
- `assignAdviser` can still half-assign across programs from the old checkbox form for an admin (pre-existing; the popup no longer can).
- Full e2e suite not run since before `d581d7a`; only subsets: unverified.
- Supabase client is untyped: take column names from `mapX` in `lib/db.ts`.
- `audit_log` refuses deletes, so test runs leave rows. Live DB has test leftovers (RETEST companies, "Test New Student") and Gian's pre-lock grade "P" (kept, Q3).
- `docs/status/features-by-role.md` contains the demo accounts' password (committed before; not changed).

## 6. State (2026-11-27, session close)
Branch `feature/coordinator`: map work and handoff pushed (`be6852a`, 0 ahead/behind at that point). Then CLAUDE.md, `/handoff`, `/startup` (master copy) and the roadmap were updated for the session workflow: see the commit after `be6852a`. Left out: `test-results/`. Checks on `be6852a`: build OK, lint 0 errors, `npm test` 45/45.

## 7. Branches and deploys (expected after aike's push)
| Branch | Where | Commit | Role |
|---|---|---|---|
| `feature/coordinator` | GitHub | workflow commit on top of `be6852a` | Vercel deploys it; concerns 1-4 + company map. |
| `main` | GitHub | `e0ba83d` | Initial commit only; kept. |
| `feature/coordinator` | this PC | same commit | Working branch, checked out. |
| `uat/coordinator-partners`, `uat/day2`, `claude/jarvis-improve-2026-11-10`, `fix/legion` | this PC only | old | Contained in `feature/coordinator`; not used. Deleting needs aike's OK. |
