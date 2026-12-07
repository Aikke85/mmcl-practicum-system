# 2026-12-07 · Package 8 part 1: role review gaps

Plan: `docs/superpowers/plans/2026-12-07-package-8-part-1.md`. Decisions agreed with aike one at a time in this session.

## What changed
- **PRE-10, location search:** one search box at the top of the student's Companies page (`lib/company-search.ts`). It matches city, address, company name, industry, description, posting title and skills, and narrows the company list, the postings and the map together. Skill and work-setup filters stay on the postings.
- **DUR-20, adviser forms:** new table `adviser_form` (migration `20261207121749_adviser_forms`), Settings tab "Adviser forms" (admin uploads, for one program or all), adviser **Forms** page with "Your forms" and "Your students' forms" apart, an "Adviser forms" section on the coordinator's Checklist page (download, send to advisers), download route `/api/adviser-forms/<id>` (Encrypt-then-MAC; students and supervisors get 403).
- **DUR-21:** Section column on the adviser's student list.
- **DUR-22:** supervisor **Announcements** page; "To": all their current trainees or one.
- **DUR-23 dropped** (aike): the supervisor writes the training plan outside the system; the student uploads it and the coordinator reviews it. Definition, scoreboard (53/55) and roadmap updated.

## Checked (2026-12-07)
- `npm run build` OK, `npm run lint` 0 errors (1 old warning), `npm test` 83/83 (6 new).
- e2e `role-gaps.spec.ts` 4/4 on a production build against `practicum-dev`; the test rows were deleted afterwards (0 left; audit_log rows stay).
- e2e `a11y.spec.ts` for the adviser, supervisor and admin pages (new pages and the Settings "Adviser forms" tab included, phone and desktop, menu guards): 78/78; student and coordinator pages (Companies search and Checklist adviser forms included): 56/56. OSPGE pages and the Reports print check not rerun (not touched).

## Not done or not verified
- Blocking deployment until the training plan is approved: mentioned by aike as practice, not built (the matrix lists the training plan's timing as pending).
- The coordinator's Send for adviser forms has no browser test.
- `npm run backup` failed during a Supabase outage (Cloudflare 526); no backup was taken before the migration (additive only).
