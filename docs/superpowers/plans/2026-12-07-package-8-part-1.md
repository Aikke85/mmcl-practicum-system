# Package 8 part 1: role review gaps (plan, 2026-12-07)

Requirements: PRE-10, DUR-20, DUR-21, DUR-22 (`docs/system-definition.md`). DUR-23 was dropped by aike on 2026-12-07 (see the definition, section 3 and 4).
Decisions agreed with aike in this session, one question at a time. Calls marked **(Claude)** are mine, for aike to check.

## Decisions
- **DUR-23 dropped.** The supervisor writes the training plan outside the system and gives it to the student; the student uploads it; the coordinator approves or returns it; it is kept for the portfolio. The supervisor is not part of this in the system. The supervisor's "must not" becomes "see school documents". Not built: blocking deployment until the training plan is approved (aike mentioned it as practice; the matrix still lists the training plan's timing as pending).
- **PRE-10:** one search box at the top of the student's Companies page. It matches company name, industry, city, address and description, and posting title, description and skill tags. The company list, the postings and the map pins narrow together. Skill and work-setup filters stay with the postings.
- **DUR-20:** an adviser **Forms** page with two separate lists: "Your forms" (adviser forms) and "Your students' forms" (the checklist items' blank forms, for the adviser's program plus all-program items). Adviser forms are a new list in Settings, uploaded by the admin, for one program or all. Students never see them.
  - **(Claude)** the coordinator sees adviser forms on the read-only Checklist and documents page and can download or send them to their advisers; they don't upload.
  - **(Claude)** a new table `adviser_form`, not a flag on checklist items: checklist items show on the student's tracker, so an adviser form there would become a student step. Download through a new route `/api/adviser-forms/<id>`, refused for students.
- **DUR-21:** a Section column on the adviser's student list; "—" when none.
- **DUR-22:** supervisor **Announcements** page, like the adviser's. A "To" choice: all current trainees, or one trainee. One-way; messaging stays off.

## Tasks
1. Definition: drop DUR-23 (section 3a, requirement row marked dropped, scoreboard 49/55), roadmap package 8 text.
2. DUR-21: `app/faculty/page.tsx` column from `PlacementRow.section`.
3. DUR-22: `postTraineeAnnouncement` in `app/hte/actions.ts`; `app/hte/announcements/page.tsx`; menu item in `RoleShell.tsx`.
4. PRE-10: pure helper `lib/company-search.ts` (`companyMatches`, `postingMatches`) with unit tests `tests/company-search.test.ts`; wire into `app/student/companies/page.tsx`.
5. DUR-20: migration `adviser_form` (RLS on, no policies, revoke from anon/authenticated); `listAdviserForms` in `lib/db.ts`; upload/remove/send actions in `app/coordinator/forms-actions.ts`; Settings "Adviser forms" tab; download route; `app/faculty/forms/page.tsx`; menu item; coordinator Checklist page section.
6. Browser tests: `tests/e2e/role-gaps.spec.ts` (one test per requirement, synthetic names `E2E-RG-*`, cleaned up after); add the new pages to `a11y.spec.ts`.
7. Checks: build, lint, `npm test`, the new spec and the a11y spec for the new pages.

## Done means (from the definition)
- PRE-10: typing a city in the Companies search shows only companies there.
- DUR-20: adviser opens Forms from the menu and downloads a form the admin uploaded.
- DUR-21: Section column on the adviser's student list.
- DUR-22: supervisor posts; only their trainees see it (and, for "one trainee", only that trainee).
