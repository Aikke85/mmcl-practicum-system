# Lessons learned

Real incidents only. Newest first. Each entry: what happened, cause, fix, and the rule that prevents it. See CLAUDE.md section 15.

Areas used: `git`, `sessions`, `build`, `database`, `tests`.

---

## 2026-11-30: `getByRole("alert")` matched Next.js's route announcer (area: `tests`)
- **What happened:** the first run of `accounts.spec.ts` failed in 1 second: a sign-in helper that waits for either a page change or the login error got an empty string back.
- **Cause (verified by the fix):** Next.js adds an empty route announcer with role="alert" to every page, so `getByRole("alert")` resolved at once, before sign-in finished.
- **Fix:** wait for the login form's own error line, `p[role=alert]`; 2/2 passed.
- **Rule:** never wait on a bare `getByRole("alert")` in this app; target the specific element (or filter by text).

## 2026-11-30: A bulk button's value never reached the server action (area: `tests`)
- **What happened:** "Undo qualified" on the Students list answered "Choose to mark the students qualified or to undo it." The new browser test caught it; type check, lint and build had passed.
- **Cause (verified by the fix):** the button had `formAction={setQualified}` plus `name="qualified" value="0"`. React uses a `formAction` button's `name` for the action reference, so the pair was never sent.
- **Fix:** one server action per bulk button (`markSelectedQualified`, `undoSelectedQualified`), each setting the value itself.
- **Rule:** a button with its own `formAction` carries no `name`/`value`; give each choice its own action, or use a hidden input on a form with a single action.

## 2026-11-30: An `sr-only` span changed a link's accessible name (area: `tests`)
- **What happened:** the test looked for the link "View scan: Enrolled in the practicum course" and found nothing, though the link was on the page. About an hour went into chasing a "page stuck on Loading…" theory, which came from reading the page mid-load.
- **Cause (verified):** the visible "View scan" plus a hidden `<span class="sr-only">: title</span>` gives the name "View scan : title": the absolutely positioned span is treated as a block, so a space is added.
- **Fix:** `aria-label` on the link instead of the hidden span.
- **Rule:** to give a link a longer name for screen readers, use `aria-label`, not an `sr-only` span. When a locator fails, print the element's `ariaSnapshot()` first, before theorising about rendering.


## 2026-11-27: An e2e test assumed a demo name without "(demo)"
- **Area:** tests
- **What happened:** `sections.spec.ts` was committed (`d7a6856`) without being run. Its first run failed: `getByRole("checkbox", { name: "Select Gian Student", exact: true })` found nothing and timed out, which also skipped the 4 tests after it.
- **Cause (verified):** `scripts/seed.mjs` names every demo account "… (demo)", so the label is "Select Gian Student (demo)". The app was right; the locator was wrong.
- **Fix:** dropped `exact` (as line 154 of the same file already did); 6/6 passed.
- **Rule:** in e2e locators, match demo names by prefix or read the name from the database (as `secondStudent()` does); never `exact: true` on a hand-typed demo name. A new spec is not done until it has run once.

## 2026-11-27: A stopped `next start` kept running
- **Seen again** the same day in the sections session (PID on port 3000 after TaskStop); the rule below caught it.
- **Area:** build, sessions
- **What happened:** during the company map work, Claude stopped its background `npm start` with the task-stop tool and moved on. A later `curl http://localhost:3000/login` still returned 200: `next start` was still listening, and the next `npm run build` would have run beside it.
- **Cause (verified):** on Windows, stopping the background shell ends `npm` but not its child `node ... next start`. The process on port 3000 was found with `Get-NetTCPConnection -LocalPort 3000` and stopped by PID.
- **Fix:** killed the PID on port 3000 and checked the port was free before each later build.
- **Rule:** after stopping a dev or production server on Windows, check that port 3000 is free (`Get-NetTCPConnection -LocalPort 3000 -State Listen`) before `npm run build`; kill the PID if not.

## 2026-11-24: A wrong column name passed every static check
- **Area:** database
- **What happened:** while building concern 4, the dashboard's submissions query selected `file_path`; the database column is `file_url` (`mapSubmission` renames it). `tsc`, lint and the build all passed, and the dashboard showed "0 documents to review" while the queue showed 1. Caught before commit by comparing the card with the list it links to.
- **Cause (verified):** the Supabase client is untyped here, so column names in `.select()` are not checked; and the dashboard ignored the query's `error`, so the failed query looked like "no rows".
- **Fix:** selected `file_url`; the dashboard now throws on that query's error. A new e2e test (`tests/e2e/dashboard.spec.ts`) checks each count against its list.
- **Rule:** take column names from the `mapX` function in `lib/db.ts` (or the migration), not from the TypeScript type. When a page shows a count of something, check it against the list it summarizes before calling it done.

## 2026-11-21: A commit landed on another session's branch
- **Area:** git, sessions
- **What happened:** Two Claude sessions worked in the same folder. One created and switched to `uat/coordinator-partners`; the other then committed a CLAUDE.md change meant for `uat/day2`, and it landed on `uat/coordinator-partners`. The push failed because that branch had no remote.
- **Cause (verified):** sessions in one folder share one Git checkout, so a branch switch in one changes the branch for all of them.
- **Fix:** `uat/day2` was fast-forwarded to the commit (it was a direct child) and pushed. No history was rewritten.
- **Rule:** run `git branch --show-current` right before every commit, not only at session start. Only one session writes code in a folder at a time; a second writer gets its own worktree.

## 2026-11-21: Five days of work existed only on one PC
- **Area:** git
- **What happened:** Work from 2026-11-16 to 2026-11-21 (Day 2-3 commits plus about 99 changed files) was never pushed; `uat/day2` had no remote. A disk failure would have lost it a day before the code freeze.
- **Cause (verified):** commits stayed local and new work stayed uncommitted while the deploy branch (`feature/coordinator`) was left untouched on purpose.
- **Fix:** committed in three logical commits and pushed `uat/day2` as a backup branch, without touching `feature/coordinator` or Vercel.
- **Rule:** at the end of each work day, commit and push the working branch as a backup (with the owner's approval). Pushing a backup branch does not deploy anything.

## Before 2026-11-21: `next dev` and `next build` interfere
- **Area:** build
- **What happened:** recorded in the 2026-11-21 handoff as a known trap. Details of the original incident were not recorded.
- **Cause (not re-verified):** both use the `.next` folder.
- **Rule:** stop `next dev` before `next build`, and delete `.next` when switching between them.

## Before 2026-11-21: Test runs leave rows in `audit_log`
- **Area:** database, tests
- **What happened:** recorded in the 2026-11-21 handoff: every e2e run leaves audit rows that cannot be cleaned up.
- **Cause (from the handoff, not re-verified):** `audit_log` refuses deletes by design.
- **Rule:** expect audit rows from test runs; do not try to delete them or weaken that protection to tidy up test data.
