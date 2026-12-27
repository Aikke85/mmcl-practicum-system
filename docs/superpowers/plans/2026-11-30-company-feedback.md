# Package 5: company feedback (POST-8, POST-10, DUR-19)

Date: 2026-11-30. Requirements in `docs/system-definition.md`:
- **POST-8** Consolidated company ratings: per company, average rating and comments, printable, for the OSPGE's MOA review. Done means: one page per company with averages and comments; prints cleanly.
- **POST-10** Adviser recommends (or not) the company for the next batch. Done means: adviser marks a recommendation per company; coordinator and OSPGE see it. Scope call (section 7): keep the per-visit "Endorse next batch" mark; the gap is a per-company summary the OSPGE can see.
- **DUR-19** Company evaluation results visible to the coordinator and the adviser. Done means: both can see the results for their students.

## Today (checked in the code, 2026-11-30)
- OSPGE's `/coordinator/companies` table shows host average, supervisor average and yes/no endorsement counts (all terms), with comments inside "Details / edit". Not printable, no per-criterion averages, no per-adviser recommendation.
- Coordinator's Reports > "Feedback on HTE" is one table row per company for a term (CSV and print). The coordinator cannot open companies pages (owner decision 2026-11-10), which stays so.
- Adviser's `/faculty/students/[id]` "Evaluations" section already shows the supervisor's evaluation and the student's rating of the company; the coordinator's student page does the same. Never proven by a test.

## Design
- **Pure helper** `lib/company-ratings.ts` (`consolidateRatings`): input companies, placements (id, company, adviser), evaluations, visits, criteria and adviser names; output one entry per company with trainees: student host rating (average, count, per-criterion averages), student comments, supervisor rating of trainees (average, count), adviser comments, supervisor feedback recorded at visits, recommendation counts (yes / no / undecided) and each adviser's latest recommendation with its date. Companies without trainees in the chosen term are left out. Unit-tested in `tests/company-ratings.test.ts`.
- **Loader** `companyRatings(termId | null)` in `lib/reports.ts` (null = every term).
- **Page** `/coordinator/companies/ratings` (OSPGE and admin, `requireCompanyStaff`): term filter with "Every term" (default: current term), MOA filter like the coordinator report, one card per company, Print button. Print CSS: each company starts on a new page, controls hidden.
- **Links:** "Company ratings" item in the OSPGE menu (admins inherit it under Companies) and a link on the Companies page.
- **DUR-19:** no code; an e2e test proves the adviser and the coordinator see both evaluations for Gian.
- No migration. No new dependency. Nothing new is written to the database.

## Tasks
1. `lib/company-ratings.ts` + `tests/company-ratings.test.ts`.
2. Loader in `lib/reports.ts`, page `app/coordinator/companies/ratings/page.tsx`, menu item, link.
3. `tests/e2e/company-feedback.spec.ts` (read-only): OSPGE opens the page, sees NorthPeak with averages, comments and the recommendation summary; print media hides controls and breaks per company; coordinator, adviser, student and supervisor are refused; adviser and coordinator see Gian's two evaluations; axe and no sideways scroll at desktop and phone width.
4. Checks: `npm test`, lint, build, the new spec plus `access` on a production build.
5. Docs: change note, POST-8 / POST-10 / DUR-19 status, scoreboard, roadmap package 5, `features-by-role.md`.
