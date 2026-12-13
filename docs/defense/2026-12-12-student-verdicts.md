# Student Intern walkthrough with aike: verdicts, 2026-12-12

This is a live walkthrough on the live site (https://mmcl-practicum-system.vercel.app). The demo student account is `2099gstudent@live.mcl.edu.ph` (Gian, BSIT, deployed at NorthPeak). aike signs in; Claude walks through each function, then pauses for aike's verdict.

Each function gets one verdict:
- **Good:** keep as is.
- **Refine:** keep, but change it the way aike describes.
- **Delete:** remove it.

Notes record aike's words. Claude's own observations are marked as Claude's. Nothing is built from these notes until aike agrees on the next step.

| # | Function | Page | Verdict | aike's notes |
|---|---|---|---|---|
| 1 | Sign in | `/login` | **Refine** | UI and content: the title, and the text under the input boxes. *Claude's notes: the tab and page title still read "CCIS Practicum Information System" (legacy name; the scope is now the whole school). The texts under the boxes are "Use your MCL email and password.", the supervisor hint and "Can't sign in? Contact your practicum coordinator." Exact wording to agree with aike.* |
| 2 | Home: progress tracker, hours, next step, announcements | `/student` | **Refine** | (a) "9 of 24 steps done" with "7 remaining requirements" right under it is confusing: the two numbers don't add up for a user. (b) Two buttons ("Upload documents", "See all requirements") go to the same page; keep one. (c) "Nothing waiting" under the hours means nothing to a user. (d) The phase tracker: in Deployment while Pre-practicum is 3 of 8 says you can deploy without finishing pre-practicum, which doesn't make sense; Monitoring 2 of 3 and Evaluation 3 of 7 done while still in Deployment doesn't either. (e) "Not yet done" vs "To submit": make both "To submit". (f) "Mark all read" doesn't remove the notices from the page. (g) Move notifications out of the dashboard into the bell's pop-up; "Your practicum" takes the full width that "From your school" leaves. *Claude's notes: the 17 "adviser was assigned" notices are test leftovers from 2026-12-08/09 (clean the demo data). (e) needs care: "Not yet done" marks steps staff tick (clearances, approvals), "To submit" marks the student's uploads; aike chose one label. (d) touches how phases are counted, and whether a step can be done ahead of its phase may be an institutional rule (CLAUDE.md section 6): decide how to show it before changing the rule.* |
| 3 | Notifications (bell) | header | **Good** | 2026-12-13: "It works." Walked after the demo data was put in time order (aike: the notices made no sense and some links went to the wrong page): badge, pop-up, notice links, See all updates, Mark all read, closing. |
| 4 | Profile (contact, guardian) | `/student/profile` | **Good** (after refinements) | 2026-12-13. School record stays read-only (students could enter wrong data; the coordinator sets it). Contact details are for reaching the student: only the adviser and the program's coordinator see them, not the admin; the line on the page names them. Home address removed (nobody used it). The two sections side by side, larger and the same height ("left-heavy"). Saved details show as text with **Edit**; Save blue, **Cancel red** (aike: Cancel stops a change, so every Cancel is red). Commits `48791ee`, `358a7c5`, `38e9ab0`. |
| 5 | Skill assessment | `/student/assessment` | | |
| 6 | Companies: recommendations, search, map | `/student/companies` | | |
| 7 | Endorsements: request, propose a company, withdraw, report the company's answer | `/student/endorsements` | | |
| 8 | Requirements: upload, download blank forms, fix a returned document | `/student/requirements` | | |
| 9 | Daily time record | `/student/reports` | | |
| 10 | Weekly journal | `/student/reports` | | |
| 11 | Rate your company | `/student/evaluation` | | |
| 12 | FAQ | `/faq` | | |
| 13 | Phone layout (bottom tabs, More) | all | | |

**Function 2 built (2026-12-12):** all of (a) to (g), plus the phase order aike set: "the student may not go to the next phase without finishing all the requirements of the current phase" (from experience; not in a school document, so it stays behind each program's Phase lock setting). See `docs/changes/2026-12-12-student-home-waterfall.md`.

**Function 2 follow-up (2026-12-13, `5ebe970`):** aike set four statuses for the student's steps: To submit, For review (uploaded, waiting), For revision (returned, with the coordinator's remark under the step), Completed. After a friend's point that red reads as harsh, every role now uses MCL blue `#1F5BB0` for buttons and links; red is kept for errors, rejections, Delete/Withdraw and Log out, amber for what a student must fix. See `docs/changes/2026-12-13-statuses-and-action-blue.md`.

**Before function 3 (2026-12-13, `3d97b43`, `ea98c02`):** the demo data was rebuilt in time order (`npm run demo-timeline`; Gian mid-training, every notice rebuilt from the records with the app's links). On Home, aike set the phase line to Done / Ongoing ("2 of 3 done" under it) / Upcoming ("Not started" removed), and "To submit" is blue and a link only when the student can do the step; otherwise grey.

Messages are turned off on purpose (`MESSAGING_ENABLED`), so they are not walked.
