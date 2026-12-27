---
description: Start a practicum-system session - short sync, last time, next steps (add "full" for the long overview)
argument-hint: "[full]"
---

Type this at the start of every practicum-system session. Master copy: `.claude/user-commands/startup.md` in the repo; this file lives in `~/.claude/commands/` on each machine. It works even if the session was opened outside the project folder. Do the steps in order and make no edits.

Mode: if the arguments below contain `full`, use the **full report** (section 4). Otherwise use the **short report** (section 3). Arguments: `$ARGUMENTS`

## 1. Get into the project
The project is `C:\Users\raikk\Projects\mmcl-practicum-system`. If the working directory is not that folder, move the session there with the `change_directory` tool first. Until the move takes effect, use that absolute path in every command and file path.

## 2. Gather (read-only, never pull)
Read everything below in both modes; the mode only changes what is shown.
- GitHub state: if the SessionStart hook output ("== GitHub state at session start") is already in this conversation, use it. Otherwise run (Bash):
  `CLAUDE_PROJECT_DIR="/c/Users/raikk/Projects/mmcl-practicum-system" bash "/c/Users/raikk/Projects/mmcl-practicum-system/.claude/hooks/github-state.sh"`
- History: `git log --since="14 days ago" --pretty="%h %ad %s" --date=short` and the file names in `docs/changes/` (open only the newest one or two).
- Present: `docs/practicumsystem-handoff.md` and `docs/status/README.md` (note its "Last checked" date).
- Goal and progress: `docs/system-definition.md` sections 1 (goal) and 5 (scoreboard), and the package table in `docs/superpowers/plans/2026-11-27-defense-roadmap.md` (the first package not marked ✅ is the next one).
- Future: the "Next" section of the handoff, then `docs/status/to-build-and-decisions.md` (sections A, B, C).
- Refinement signals: `docs/lessons-learned.md` and the handoff's "Traps".
For this command, reading these files overrides CLAUDE.md section 0's "read only the status README". Open nothing else unless something above points to it.

## 3. Short report (default): about 12 lines, nothing more
Plain words, no tables, no commit-by-commit lists. Commit hashes only where they help.

**Sync:** one line: branch, ahead/behind GitHub, uncommitted files, with ✅ when all is in order. Only if something is off (behind, ahead, uncommitted work beyond `test-results/`, or the handoff disagrees with GitHub) add one or two lines saying exactly what differs (GitHub wins). If the local branch is behind, ask before running `git pull --ff-only`.

**Last time (date):** one or two lines on what the last session finished. Then "Unverified:" with at most 3 items. Use the words "verified" and "unverified" plainly.

**Goal:** one line: Must requirements done out of the Must total (both from the scoreboard, section 5), and the next roadmap package with its requirement IDs.

**Next:** the top 3 steps from the handoff on one or two lines, numbered. Mark ⏸ on any that wait on aike's decision or an institutional source.

**Heads-up:** at most 2 items, one line each, only if they matter now (a stale doc, a decision waiting for aike's OK, a repeated trap). Leave this line out entirely when there is nothing.

**Suggested focus:** one task, matching the "one package, feature or concern per session" rule, named with its requirement IDs. If a task has no ID in `system-definition.md`, say it is out of scope until aike adds it.

End with one short question asking what to work on, then mention once that `/startup full` shows the long overview. Do not start work until aike answers.

## 4. Full report (`/startup full`)
**State check:** branch, ahead/behind GitHub, uncommitted files. If the handoff disagrees with GitHub, say exactly what differs (GitHub wins). If the local branch is behind, ask before running `git pull --ff-only`.

**Past (last ~2 weeks):** 3-6 bullets grouped by feature or concern, each with a commit hash or date. No commit-by-commit list.

**Present:** the task in progress, what is done and verified, and what is unverified.

**Goal and scoreboard:** the goal in two lines (system-definition section 1), the scoreboard per stage, and the roadmap packages with ✅ or their target week.

**Future, in order:** the next 3-5 steps from the handoff, then the biggest open items from `to-build-and-decisions.md`. Mark items waiting on aike's decision or an institutional source.

**Refine:** 2-4 concrete suggestions taken from the history, not general advice (a stale doc, a repeating trap, something unverified for several sessions, a lessons-learned rule not in CLAUDE.md yet, a test gap). Each with one line on why and the source.

**Suggested focus for this session:** one task, with its requirement IDs.

Then ask what to work on. Do not start work until aike answers.
