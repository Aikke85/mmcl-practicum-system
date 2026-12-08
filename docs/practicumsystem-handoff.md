# Handoff (snapshot: 2026-12-08, PLT-4 defense walkthrough dry run, test data cleanup, hours texts)

## 0. Check first: this file is a snapshot, GitHub is the current state
The SessionStart hook (`.claude/hooks/github-state.sh`) prints this at startup; if it didn't, run:
1. `git fetch --prune`
2. `git for-each-ref refs/remotes/origin --format="%(refname:short) %(objectname:short) %(committerdate:short) %(subject)"`
3. `git log --oneline -5 origin/feature/coordinator` → what Vercel deploys.
4. `git status -sb` and `git branch --show-current`
Compare with section 7. If they differ, GitHub wins: tell aike what differs, then update section 7.

## 1. Task
Roadmap package 10, **Defense walkthrough** (PLT-4, added by aike 2026-12-08), ⚠️. Script: `docs/defense/demo-walkthrough.md`. Scoreboard: **56/57 done, 1 partly (PLT-4)**; all Must done.

## 2. Done (2026-12-08, this session; one commit)
- PLT-4 added (system-definition, roadmap row 10, scoreboard recount). Script written in 4 acts with hand-overs between demo students.
- Dry run 1 on a local production build against `practicum-dev`: 29 steps ✅, 0 ❌; findings F1–F13 in the script. SIP print fits landscape A4; group badges zoom at 390 px.
- F1/F2 fixed: new `npm run cleanup-test-data` (dry run / `--apply`, needs today's backup) removed the RETEST and test leftovers (4 test accounts, section, term, department, 3 companies, 3 announcements, 49 notifications, Gian's retest rows); 11 older "(test)" rows deleted by SQL on aike's OK. Practicum Intent Form now has `Practicum-Intent-Form-sample.pdf` (aike: synthetic sample). Note `docs/changes/2026-12-08-test-data-cleanup.md`.
- F4 fixed: `lib/next-action.ts` (no "Every step is done" while a step is open; "Required hours not set for your program yet"); "596 hours" instead of "596 / ? hours" on the student dashboard, staff header and student Reports. Script step 3.1 shows POST-1 with Tricia (BMMA, 480 h). Note `docs/changes/2026-12-08-hours-not-set-texts.md`.
- `startup.md` line 31 now counts Must from the scoreboard (copied to `~/.claude/commands/` on the PC).
- Checks on the final tree: `npm run build` OK, `npm run lint` 0 errors (1 old warning), `npm test` 107/107 (incl. `next-action.test.ts` 4/4); e2e `lifecycle`, `students-monitoring`, `a11y`, `review-proofs` 169/169 (24.6 min, production build); earlier today `coordinator-proofs` + `settings` 10/10 after the cleanup.

## 3. Next, in order
1. ⏸ **aike:** decide the remaining findings (one at a time): F3 seed oddities (Elle's form waiting since Oct 5; Gian Deployed with grade P; Gian 212.5 h on the dashboard vs 87.5 on SIP, cause unchecked), F5 demo company description, F6 duplicated comment, F7 Teresa's visits/forms, F8 Andrea has no announcements, F9 SIP print breaks words, F10–F12, and the two app texts left (F13: "Your coordinator will encode your final grade" next to "Final grade: P"; "Log a day" on a Completed record).
2. Then write the final script and do dry run 2 (PLT-4 Done means), ideally on the live site in aike's browser and on a real phone.
3. ⏸ **aike:** DUR-12 and the assessment layer (ASM-1 to ASM-4) after the defense prep; "stuck" definition; delete `docs/role-scope-draft.md`?; parked intent form.
4. Copy `.claude/user-commands/startup.md` to `$HOME\.claude\commands\` on the laptop once.

## 4. Decisions not yet in CLAUDE.md (each needs aike's OK to move there)
- (aike, 2026-12-08) The blank Intent Form is a synthetic sample until the team supplies the real OVPAA-030A.
- (aike, 2026-12-08) BSIT/BSCS hours stay unset (T-1b); the demo shows hours with a BMMA or BSME student.
- CLAUDE.md section 10 lists data scripts; add `demo-data` and `cleanup-test-data`.
- Older items still open: DUR-24 (only Completed counts as finished); a finished student sees their latest Completed record; grouped map pins; lessons-learned rules 2026-11-30/12-07/12-08; CLAUDE.md section 1 pointer to system-definition 3a.

## 5. Traps
- The live site and the dev database are the same: every e2e run and every walkthrough WRITE step changes what the panel would see. Walkthrough rows were cleaned and the demo data re-applied this session.
- Gian's Resume is no longer uploaded (his only Resume files were retest uploads).
- The built-in browser auto-cancels `confirm()` dialogs: use Playwright MCP with `page.on('dialog', d => d.accept())` for steps that confirm.
- Unverified: real touch phone; group popup at closest zoom (no two demo companies share a spot); the live site after this push (same database, code change only).
- On Windows a stopped `npm start` can keep port 3000: check before `npm run build`.
- `E2E_PASSWORD` in the shell for one run only (from `scripts/demo-password.mjs`).

## 6. State (2026-12-08)
Branch `feature/coordinator`, level with GitHub at `db4cf67` before this session's commit. Commit: script and plan for the cleanup, `lib/next-action.ts` and the text changes, the new unit test, the walkthrough script, change notes, system-definition/roadmap/status docs, `startup.md`, `.claude/launch.json`. Left out: `test-results/`, `.playwright-mcp/`.

## 7. Branches and deploys (expected after aike's push)
| Branch | Where | Commit | Role |
|---|---|---|---|
| `feature/coordinator` | GitHub | this session's commit on top of `db4cf67` | Vercel deploys it (UI text change; no migration). |
| `main` | GitHub | `e0ba83d` | Initial commit only; kept. |
| `feature/coordinator` | this PC | same commit | Working branch, checked out. |
| `uat/coordinator-partners`, `uat/day2`, `claude/jarvis-improve-2026-11-10`, `fix/legion` | this PC only | old | Contained in `feature/coordinator`; not used. Deleting needs aike's OK. |
