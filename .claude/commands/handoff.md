---
description: Close the session - run checks, rewrite docs/practicumsystem-handoff.md, then commit and push on aike's OK
---

Close this session so the next one can pick up without this chat. Follow these steps in order and stop at the first failure.

1. **Checks.** Stop any running `next dev`/`next start`, then run `npm run build`, `npm run lint` and `npm test`. If one fails, stop: report the failure and do not touch the handoff or commit. Run e2e only if this session changed behaviour the e2e suite covers and the dev database is available; otherwise list it as not run.

2. **Rewrite `docs/practicumsystem-handoff.md`** (overwrite it; keep it under ~60 lines, same section layout):
   - Header: `# Handoff (snapshot: <today>, <one-line what this session was>)`
   - Section 0: keep as is (GitHub is the current state, how to compare).
   - 1 Task: the current task and the review doc link, if still current.
   - 2 Done: what this session finished, with commit hashes and the checks actually run (counts, date). Drop items older than the last two sessions; `git log` keeps them.
   - 3 Next, in order: the next concrete step first.
   - 4 Decisions not yet in CLAUDE.md: new decisions from this session with their reason.
   - 5 Traps: unfinished work, known bugs, anything unverified. Say "unverified" plainly.
   - 6 State: branch, commit, ahead/behind GitHub, uncommitted files, checks on this tree.
   - 7 Branches and deploys: expected state after aike's push.
   Only write what happened in this session or is verified from `git`/files. Do not invent results.

3. **Status docs.** If `docs/status/` facts changed (features, decisions, system facts), update those files too and bump "Last checked" in `docs/status/README.md`. If a mistake happened this session, add it to `docs/lessons-learned.md` (CLAUDE.md section 15).

4. **Commit (needs aike's OK).** Show `git status --short` and the proposed message, then ask. Commit only to `feature/coordinator`. Message: a clear conventional subject, e.g. `feat(coordinator): list students not accepted by company` or `docs(handoff): session close after concern 5`. Never stage `.env*` or `test-results/`.

5. **Push (needs aike's OK; every push deploys live on Vercel).** Show the commits that will go up (`git log --oneline origin/feature/coordinator..HEAD`) and ask. On OK, run `git push origin feature/coordinator` and report the result. Then remind aike to check the Vercel deployment.

$ARGUMENTS
