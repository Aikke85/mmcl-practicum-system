# Defense roadmap: closing the must-have gaps

**Spec:** `docs/system-definition.md` (approved by aike 2026-11-27). Scoreboard at start: 30 of 49 must-haves done; 12 partly; 7 missing.
**Deadline:** capstone defense, about mid-January 2027.

One package per session (CLAUDE.md: one feature or concern per session). Each package gets its own detailed plan in this folder when it starts. A package is finished when every requirement in it passes its "Done means" check and `system-definition.md` is updated with the new status and scoreboard.

| # | Package | Requirements | Why this order | Target |
|---|---|---|---|---|
| 1 | **Company map** | MAP-2 to MAP-7 | Largest gap (6 missing); aike calls it critical | ✅ 2026-11-27 (`1907e4d`) |
| 2 | **Sections** | DUR-2 | E-Practicum floor; the map and lists can filter by it afterwards | ✅ 2026-11-27 (`d7a6856`; `sections.spec.ts` 6/6). DUR-2 stays ⚠️ for its terms part, proven in package 6 |
| 3 | **Pre-practicum gaps** | PRE-1 qualified mark, PRE-3 optional scan on ticked steps, PRE-8 not-accepted list | Completes the pre stage | ✅ 2026-11-30 (`pre-practicum.spec.ts` 3/3) |
| 4 | **Profiles for every role** | DUR-16 | E-Practicum floor (every role had one) | ✅ 2026-11-30 (`profile.spec.ts` 7/7) |
| 5 | **Company feedback** | POST-8 ratings per company with comments (printable), POST-10 summary for the OSPGE, DUR-19 adviser view | Manuscript objective 3 | ✅ 2026-11-30 (`company-feedback.spec.ts` 12/12) |
| 6 | **Prove the unproven** | DUR-1 (CSV import, password reset), DUR-5 (confirm acceptance), DUR-14 (MOA and posting as OSPGE), DUR-2 terms | Built but never saved: one e2e test each | ✅ 2026-11-30 (`accounts` 2/2, `terms`, `acceptance`, `ospge` 1/1 each) |
| 7 | **Defense readiness** | PLT-1 every page at phone width, PLT-2 Vercel deploy, full e2e suite, demo data | Nothing ships unverified | ✅ 2026-12-02 for PLT-1 and PLT-2 (`a11y.spec.ts` 143/143; Vercel `15fb9eb` Ready). Full e2e 270/271 on 2026-11-30, timeout not reproduced; rerun 2026-12-08 after package 8: **300/300** (46 min, production build of `f8ec099`, `docs/changes/2026-12-08-full-e2e-run.md`). Demo data ⏸ (no requirement ID; waits on aike) |
| 8 | **Role review gaps** (added by aike 2026-12-07) | Part 1, build: PRE-10 location search, DUR-20 adviser forms, DUR-21 adviser section column, DUR-22 supervisor announcements (DUR-23 dropped by aike 2026-12-07). Plan: `2026-12-07-package-8-part-1.md`. Part 2, fix and prove: DUR-24 new term skips finished students, DUR-25 Settings tests, then the proofs in system-definition 4.7 | The role-by-role review (system-definition 3a) found these below what each role must do; small builds first, then the fix that needs "finished" defined | ✅ 2026-12-07. Part 1 ✅ 2026-12-07 (`role-gaps.spec.ts` 4/4). Part 2 (plan `2026-12-07-package-8-part-2.md`): DUR-24 and DUR-25 ✅ 2026-12-07 (`terms.spec.ts`, `settings.spec.ts` 3/3, `term-placements.test.ts`); 4.7 proofs 2026-12-07: adviser, student, supervisor, OSPGE and admin proven (`review-proofs`, `renewal-proofs`, `staff-accounts`, `proposal-proofs`, `map.spec.ts`) and the coordinator (`coordinator-proofs.spec.ts` 7/7, with the SIP print fix) |
| 9 | **Defense demo data** (added by aike 2026-12-08; replaces package 7's on-hold demo data task) | PLT-3: synthetic companies, students, advisers and sections at every stage; a remove option; full e2e suite on the populated data; a walkthrough of every role's menu pages | The defense is a live walkthrough: thin data hides the map colors, ratings and reports | ✅ 2026-12-08 (`docs/changes/2026-12-08-demo-data.md`) |
| 10 | **Defense walkthrough** (added by aike 2026-12-08) | PLT-4: a demo script following one student through every role, walked end to end on the live site; findings listed, fixes only on aike's OK | Top-down check of the story the panel will see; the automated tests check features one by one | Week of 2026-12-08 |

**Scoreboard after the role review (2026-12-07):** 49 of 56 must-haves done; 1 partly (DUR-25); 6 missing (package 8).

**Buffer:** the week of 2026-12-28 is kept free for slips.
**Later (not before the defense unless time is left):** DUR-12 journal compliance, ASM-1 to ASM-4 assessment layer, native mobile app.
