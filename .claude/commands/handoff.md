---
description: Close the session - run checks, update requirement status, rewrite docs/practicumsystem-handoff.md, then commit and push on aike's OK
---

Close this session so the next one can pick up without this chat. Follow these steps in order and stop at the first failure.

1. **Checks.** Stop any running `next dev`/`next start` and make sure port 3000 is free (Windows: `Get-NetTCPConnection -LocalPort 3000 -State Listen`; stop that PID if it is still listening). Then run `npm run build`, `npm run lint` and `npm test`. If one fails, stop: report the failure and do not touch the handoff or commit. Run e2e only if this session changed behaviour the e2e suite covers and the dev database is available (`E2E_PASSWORD` in the shell only); otherwise list it as not run.

2. **Requirements and roadmap** (CLAUDE.md section 1a). For each requirement ID this session worked on, in `docs/system-definition.md`:
   - its "Done means" check passed this session → mark ✅ with the date and the proof (test names);
   - otherwise leave its status, or change it to ⚠️ with the gap stated. Never mark ✅ on a check that was not run.
   Recount the scoreboard (section 5) if any status changed. Mark the roadmap package ✅ (`docs/superpowers/plans/2026-11-27-defense-roadmap.md`) when all its requirements are ✅. If the session finished a change, make sure `docs/changes/<date>-<topic>.md` exists.

3. **Rewrite `docs/practicumsystem-handoff.md`** (overwrite it; keep it under ~60 lines, same section layout):
   - Header: `# Handoff (snapshot: <today>, <one-line what this session was>)`
   - Section 0: keep as is (GitHub is the current state, how to compare).
   - 1 Task: the current roadmap package and its requirement IDs, plus the scoreboard total (e.g. "36/49 Must done").
   - 2 Done: what this session finished, with commit hashes, requirement IDs and the checks actually run (counts, date). Drop items older than the last two sessions; `git log` keeps them.
   - 3 Next, in order: the next concrete step first (usually the next roadmap package not marked ✅), then anything waiting on aike.
   - 4 Decisions not yet in CLAUDE.md: new decisions from this session with their reason. Once aike agrees, move them into CLAUDE.md and drop them here.
   - 5 Traps: unfinished work, known bugs, anything unverified. Say "unverified" plainly.
   - 6 State: branch, commit, ahead/behind GitHub, uncommitted files, checks on this tree.
   - 7 Branches and deploys: expected state after aike's push.
   Only write what happened in this session or is verified from `git`/files. Do not invent results.

4. **Status docs.** If `docs/status/` facts changed (features, decisions, system facts), update those files too and bump "Last checked" in `docs/status/README.md`. If a mistake happened this session, add it to `docs/lessons-learned.md` (CLAUDE.md section 15). If `.claude/user-commands/startup.md` changed, remind aike to copy it to `~/.claude/commands/` on each machine.

5. **Commit (needs aike's OK).** Run `git branch --show-current` (must be `feature/coordinator`), show `git status --short` and the proposed message, then ask. Message: a clear conventional subject, e.g. `feat(coordinator): list students not accepted by company` or `docs(handoff): session close after package 2`. Never stage `.env*` or `test-results/`.

6. **Push (needs aike's OK; every push deploys live on Vercel).** Show the commits that will go up (`git log --oneline origin/feature/coordinator..HEAD`) and ask. On OK, run `git push origin feature/coordinator` and report the result. Then remind aike to check the Vercel deployment.

$ARGUMENTS
