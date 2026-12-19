# Walkthrough System Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the walkthrough system (method, project settings, role ledger, `/walk` command, handoff-test helpers, sweep page filter) so every function can be walked through the user's eyes, its handoffs proven and then locked in by tests.

**Architecture:** Mostly documents and one Claude command; code only where a walk needs a machine: Playwright helpers for handoff tests (switch user, clean up notices, count leftovers) and a page filter on the existing sweep. No app code changes.

**Tech Stack:** Markdown, Claude Code commands (`.claude/commands/*.md`), Playwright (`@playwright/test`, Edge on the PC), Supabase JS client from `tests/e2e/helpers.ts`.

**Spec:** `docs/superpowers/specs/2026-12-13-walkthrough-system-design.md` (approved by aike 2026-12-13).

## Global Constraints
- Requirement ID for all of it: **PLT-4**. No app behaviour changes in this plan.
- Commit only to `feature/coordinator` (run `git branch --show-current` first), only on aike's OK; push only on aike's OK.
- Never print, copy or commit the demo password or `.env.local` values. Handoff tests run against a local build only (`E2E_BASE_URL` localhost); `tests/e2e/helpers.ts` already refuses the seed password elsewhere.
- Notices a test sends go to demo users only, need aike's OK (spec section 6, decision 1), and are deleted in the same run; the run fails if any is left.
- METHOD.md contains no project names, roles, URLs or people: it must be copyable to another project as is.
- Keep each existing file's line endings; don't run Prettier.
- Stop any `next` server before `npm run build`; check port 3000 is free (`Get-NetTCPConnection -LocalPort 3000 -State Listen`).

## Review Focus
1. **A handoff test fails halfway.** Cleanup must still run (`try/finally` or `afterAll`), and a re-run must start clean.
2. **Cleanup must not delete real or older notices.** Delete only rows for the six demo accounts' user IDs and `created_at >= since`, where `since` comes from the database clock, not the PC clock.
3. **The PC's and database's clocks differ.** `startHandoff()` reads the time from the database, so a skewed PC clock neither misses nor over-deletes.
4. **A sweep page filter that matches nothing** should say so and skip, not report "clean".
5. **A walk card claims "works" with no tag.** The `/walk` command refuses to mark a level without the [Seen]/[Code]/[Test] tag and a "Not checked" line.

---

### Task 1: The method (portable)

**Files:**
- Create: `docs/walkthrough/METHOD.md`

**Interfaces:**
- Produces: section anchors other files link to: `#steps`, `#evidence`, `#card`, `#trust-levels`, `#growth`.

- [ ] **Step 1: Write METHOD.md** from spec sections 1, 2, 5.2 to 5.5 and 5.7, in project-neutral words ("the owner", "the role", "the demo account", "the receiver"). Sections in order: Why (the e2e-passes-but-the-page-doesn't-make-sense problem, with one neutral example: "a page saying 9 of 24 done beside 7 remaining"); The steps 0–9 (`#steps`); The evidence rule (`#evidence`); The walk card template, including the `Files:` line (`#card`); Trust levels 0–4 and the drop-back rule (`#trust-levels`); How it grows (`#growth`).
- [ ] **Step 2: Check it is project-neutral**

Run: `grep -niE "mmcl|ccis|student|coordinator|adviser|ospge|supabase|aike|gian|vercel" docs/walkthrough/METHOD.md`
Expected: no output.
- [ ] **Step 3: Commit (on aike's OK)**

```bash
git add -- docs/walkthrough/METHOD.md
git commit -m "docs(walkthrough): the walkthrough method, project-neutral (PLT-4)" -- docs/walkthrough/METHOD.md
```

### Task 2: This project's settings and the role ledgers

**Files:**
- Create: `docs/walkthrough/PROJECT.md`, `docs/walkthrough/student.md`
- Delete (on aike's OK, untracked so no history): `docs/defense/walkthrough-framework.md`

**Interfaces:**
- Consumes: METHOD.md anchors (Task 1).
- Produces: `PROJECT.md` sections `#accounts`, `#local-build`, `#cleanup`, `#checks`, `#sweep`, `#lessons`; role-file layout (ledger table, then one card per function) that `/walk` (Task 3) writes into.

- [ ] **Step 1: Write PROJECT.md.** Accounts: the six roles with the demo emails from `ACCOUNTS` in `tests/e2e/helpers.ts` (emails only, never the password) and the demo records `DEMO.gian`, `DEMO.carlo`. Local build: `npm run build` then `npm start`, port check, base URL `http://localhost:3000`. Sign-in rules (CLAUDE.md 16). Cleanup: the notice rule (Global Constraints), the helpers from Task 4, and the shape every handoff test follows: `const since = await startHandoff(); try { /* sender acts, actAs(receiver), assert, actAs(sender), assert */ } finally { await deleteTestNotices(since); expect(await leftoverNotices(since)).toBe(0); }` plus deleting any test record the test made (marked with the text `[walk-test]`). Checks: `npm run build`, `npm run lint`, `npm test`, the handoff spec command (Task 4), the sweep command (Task 5). Lessons: move section 2 and section 3 of `docs/defense/walkthrough-framework.md` here, unchanged in substance, dated 2026-12-13.
- [ ] **Step 2: Write student.md.** Header linking `docs/defense/2026-12-12-student-verdicts.md` as history. Ledger: the 13 functions from that file, each at **level 2 Accepted** (aike's verdict Good or Refine-done), handoff column "not proven". Below it, an empty card (METHOD template) per function that sends something: Requirements (document → coordinator), Daily time record (→ supervisor), Weekly journal (→ supervisor, adviser), Rate your company, Endorsements (→ coordinator). Receivers marked "from the verdicts file; confirm from code at step 4".
- [ ] **Step 3: Ask aike** to delete `docs/defense/walkthrough-framework.md` (its lessons are now in PROJECT.md). Delete only on yes.
- [ ] **Step 4: Commit (on aike's OK)**

```bash
git add -- docs/walkthrough/PROJECT.md docs/walkthrough/student.md
git commit -m "docs(walkthrough): project settings and the Student ledger (PLT-4)" -- docs/walkthrough/PROJECT.md docs/walkthrough/student.md
```

### Task 3: The `/walk` command

**Files:**
- Create: `.claude/commands/walk.md`
- Modify: `.claude/commands/ux-review.md` (one line at the top: its section 3 checklist is the first look of `/walk`; METHOD.md is the source of the steps)

**Interfaces:**
- Consumes: METHOD.md (`#steps`, `#evidence`, `#card`, `#trust-levels`), PROJECT.md, `docs/walkthrough/<role>.md`.
- Produces: the command `/walk <role> <function>`; arguments via `$ARGUMENTS`.

- [ ] **Step 1: Write walk.md** with frontmatter `description: Walk one function of one role through the user's eyes, prove its handoffs, record the evidence (PLT-4)`. Body, in order: read METHOD.md, PROJECT.md and the role file; **stale check**: `git log --oneline <walked-commit>..HEAD -- <card Files>`; any output drops the function to level 1; then steps 0–9 of METHOD.md, each ending by writing its part of the card; say every sign-in out loud ("Signing in as <role> demo account"); ask aike one question at a time; before writing a trust level, refuse if any "works" line lacks a [Seen]/[Code]/[Test] tag or the card lacks "Not checked"; ask aike's OK before any step that sends a notice; end with the counts (Fix/Decide/Bug) and the new level.
- [ ] **Step 2: Add the pointer line to ux-review.md.**
- [ ] **Step 3: Dry-read check.** Read walk.md as a new session would and confirm each METHOD step 0–9 appears once, in order: `grep -nE "^[0-9]\." .claude/commands/walk.md` shows 0 to 9.
- [ ] **Step 4: Commit (on aike's OK)**

```bash
git add -- .claude/commands/walk.md .claude/commands/ux-review.md
git commit -m "feat(walkthrough): /walk runs one function's walk and fills its card (PLT-4)" -- .claude/commands/walk.md .claude/commands/ux-review.md
```

### Task 4: Handoff-test helpers

**Files:**
- Create: `tests/e2e/handoffs/handoff.ts`, `tests/e2e/handoffs/helpers.spec.ts`
- Modify (already changed, uncommitted from the previous session; commit with this task): `tests/e2e/helpers.ts`

**Interfaces:**
- Consumes: `db`, `signIn`, `ACCOUNTS`, `type Role` from `tests/e2e/helpers.ts`.
- Produces:
  - `startHandoff(): Promise<string>`: the database server's current time (ISO), taken from the `Date` header of a `HEAD` request to `${NEXT_PUBLIC_SUPABASE_URL}/rest/v1/` (no migration, no RPC), minus 1 s because that header has whole-second precision. Throws if the header is missing. Needs `envValue` exported from `tests/e2e/helpers.ts` (one-word change: add `export`).
  - `demoUserIds(): Promise<string[]>`: `users.user_id` for the six `ACCOUNTS` emails.
  - `actAs(page: Page, role: Role): Promise<void>`: `page.context().clearCookies()` then `signIn(page, role)`; logs `Signing in as <role> demo account`.
  - `deleteTestNotices(since: string): Promise<number>`: deletes `notification` rows with `user_id` in `demoUserIds()` and `created_at >= since`; returns the count.
  - `leftoverNotices(since: string): Promise<number>`: counts the same rows.

- [ ] **Step 1: Write the failing test** `tests/e2e/handoffs/helpers.spec.ts`:

```ts
test("handoff helpers: switch users and clean up without sending anything", async ({ page }) => {
  const since = await startHandoff();
  expect(Date.parse(since)).not.toBeNaN();
  expect(await demoUserIds()).toHaveLength(6);
  await actAs(page, "student");
  await expect(page).toHaveURL(/\/student/);
  await actAs(page, "coordinator");
  await expect(page).toHaveURL(/\/coordinator/);
  expect(await deleteTestNotices(since)).toBe(0);
  expect(await leftoverNotices(since)).toBe(0);
});
```
- [ ] **Step 2: Run it to see it fail** (local build running): `npx playwright test tests/e2e/handoffs/helpers.spec.ts`. Expected: FAIL, module `./handoff` not found.
- [ ] **Step 3: Implement `tests/e2e/handoffs/handoff.ts`** with the five functions above.
- [ ] **Step 4: Run it to see it pass.** Same command. Expected: 1 passed. Then `npx tsc --noEmit` (known old errors only in `tests/demo-data.test.ts` lines 140 and 142) and `npm run lint` (0 errors).
- [ ] **Step 5: Commit (on aike's OK)**

```bash
git add -- tests/e2e/handoffs/handoff.ts tests/e2e/handoffs/helpers.spec.ts tests/e2e/helpers.ts
git commit -m "test(walkthrough): handoff helpers: switch user, clean up and count test notices (PLT-4)" -- tests/e2e/handoffs/handoff.ts tests/e2e/handoffs/helpers.spec.ts tests/e2e/helpers.ts
```

### Task 5: Sweep one function's pages

**Files:**
- Modify: `tests/e2e/sweep.spec.ts` (untracked, half built; commit with this task)

**Interfaces:**
- Produces: env `SWEEP_PAGES` (comma-separated paths); when set, only those paths of `SWEEP_ROLES` are swept. Output stays `tour-shots/<role>/sweep.json`.

- [ ] **Step 1: Add the filter.** Paths in `SWEEP_PAGES` that are not in the role's `PAGES` list are still swept (a function's detail page may not be in the menu). If the filtered list is empty, `test.skip` with "SWEEP_PAGES matched no page".
- [ ] **Step 2: Run it on one function** (local build): `$env:SWEEP="1"; $env:SWEEP_ROLES="student"; $env:SWEEP_PAGES="/student/companies"; npx playwright test tests/e2e/sweep.spec.ts`. Expected: passes (findings never fail it); `tour-shots/student/sweep.json` lists only `/student/companies` rows.
- [ ] **Step 3: Run it with a filter that matches nothing**: `$env:SWEEP_PAGES=""` with `SWEEP_ROLES="student"` sweeps all; `$env:SWEEP_PAGES=" , "` → 1 skipped with the message.
- [ ] **Step 4: Commit (on aike's OK)**

```bash
git add -- tests/e2e/sweep.spec.ts
git commit -m "test(walkthrough): the sweep, with SWEEP_PAGES for one function's pages (PLT-4)" -- tests/e2e/sweep.spec.ts
```

### Task 6: Wire it into the project instructions

**Files:**
- Modify: `CLAUDE.md` (only the lines aike approves), `docs/practicumsystem-handoff.md` (next steps)

- [ ] **Step 1: Ask aike decision 1** (spec section 6): does the OK for a handoff test cover its later runs? If yes, propose the exact CLAUDE.md 16 line: "**Handoff tests** (2026-12-13): aike's OK when a handoff test is added covers its later runs; each run deletes the notices it sent and fails if any is left."
- [ ] **Step 2: Propose the CLAUDE.md section 0 line**: "Walking a role or function: `/walk <role> <function>`; the method is `docs/walkthrough/METHOD.md`." Add each line only on aike's yes.
- [ ] **Step 3: Ask aike decision 2** (first use: the Student handoffs) and write the answer as next step 1 in the handoff.
- [ ] **Step 4: Run the checks**: `npm run build`, `npm run lint`, `npm test`. Expected: build OK, lint 0 errors, tests all pass.
- [ ] **Step 5: Commit (on aike's OK)** with a note `docs/changes/2026-12-13-walkthrough-system.md` (what was built, what was verified, what was not).
