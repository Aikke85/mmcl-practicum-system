# Package 6: Prove the unproven (implementation plan)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Prove four built features with one saved browser test each, so DUR-1, DUR-2 (terms part), DUR-5 and DUR-14 can be marked ✅.

**Architecture:** Tests only, no product code. Each task adds one Playwright spec in `tests/e2e/` that drives the real pages as the right demo account, checks the database with the server key (`db` in `helpers.ts`), and puts every row it touched back in `afterAll`. If a test exposes a bug, stop and fix it under systematic debugging; a fix is then part of that task.

**Tech Stack:** Playwright (`@playwright/test`, Edge on the PC), Supabase JS (server key), Next.js 15 production build (`npm run build && npm start`).

**Spec:** `docs/system-definition.md` section 4: rows DUR-1, DUR-2, DUR-5, DUR-14 ("Done means" column); roadmap package 6 in `docs/superpowers/plans/2026-11-27-defense-roadmap.md`.

## What exists already (checked 2026-11-30)
- `lifecycle.spec.ts` already saves an MOA as OSPGE (test "OSPGE adds a partner company, then its active MOA") and a supervisor's "Confirm acceptance" (test "coordinator deploys the student; supervisor confirms the acceptance"), but only checks the database, not what the pages show. Postings as OSPGE, CSV import, password reset and terms are not in any spec.
- Actions under test: `importStudents`, `resetPassword` (`app/coordinator/actions.ts`, page `/coordinator/accounts`); `saveTerm`, `setCurrentTerm` (same file, page `/coordinator/settings?tab=programs`, admin only); `confirmAcceptance` (`app/hte/actions.ts`, page `/hte`); `saveMoa`, `savePosting` (`app/companies-actions.ts`, pages `/coordinator/moa`, `/coordinator/postings`).

## Global Constraints
- Synthetic data only (CLAUDE.md section 7). Names and emails start with `E2E-` / `e2e.`, plus a per-run suffix `Date.now().toString(36)`.
- Every spec cleans up in `afterAll`, even after a failed test. `audit_log` rows stay (they refuse deletes).
- `test.describe.configure({ mode: "serial" })`, follow the style of `pre-practicum.spec.ts` and `sections.spec.ts` (`signIn`, `submit`, `expect(r.error, \`server said: ${r.error}\`).toBeNull()`).
- The e2e password is set in the shell for one run only (`E2E_PASSWORD`), never written to a file.
- Run against a production build; stop the server and free port 3000 before `npm run build`.

## Review Focus
1. **Term switch left on after a failure:** the terms test makes a synthetic term current for every portal on the shared dev database. `afterAll` must call `db.rpc("set_current_term", { p_term_id: <original> })` before deleting anything, whatever happened.
2. **Placements made by the switch:** `setCurrentTerm` gives every active student a placement in the new term; `afterAll` deletes the placements of the synthetic term, then the term.
3. **Import line with an unknown section:** refused on its own while the other lines are created (Task 1 asserts the "Created 2." message names the bad line).
4. **Re-running an import:** already registered emails are skipped, not duplicated (Task 1).
5. **Old password after a reset:** sign-in with the import password must fail once the coordinator sets a new one (Task 1).

---

### Task 1: DUR-1, CSV import and password reset (`tests/e2e/accounts.spec.ts`)

**Files:** Create `tests/e2e/accounts.spec.ts`.

- [ ] **Step 1: Write the spec** as the coordinator (`ACCOUNTS.coordinator`), program from `practicum_coordinator.program_id`.
  - `beforeAll`: insert a section `E2E-ACC-<run>` for that program and the current term (`section` table: `program_id`, `term_id`, `name`).
  - Test "imports students from pasted CSV lines, refuses an unknown section, skips repeats": on `/coordinator/accounts`, fill `[name=rows]` with three lines: `E2E Import One <run>, e2e.imp1.<run>@example.com, E2E-<run>-1` / `E2E Import Two <run>, e2e.imp2.<run>@example.com, E2E-<run>-2, E2E-ACC-<run>` / `E2E Import Three <run>, e2e.imp3.<run>@example.com, E2E-<run>-3, NO-SUCH-<run>`; fill the import form's `[name=password]` with a synthetic `E2e-imp-<run>`; click "Import". Assert `error` starts with `Created 2.` and contains `e2e.imp3.<run>@example.com: no section named "NO-SUCH-<run>" this term`. Database: `users` has rows for imp1 and imp2 (role `student`, status `active`), none for imp3; imp2's current-term placement has `section_id` = the E2E section; imp1's has `null`. Re-import the first two lines: `ok` = `Created 0 student accounts. Skipped 2 already registered.`
  - Test "resets a password by hand; only the new one signs in": in the imp1 row of the accounts table, open "Reset password", fill "New password" with `E2e-new-<run>`, click "Set". `ok` = `Password reset. Share the new temporary password with the user.` In a fresh context, `signIn(page, imp1Email, newPassword)` lands outside `/login`; a second fresh context with the import password stays on `/login`.
  - `afterAll`: for the three emails, delete placements (and notifications linked to them), `student`, `users`, then `db.auth.admin.deleteUser`; delete the E2E section.
- [ ] **Step 2: Run** `npx playwright test tests/e2e/accounts.spec.ts` on a production build. Expected: 2 passed. If a step fails on product behavior, debug before changing the test.

### Task 2: DUR-2 terms (`tests/e2e/terms.spec.ts`)

**Files:** Create `tests/e2e/terms.spec.ts`.

- [ ] **Step 1: Write the spec** as `admin`.
  - `beforeAll`: remember the current `term_id`.
  - Test "admin adds a term, makes it current, and switches back": on `/coordinator/settings?tab=programs`, fill "New term name" `E2E-TERM-<run>`, "Make it current?" = No, click "Add term"; `ok` = `E2E-TERM-<run> added.`; database: term exists, `is_current` false. Click "Make current" in that term's row (accept the confirm dialog); `ok` starts with `Current term changed.`; database: exactly one current term and it is the E2E term; the row shows the "Current" pill. Then click "Make current" on the original term's row; database: the original is current again.
  - `afterAll`: `rpc("set_current_term", original)` if it is not current; delete `placement` rows with the E2E `term_id`, then the term.
- [ ] **Step 2: Run** the spec. Expected: 1 passed, and afterwards `select count(*) from term where is_current` = 1 and it is the original.

### Task 3: DUR-5 confirm acceptance, both sides (`tests/e2e/acceptance.spec.ts`)

**Files:** Create `tests/e2e/acceptance.spec.ts`.

- [ ] **Step 1: Write the spec** on demo Gian (`DEMO.gian`, supervisor NorthPeak = `hte`).
  - `beforeAll`: remember Gian's `acceptance_confirmed_at`, then set it to `null`; note the start time.
  - Test "the supervisor confirms Gian's acceptance; the placement shows it": as `hte` on `/hte`, click "Confirm acceptance" in the form holding `input[name=placement_id][value=<gian>]` (accept the dialog); `ok` = `Acceptance of Gian Student confirmed.` (match the name from the database, not hard-coded); database `acceptance_confirmed_at` set; that row now shows "Confirmed". As `coordinator` on `/coordinator/students/<gian>`: text `Company confirmed the acceptance on` is visible.
  - `afterAll`: restore the remembered value; delete notifications titled `HTE confirmed the acceptance of <name>` created after the start time.
- [ ] **Step 2: Run** the spec. Expected: 1 passed.

### Task 4: DUR-14 MOA and posting as OSPGE (`tests/e2e/ospge.spec.ts`)

**Files:** Create `tests/e2e/ospge.spec.ts`.

- [ ] **Step 1: Write the spec** as `ospge`.
  - `beforeAll`: insert company `E2E-OSP-<run>` (`hte_company`: `name`, `address`).
  - Test "OSPGE saves an MOA and a posting for a company": on `/coordinator/moa`, in the add form choose the company, status `active`, dates `2026-01-10` / `2028-01-10`, click "Add MOA"; `ok` = `MOA saved.`; database one `moa` row, `active`. On `/coordinator/postings`, choose the company, title `E2E-OSP-<run> Web Intern`, click "Publish posting"; no error; database one `internship_posting` with that title and `status` `open`. Both audit rows (`moa.create`, and the posting's action) have the OSPGE user as actor (check the audit table's actor column name in the migrations first).
  - `afterAll`: delete postings, MOAs, then the company.
- [ ] **Step 2: Run** the spec. Expected: 1 passed.

### Task 5: Status, scoreboard, change note
- [ ] Run `npm test`, `npm run lint`, `npm run build`, then the four specs plus `access.spec.ts` and `lifecycle.spec.ts` on the production build.
- [ ] In `system-definition.md`: mark DUR-1, DUR-2, DUR-5, DUR-14 ✅ with date and spec names (only those whose spec passed), recount section 5. Mark roadmap package 6 ✅ if all four passed.
- [ ] Add `docs/changes/2026-11-30-prove-the-unproven.md`; update the status README "Last checked". Commit and push only on aike's OK (via `/handoff`).
