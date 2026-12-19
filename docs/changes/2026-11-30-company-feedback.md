# 2026-11-30 · Company feedback (POST-8, POST-10, DUR-19)

Roadmap package 5 of `docs/superpowers/plans/2026-11-27-defense-roadmap.md`. Plan: `docs/superpowers/plans/2026-11-30-company-feedback.md`. POST-10 scope as in system-definition section 7: the adviser's mark stays on each visit log ("Endorse next batch"); the new part is a per-company summary the OSPGE can see.

## Why
- POST-8: the OSPGE had ratings only as one table row per company on Companies (comments hidden under "Details / edit"), nothing printable per company.
- POST-10: the OSPGE saw yes / no counts only, not which adviser said what.
- DUR-19: the adviser's and coordinator's view of a student's company evaluations existed but was never proven.

## What changed
- **`lib/company-ratings.ts`** (new, unit tested in `tests/company-ratings.test.ts`, 5 tests): `consolidateRatings` (per company with trainees: student rating of the company with per-item averages, student comments, supervisor rating of trainees, adviser comments, supervisor feedback recorded at visits, yes / no / undecided counts), `criterionAverages`, `latestRecommendations` (each adviser's latest mark).
- **`lib/reports.ts`:** `companyRatings(termId | null)` loads the data (null = every term).
- **`/coordinator/companies/ratings`** (new, OSPGE and admin via `requireCompanyStaff`): term filter (default current term, or "Every term"), MOA filter, one section per company, Print button. Coordinators stay out (companies pages are the OSPGE's, owner decision 2026-11-10); they keep Reports > "Feedback on HTE" with the same counts.
- **Menu and link:** "Company ratings" in the OSPGE menu (admins inherit it under Companies) and a button on the Companies page.
- **Printing, every page:** `AppShell.tsx` hides the top bar and menus when printing and lets the page run past one screen (before, printing captured only the visible screen); `globals.css` prints on white. This also affects the coordinator's Reports print, which was not re-checked by eye.
- No migration, no new dependency, nothing new written to the database.

## Verified (2026-11-30)
- `npm test` 77/77 (5 new), `npm run lint` 0 errors (1 old warning), `npm run build` OK.
- `tests/e2e/company-feedback.spec.ts` 12/12 on a production build: the OSPGE sees NorthPeak with the database's average and the yes / no / undecided counts from the visit logs; companies without trainees are left out; in print media the menus, filters and Print button are hidden, `main` does not clip, each company but the last ends its page, the background is white; menu item and Companies link; admin opens it; coordinator, adviser, student and supervisor are refused; the adviser and coordinator see Gian's two evaluations with the database's averages (DUR-19); axe clean and no sideways scroll at desktop and phone width.
- A PDF rendered from the page (Chromium, A4) was checked by eye: two white pages, one per company, no menus, no blank page.
- `access.spec.ts` and `dashboard.spec.ts` 48/48 after the shell change (run before the white-background CSS, which only applies to print).

## Not done / unverified
- Not checked on the live Vercel deployment (not pushed).
- Printing from a real browser's print dialog was not tried; only Chromium's PDF render.
- `a11y.spec.ts` was not run and does not list the new page (its own axe check is in the new spec).
- Demo data has one company with evaluations; ratings with several advisers or a "no" mark are covered by unit tests only.
