# 2026-11-21 · Coordinator read-only Partner companies page

Approved by the owner (aike) on 2026-11-21 as concern 3 of the coordinator review. It is a read-only exception to the 2026-11-10 decision "companies belong to the OSPGE": the OSPGE still owns and edits companies and MOAs; coordinators can only view them.

## Why
- Coordinator interview (Ma'am Sude): her first wish was the official list of approved companies, which program chairs should see once the OSPGE has it.
- Paper: in pre-practicum the coordinator "provides the list of companies with active MOAs".
- Since 2026-11-10 the coordinator saw MOA status only inside an endorsement request.

No MOA validity rule is added: "active / pending / expired / no MOA" and the expiry check are the same as the OSPGE MOA page (`moaStatus` in `lib/db.ts`; matrix row H-4 is still pending).

## What changed
- **New page `/coordinator/partners` ("Partner companies")**, menu group "Partners" after Faculty Assignment. Coordinator and admin (`requireStaff`); OSPGE, students and supervisors are refused. The admin menu hides it because admins already have the editable Companies and MOA pages.
- One table from `listCompanies()` (latest MOA per company): company and skill tags, industry, city, MOA status, date signed, expiry date. Filter chips with counts: Active MOA (default), MOA pending, MOA expired, No MOA, All.
- No forms, no contact details, no ratings and no trainee counts. Students placed per company is concern 4 and HTE comments are concern 7.
- Nothing on the page writes to the database.

## Files
- `app/coordinator/partners/page.tsx` (new)
- `components/layout/RoleShell.tsx` (menu item; hidden for admin)
- `tests/e2e/partners.spec.ts` (new)

## Checks run (2026-11-21, on the PC, branch `uat/coordinator-partners`)
- `npx tsc --noEmit`: exit 0. `npm run lint`: 0 errors, 1 pre-existing warning. `npm test`: 34 passed, 0 failed.
- `npm run build`: succeeded (`/coordinator/partners` listed).
- Signed in as the demo coordinator on the production build: the page showed Active 3, Pending 3, Expired 1, No MOA 1, All 8, the same as a direct count of `hte_company` + latest `moa` in `practicum-dev`.
- `tests/e2e/partners.spec.ts`: 8/8 (default filter, All matches the DB count, no forms, menu link, coordinator still refused `/coordinator/companies`, student/hte/ospge refused, axe + no sideways scroll on desktop and phone).
- Full e2e suite (`npx playwright test --timeout 240000`): 138 passed, 0 failed (19.3 min).
- Open: three test companies show to coordinators under Pending / No MOA / All ("RETEST Admin Company (synthetic)", "RETEST OSPGE Company (synthetic)", "Laguna Tech Startup Inc. (test)"). Clean-up needs aike's go.
