# Package 7: Defense readiness (implementation plan)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Prove PLT-1 (every menu page works at phone width) and PLT-2 (the defense version runs on Vercel, latest commit, green). Run the whole e2e suite in one go and settle the demo data, so 49/49 Must requirements are ✅ and nothing reaches the defense unverified.

**Architecture:** This is mostly tests and checks. `a11y.spec.ts` grows to cover every menu item of every role, and gets a guard that fails when a menu link is missing from its list. Product code changes only where a page fails a check. Those are targeted layout fixes, made under systematic debugging and kept inside the task that found them. PLT-2 is checked by aike in the Vercel dashboard, plus a read-only check that the database the live site uses has the columns the code needs.

**Tech Stack:** Playwright with `@axe-core/playwright` (Edge on the PC), a Next.js 15 production build (`npm run build && npm start`), Supabase (MCP `list_migrations` / `execute_sql`, read-only), Vercel.

**Spec:** `docs/system-definition.md` section 4, rows PLT-1 and PLT-2 ("Done means": *Every menu page checked at phone width*; *Vercel production shows the latest commit, green*). Also roadmap package 7 in `docs/superpowers/plans/2026-11-27-defense-roadmap.md`.

## What exists already (checked 2026-11-30)
- `tests/e2e/a11y.spec.ts` runs axe (WCAG 2.2 AA), a sideways-scroll check (`scrollWidth - clientWidth <= 0`) and a no-script-errors check, at 1440×900 and 390×844, over a `PAGES` list per role.
- Menus are in `components/layout/RoleShell.tsx` (`NAV`, `studentItems`, the admin `flatMap`). `/messages` is filtered out (`MESSAGING_ENABLED` is off).
- Menu pages **missing** from `PAGES`:
  - adviser: `/profile`, `/faq`
  - hte: `/profile`, `/faq`
  - coordinator: `/coordinator/grades`, `/coordinator/faculty`, `/coordinator/partners`, `/coordinator/notifications`, `/coordinator/checklist`, `/profile`, `/faq`
  - ospge: `/coordinator/companies/ratings`, `/profile`, `/faq`
  - admin: the Settings tabs `checklist`, `evaluation`, `assessment` (only the default `programs` tab is listed), plus the admin-only menu (coordinator pages with companies, MOA and postings, and no partners or checklist)
  - student: `/faq`
- The full suite (18 specs) has not run in one go since before `d581d7a`.
- `scripts/seed.mjs` writes the demo students' section as text (`"BSIT-4A"`). It does not create `section` rows or set `placement.section_id`. Whether it should is open decision ⏸ (handoff, 2026-11-27).
- The live Vercel URL and the Supabase project its environment uses are not recorded in the repo.

## Global Constraints
- Synthetic data only (CLAUDE.md section 7). Nothing in this package adds real names.
- Set `E2E_PASSWORD` in the shell for one run only. Never write it to a file.
- Run e2e against a production build. Stop the server and free port 3000 (`Get-NetTCPConnection -LocalPort 3000 -State Listen`) before `npm run build`.
- Never type the demo password into the live (production) site. PLT-2 is checked from the Vercel dashboard (aike) and by loading the public sign-in page only.
- Layout fixes are Tailwind class changes on the failing element only, with no redesign (CLAUDE.md section 8). Each fix needs the failing check first, then the passing check.
- Commit only on `feature/coordinator`, and only after aike's OK. Push only after aike's OK.

## Review Focus
1. **A menu item added later and never checked:** the guard test in Task 1 reads each role's real menu links and fails on any link not in `PAGES`.
2. **The phone menu itself:** at 390 px the menu button opens the drawer. Every item is visible and the page does not scroll sideways while the drawer is open (Task 1, one test per role).
3. **Wide tables at phone width:** a table may scroll inside its own box. The page itself must not scroll sideways (the existing `scrollWidth` check on `document.documentElement`, now on every menu page).
4. **Placed vs. not placed student:** the student menu changes order once placed (`studentItems`). Demo Gian is placed, so the guard covers the placed menu. The unplaced menu holds the same links, so no separate test.
5. **Leftovers after the full run:** after Task 2, exactly one term has `is_current`, and no `E2E-` rows remain in `users`, `section`, `term`, `company` or `posting` (SQL check in Task 2).

---

### Task 1: PLT-1, every menu page at phone width (`tests/e2e/a11y.spec.ts`)

**Files:** Modify `tests/e2e/a11y.spec.ts`. Modify any page or component that fails (fixes only).

- [ ] **Step 1: Extend `PAGES`** with every missing page listed above. Add `/faq` to every role, and `/profile` to adviser, hte, coordinator, ospge and admin. Admin's list becomes its whole menu: the coordinator pages except `/coordinator/partners` and `/coordinator/checklist`, the OSPGE pages (companies, ratings, MOA, postings), and `/coordinator/settings` with `?tab=checklist|evaluation|assessment`. Build it from the coordinator and ospge arrays, not by copying them, so the lists cannot drift apart. This is about 64 pages × 2 viewports. Name each test by its path with `[Gian]` for the demo id, as now.
- [ ] **Step 2: Add the guard test** `"<role> menu: every link is checked"`, run once per role at 1440×900. Sign in, collect the `href`s of the links in the desktop sidebar menu (`RoleShell` renders them through `AppShell`; select the sidebar's `nav a[href]`), drop query strings and anchors, then `expect(missing).toEqual([])`, where `missing` = menu hrefs not in `PAGES[role]` (compare paths only).
- [ ] **Step 3: Add the phone-menu test** `"<role> phone menu opens without sideways scroll"`, run once per role at 390×844, on the role's home page. Click the menu button (find it by its accessible name in `AppShell.tsx`). Check that every menu link is visible and that `scrollWidth - clientWidth <= 0`.
- [ ] **Step 4: Run** `npx playwright test tests/e2e/a11y.spec.ts` on a production build. Expected before fixes: the guard passes and some new pages may fail. List each failure: page, check (axe rule / sideways px / script error), element.
- [ ] **Step 5: Fix each failure** at its cause (systematic debugging). Typical fixes are `min-w-0`, `overflow-x-auto` on a table wrapper, `flex-wrap`, or `break-words` on the element axe or the scroll check names. Rerun the single failing test after each fix.
- [ ] **Step 6: Run** the whole `a11y.spec.ts` again. Expected: all passed, desktop and phone, all roles. Record the count.
- [ ] **Step 7: Check by eye** at 390 px in the browser pane: the coordinator's Reports print preview and the OSPGE Company ratings print. These are not menu pages, but the handoff lists them as unverified since the global print change. Note what you see. Fix only if broken.
- [ ] **Step 8: Mark PLT-1 ✅** in `docs/system-definition.md` with the date and proof (`a11y.spec.ts` N/N, menu guard 6/6, phone menu 6/6).

### Task 2: Full e2e suite in one run

**Files:** none, unless a spec exposes a bug (fixed in this task under systematic debugging).

- [ ] **Step 1: Build and start:** `npm run build`, then `npm start` in the background. Port 3000 must be free first.
- [ ] **Step 2: Run** `npx playwright test` (all 18 specs plus the extended a11y). Do not run during a demo: `terms.spec.ts` switches the current term for about 15 seconds.
- [ ] **Step 3: For each failure:** rerun that spec alone. If it passes alone, look for order dependence on shared data (one spec's leftovers breaking the next). Fix the spec's setup or cleanup, not the order. If it fails alone too, treat it as a product bug.
- [ ] **Step 4: Leftover check** with `execute_sql` on `practicum-dev` (read-only): `select count(*) from term where is_current` = 1, and zero rows with names or emails starting `E2E`/`e2e.` in `users`, `section`, `term`, `company`, `posting`. Delete leftovers only with aike's OK.
- [ ] **Step 5: Record** the total and the run time in the change note (Task 5). Expected: every test passed in one run.

### Task 3: PLT-2, the defense version on Vercel

**Files:** none.

- [ ] **Step 1: ⏸ Ask aike** for the live Vercel URL and which Supabase project its environment uses (`practicum-dev` or another). Record both in `docs/status/system-facts.md` (the URL and the project name, never keys).
- [ ] **Step 2: Migration check** on that project (`list_migrations`, plus `execute_sql` `select column_name from information_schema.columns where ...`): `users.phone_enc`, `placement.qualified_*` and `student_hte_preference.answered_at` exist, and the migrations list matches `supabase/migrations/`. If something is missing, stop and tell aike. Applying a migration to it needs aike's OK.
- [ ] **Step 3: ⏸ Push** Tasks 1 and 2 with aike's OK. aike then opens the Vercel dashboard. Expected: the production deployment is the pushed commit and its status is Ready (green). Ask aike to paste the commit hash shown.
- [ ] **Step 4: Load** the live URL's `/login` in the browser pane (no sign-in). Expected: the sign-in card renders and there are no console errors. aike signs in once per role and opens one page each (the demo password stays with aike).
- [ ] **Step 5: Mark PLT-2 ✅** with the date, the commit hash and "Vercel Ready, checked by aike".

### Task 4: Demo data (⏸ waits on aike's answer: "should the seed scripts create sections?")

**Files:** Modify `scripts/seed.mjs`. `scripts/uat-data.mjs` only if aike says so too.

- [ ] **Step 1 (only on yes):** in `seed.mjs`, for each distinct `(program, section name)` in `students`, upsert a `section` row (`program_id`, `term_id` = current term, `name`) and set that student's current-term `placement.section_id`. It must be idempotent: a second run creates nothing new (look up by `program_id, term_id, name` first).
- [ ] **Step 2: Run** `npm run seed:demo` twice on `practicum-dev` (aike's OK first, since it writes to the shared database). Check with SQL: the sections `BSIT-4A` and `BSCS-4A` exist once each, and Gian's and Carlo's placements point to them. Then run `sections.spec.ts` and `map.spec.ts` again (they filter by section). Expected: both pass.
- [ ] **On no:** record the decision in `docs/status/to-build-and-decisions.md` and skip this task.

### Task 5: Close the package

**Files:** `docs/system-definition.md` (section 5 scoreboard), `docs/superpowers/plans/2026-11-27-defense-roadmap.md` (package 7 ✅), `docs/status/README.md`, `docs/status/features-by-role.md` (phone column or note), `docs/changes/2026-11-30-defense-readiness.md` (new; rename to the finishing date).

- [ ] **Step 1: Recount** the scoreboard: Security and platform 5/5, total 49/49 (only if PLT-1 and PLT-2 are both ✅ in this session).
- [ ] **Step 2: Mark** roadmap package 7 ✅ with the date and proof.
- [ ] **Step 3: Fix the stale line** in `docs/status/README.md`: package 6 is committed in `715832a`, not "not yet committed". Update "Last checked".
- [ ] **Step 4: Write the change note:** what was checked, the counts, each layout fix (page, cause, change), what stays unverified.
- [ ] **Step 5: Checks:** `npm run build`, `npm run lint` (0 errors), `npm test` (77/77 or more). Then `/handoff`, and commit and push on aike's OK.
