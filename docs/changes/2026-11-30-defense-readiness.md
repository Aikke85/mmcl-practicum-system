# 2026-11-30: Defense readiness, first part (package 7: PLT-1, full e2e run, live database check)

Plan: `docs/superpowers/plans/2026-11-30-defense-readiness.md`. Commit `db1c517` on `feature/coordinator` (pushed 2026-11-30).

## What changed
- `tests/e2e/a11y.spec.ts` now covers every menu page of all six roles (64 pages, each at 390 px and 1440 px). Each page must pass axe WCAG 2.2 AA, must not scroll sideways, and must have no script errors. New tests:
  - **Menu guard (one per role):** reads the real sidebar menu and fails if a link is not in the test list. Seen failing with `/faq` left out on purpose.
  - **Phone menu (one per role):** the "More" sheet opens, every link is visible, and nothing scrolls sideways.
  - **Print:** "report table fits the printed page".
- **Bug fixed, coordinator Reports print:** on A4 the last three columns were cut off. The table has `min-w-[1000px]` inside a scrolling box, and paper cannot scroll. Fix on `app/coordinator/reports/page.tsx` only: `@page { size: A4 landscape }`, `print:min-w-0`, `print:overflow-visible` and `print:px-1` on the cells. The test failed at 332 px, then passed; checked by eye as a PDF (all 12 columns).
- The OSPGE Company ratings print was checked by eye as a PDF. It is fine and was not changed.

## Checks (2026-11-30, production build)
- `a11y.spec.ts` 143/143 (17 min).
- **Full e2e suite in one run:** 270/271 (40.6 min). The one failure was `access.spec.ts` "coordinator is refused /coordinator/settings", a `networkidle` timeout after the page loaded; the raw-data check passed. It did not reproduce: 6/6 alone, and 88/88 with acceptance and access run twice in order. See lessons-learned.
- **Dev database after the run:** one current term, no E2E rows.
- **Live database:** the Vercel site uses `practicum-dev` (aike). 13/13 migrations match the repo, and the columns packages 3 and 4 need exist.
- `npm run build` OK, `npm run lint` 0 errors (1 old warning), `npm test` 77/77.

## PLT-2 (2026-12-02)
- Vercel dashboard, aike signed in and Claude read it: production is `15fb9eb` (latest on `feature/coordinator`), Ready. `db1c517` also shows Ready.
- `https://mmcl-practicum-system.vercel.app/login` renders; no console errors (one Feature-Policy/Permissions-Policy header warning).
- `npm run build` OK, `npm run lint` 0 errors (1 old warning), `npm test` 77/77. e2e not rerun (no code changed).
- Scoreboard 49/49; package 7 requirements done.

## Not done
- Sign-in once per role on the live site (plan Task 3 step 4): not done, aike holds the password.
- Task 4, demo data: waiting on aike's decision about whether the seed scripts should create sections.
- The dev database holds "RETEST …" comments from the UAT retest; they show on both printed pages.
