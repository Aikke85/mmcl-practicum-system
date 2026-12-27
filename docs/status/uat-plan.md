# 7-day plan to UAT

Goal: the system is locked and ready for UAT on **Monday 2026-11-23**. Approved by aike on 2026-11-16.

Rules for the week:
- Only the items below. Anything new goes on the "after UAT" list.
- Every item moves to done only with proof, recorded in [features-by-role.md](features-by-role.md).
- Pushes to `feature/coordinator` (which the team tests on Vercel) only after aike says so.

| Day | Date | Work | Done when |
|---|---|---|---|
| 1 | Mon 11-16 | **Retest everything.** On a production build on the PC, log in as all 6 demo accounts and save through every feature marked "retest" or 🟡. Check each save in the database and the audit log. | A results file `retest-2026-11-16.md` lists every feature as pass or fail with proof, and the bug list. |
| 2 | Tue 11-17 | **Fix the bugs from Day 1.** Apply decisions C1 (reason on rejection) and C2 (grade lock). | Each bug retested and passing. `npm test`, lint and build pass. |
| 3 | Wed 11-18 | **Small builds.** Blank-form download on the student Requirements page (A2). Performance check on Vercel (function region near the database). Any gap Day 1 found that UAT needs. | Built, tested and recorded. |
| 4 | Thu 11-19 | **Content and UAT data.** Real assessment questions (from the team), blank forms uploaded, OSPGE adds companies and postings, clean synthetic UAT data and UAT tester accounts. | Every role has realistic data to test with. |
| 5 | Fri 11-20 | **Ship to the test site.** Push to `feature/coordinator` (with aike's go), confirm the Vercel deploy, then retest all 6 roles on the live site, on a laptop and a phone. | Live site passes the same checks as Day 1. |
| 6 | Sat 11-21 | **UAT kit.** Tester guide per role, UAT test script (task list per role), feedback form, and a short security and data check. | Kit ready to send. |
| 7 | Sun 11-22 | **Freeze.** Final full check, update this status folder, tag the release (`uat-1`), and no more code changes. | Tagged, frozen, status folder current. |

## Needed from aike and the team

| What | By |
|---|---|
| ~~C1: must a Company Supervisor give a reason when rejecting?~~ **Decided 2026-11-16 by aike: yes.** Built on `uat/day2`. | Done |
| ~~C2: final grade locked until all requirements are done?~~ **Decided 2026-11-16 by aike: yes.** Built on `uat/day2`. | Done |
| The real skill assessment questions | Wed 11-18 |
| The blank form files (PDF or Word) for the checklist | Wed 11-18 |
| Who the UAT testers are, and how many per role | Fri 11-20 |

## Not in UAT (after UAT)

Password reset by email, email/SMS notifications, the school's official letter and report templates, honorarium requests, SIP Report option B, Messages.
