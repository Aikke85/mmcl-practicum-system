# Practicum system status: read this first

This folder is the team's single list of **what works, what is built but not yet proven, and what is still missing** in the practicum system. Check it before you start any feature, so nobody rebuilds something that already exists.

Last checked: **2026-12-09** for the coordinator and adviser walkthroughs (PLT-4: route `loading.tsx` removed in both portals, adviser "to review" count, 3 stale coordinator e2e tests and the letter counter reset fixed; `npm test` 122/122, e2e `grade-sheet` + `access` 52/52, `lifecycle` 11/11; see `docs/changes/2026-12-09-coordinator-walkthrough.md` and `docs/changes/2026-12-09-adviser-walkthrough.md`); **2026-12-09** for the student walkthrough's remaining checks (full e2e 300/303 with 3 stale coordinator tests, live site serves `be8320d`; see `docs/changes/2026-12-08-student-walkthrough.md`); **2026-12-08** for walkthrough findings F3–F11 and F14 (demo data on `practicum-dev`, SIP print keeps words whole, no final-grade line before placement; `npm test` 112/112, e2e POST-7/POST-9 3/3; see `docs/changes/2026-12-08-f3-seed-fixes.md`); **2026-12-08** for the defense walkthrough fixes (PLT-4: test leftovers removed from `practicum-dev`, hours texts when a program's required hours are not set; see `docs/changes/2026-12-08-test-data-cleanup.md` and `docs/changes/2026-12-08-hours-not-set-texts.md`); **2026-12-08** for package 9 (PLT-3 defense demo data on `practicum-dev` via `npm run demo-data`, and grouped map pins: full e2e on the populated data 297/301 with the other 4 passing on rerun, `map.spec.ts` 9/9, axe on every map page 8/8, `npm test` 103/103; see `docs/changes/2026-12-08-demo-data.md`); **2026-12-08** for the full e2e suite in one run (300/300 on a production build of `f8ec099`, no test rows left on `practicum-dev`; see `docs/changes/2026-12-08-full-e2e-run.md`); **2026-12-07** for the coordinator's 4.7 proofs (DUR-2 section rename, PRE-4 orientation tick, PRE-9 and DUR-20 forms Send, POST-9 HTE feedback and honoraria reports, POST-7 SIP print, with a fix for the SIP report cut off in print: e2e `coordinator-proofs.spec.ts` 7/7 on a production build; see `docs/changes/2026-12-07-coordinator-proofs.md`); **2026-12-07** for the 4.7 proofs (DUR-1 staff accounts, DUR-7 attendance, DUR-8 journal reject and return, DUR-14 MOA renewal and posting close, PRE-5 search, PRE-6 proposal, MAP-7 adviser plain map: e2e `review-proofs` 3/3, `renewal-proofs` 2/2, `staff-accounts` 2/2, `proposal-proofs` 1/1, `map.spec.ts` plain map toggles 2/2 on a production build; see `docs/changes/2026-12-07-package-8-proofs.md`); **2026-12-07** for package 8 part 2 (DUR-24 a new term skips finished students, DUR-25 Settings: e2e `terms.spec.ts` 1/1 and `settings.spec.ts` 3/3, unit `term-placements.test.ts` 4/4; see `docs/changes/2026-12-07-package-8-part-2.md`); **2026-12-07** for package 8 part 1 (PRE-10 search, DUR-20 adviser forms, DUR-21 section column, DUR-22 supervisor announcements: e2e `role-gaps.spec.ts` 4/4, `a11y.spec.ts` 134/134 on the adviser, supervisor, admin, student and coordinator pages; migration `adviser_forms` on `practicum-dev`; see `docs/changes/2026-12-07-package-8-part-1.md`); **2026-12-07** for the role-by-role review (docs only: `system-definition.md` section 3a, new requirements PRE-10 and DUR-20 to DUR-25 not built yet, scoreboard 49/56; see `docs/changes/2026-12-07-role-review.md`); **2026-12-02** for the Vercel deployment (PLT-2: production `15fb9eb` Ready, live `/login` loads); **2026-11-30** (package 7, `db1c517`) for every menu page at phone width (PLT-1: `a11y.spec.ts` 143/143), the Reports row (print fix), the full e2e suite in one run (270/271, the one timeout not reproduced) and the live database facts in `system-facts.md` (the Vercel site uses `practicum-dev`, 13/13 migrations); **2026-11-30** for the CSV import, password reset, terms, confirm acceptance, OSPGE MOA and OSPGE postings rows in `features-by-role.md` (package 6, e2e passed on a production build, committed `715832a`), the Company ratings row in `features-by-role.md` (package 5, e2e passed on a production build), the staff Profile row in `features-by-role.md` (package 4, e2e passed on a production build) and the qualified mark, optional step scan, not-accepted list and company's-answer rows (package 3, committed and pushed @ `bda82b0`); **2026-11-27** for the Sections row in `features-by-role.md` (code @ `d7a6856`, e2e passed @ `38431d4`) and the company map rows (code and e2e @ `1907e4d`); everything else **2026-11-21**, against the PC's working tree (base commit `5facaa7` on local `uat/day2`, with uncommitted changes since 2026-11-16) and the live Supabase dev project `practicum-dev`. `feature/coordinator` @ `38431d4` was pushed 2026-11-27 (Vercel deploys it; its deployment shows Ready, seen 2026-12-02).

Work in progress from the last session: see [../practicumsystem-handoff.md](../practicumsystem-handoff.md).

## Files in this folder

| File | What it answers |
|---|---|
| [features-by-role.md](features-by-role.md) | For each of the 6 roles: every feature, its page, and its status. |
| [to-build-and-decisions.md](to-build-and-decisions.md) | What is not built yet, what is on hold, and which decisions aike still has to make. |
| [system-facts.md](system-facts.md) | Branches, database, deploy, test accounts, checks, and where the code for each part lives. |

## Status marks

| Mark | Meaning | What proves it |
|---|---|---|
| ✅ **Works** | Saves to or reads from Supabase, and someone tested it end to end. | A dated test in `docs/changes/` or a review file, or real rows in the live database. |
| 🟡 **Built, not proven** | The code saves to Supabase, but no recorded test has saved data through it. | Code only. Test it before you rely on it in a demo. |
| ⚠️ **Partly** | Works, with a known gap written next to it. | |
| ⬜ **Not built** | No page or no code for it. | |
| ⏸ **On hold** | Waiting on aike's decision or an institutional source. | |

**Mock data:** none. Every page in `app/` reads from Supabase through `lib/db.ts` and every form posts to a server action that writes to Supabase. The old mock prototype (`lib/coordinator-mock-data.ts`, `lib/data.ts`) only exists in the old copy in the project's shared folder, not in the real repo. The skill assessment *questions* are placeholders (see the Student table).

## How to use it

1. **Before you build something:** search `features-by-role.md` for it. If it is ✅ or 🟡, it exists. Read its code (the file is named) instead of writing a new one.
2. **Before a demo or defense:** only show ✅ features with confidence. Test 🟡 ones first.
3. **After you finish or test something:** update its row here in the same commit. Change the mark, add the date, and say what proved it (for example "saved as OSPGE on 2026-11-20, row appeared in `moa`").
4. **When a decision is made:** move it from "Open decisions" in `to-build-and-decisions.md` into the matching feature row, with the date and who decided.

Rule of thumb: a feature moves to ✅ only with evidence. "The page loads" is not proof that it saves.
