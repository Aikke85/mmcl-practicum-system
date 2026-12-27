# Defense walkthrough script (PLT-4), DRAFT

Status: **draft, walked once 2026-12-08** (dry run 1, results in "Findings" at the end; every step worked; 13 findings would look odd to the panel). Requirement PLT-4 in `docs/system-definition.md`; roadmap package 10. The script changes once aike decides on the findings.

Dry run 1 ran on a local production build (`npm start` on localhost:3000) against the live database `practicum-dev`, so the data was the live site's; Claude signs in only on a local host, not on the public Vercel address.

## What this is
The story the panel will see: one BSIT intern's practicum from first sign-in to final grade, through every role, on the live site with the defense demo data (PLT-3). The demo data has students frozen at each stage, so the story "hands over" from one demo student to the next instead of moving one student forward in real time. Most steps only read; the steps that save are marked **WRITE**.

Method: end to end (real browser, live site, live database), top down (from what the panel must see, digging into code only when a step fails). Each step: who signs in, what to do, what should appear, requirement IDs. During the dry run each step gets a mark: ✅ pass, ❌ fail, ⚠️ odd (works, but would confuse the panel).

Password for every account: the demo password (`DEMO_PASSWORD` in `.env.local`; not written here).

## Before (dry run and defense day)
- `npm run backup`. No e2e run on the day; no `demo-data --remove` during the demo.
- The live site shows the latest commit on `feature/coordinator` (Vercel Ready) (PLT-2).
- Browser window at desktop width; the phone checks are marked 📱 (390 px).
- Have a one-page blank PDF ready (synthetic, for the visit proof and the upload).

## Act 1 · Pre-practicum (about 4 min)

| # | Account | Do | Should appear | IDs |
|---|---|---|---|---|
| 1.1 | Student **Andrea Cruz** (`2099demo.andrea@live.mcl.edu.ph`, BSIT, not qualified yet) | Sign in; open the dashboard | Progress tracker on the pre stage; announcements | PRE-3, DUR-13 |
| 1.2 | Andrea | Checklist / requirements: download a blank form | The form downloads | PRE-9 |
| 1.3 | Andrea | Companies: list, postings, map; search "Laguna" | Only active-MOA companies (no Tagaytay); pins with names; tapping a pin shows details; search narrows list and map | PRE-5, PRE-10, MAP-2, MAP-3 |
| 1.4 📱 | Andrea | Same page at phone width; zoom out until pins group, tap a group badge, then zoom to the closest level on Santa Rosa / Carmona | Group badge zooms in; at the closest zoom one popup lists the companies (**unverified item 1 and 2**) | MAP-3, PLT-1 |
| 1.5 | (moved to 2.1) | The student's map is already the plain map; the "Plain map" toggle is on staff maps | | MAP-7 |
| 1.6 | Student **Dominic Uy** (`2099demo.dominic@…`, BSIT, request to Los Baños GreenData Lab) | Endorsements | His request, status Requested | PRE-6 |
| 1.7 | Coordinator **Maria** (seed BSIT coordinator `2099mcoordinator@…`) | Dashboard; Students with the Qualified filter | Count cards link to matching lists; Andrea not qualified | DUR-11, PRE-1 |
| 1.8 | Maria | Open Andrea; tick a plain pre-deployment step (optional scan) | Step ticked; Andrea's tracker shows it | PRE-3 · **WRITE** |
| 1.9 | Maria | Endorsements: issue Dominic's letter; open the printable letter | Reference number; letter prints on one page | PRE-7 · **WRITE** |
| 1.10 | Administrator (`2099aadmin@…`) | Endorsements: "Not accepted by the company" | Felix Manalo (BSCS, Bayside), with the reported date | PRE-8 |

## Act 2 · During the practicum (about 5 min)
Hand-over: "Gabriel Tan, BSIT, is now deployed at Bayside Cloud Works."

| # | Account | Do | Should appear | IDs |
|---|---|---|---|---|
| 2.1 | Maria | Assign advisers: the company map | Pins colored by adviser, gray when unassigned, split colors where advisers share a company; assign from a pin | DUR-3, MAP-5, MAP-6 |
| 2.2 | Student **Gabriel Tan** (`2099demo.gabriel@…`) | Time & Journal | Approved hours; one day rejected with the supervisor's reason | DUR-6, DUR-7 |
| 2.3 | Gabriel | Log today's day; upload a document (blank PDF) | Day shows Pending; document shows Submitted | DUR-6, DUR-4 · **WRITE** |
| 2.4 | Supervisor **Lorna Bautista** (`demo.lorna@example.com`, Bayside) | Sign in via "Company supervisor? Sign in here" (`/login/supervisor`); My trainees → Gabriel: approve the new day; mark a logged day as Late (not Absent on today's date, so hours stay); approve the latest journal | Day Approved and hours go up for Gabriel; attendance saved | DUR-7, DUR-8 · **WRITE** |
| 2.5 | Lorna | Announcements: post to Gabriel only | Gabriel sees it under his header bell (Updates); Hannah does not | DUR-22 · **WRITE** |
| 2.6 | Adviser **Teresa Santiago** (`2099demo.teresa@…`, BSIT) | My students (section column); open Gabriel; acknowledge the journal | Journal Acknowledged | DUR-9, DUR-21, DUR-8 · **WRITE** |
| 2.7 | Teresa | Visits: map, then log a visit to Bayside with the blank PDF as proof; open the proof | Before: Bayside's pin is orange "Partly visited" and the list says "Not yet visited: Gabriel Tan (demo) at Bayside Cloud Works"; after saving, Bayside shows Visited and that line is gone; the proof opens as a PDF (decrypted) | DUR-10, MAP-4, SEC-1 · **WRITE** |
| 2.8 | Teresa | Forms | Adviser forms and student forms kept apart; the adviser part is empty. Say: "The administrator uploads the adviser forms here; none are set for the demo." | DUR-20 |
| 2.9 | Maria | Requirements queue: open Gabriel's document, approve it | Opens as PDF; status Approved | DUR-4, SEC-1 · **WRITE** |
| 2.10 | Maria | Announcements to the program | Students of BSIT see it | DUR-13 · **WRITE** |

## Act 3 · Post-practicum (about 4 min)
Hand-over: "Tricia Soriano, BMMA, finished her 480 hours at San Pedro Pixel Studio; Rachel Mercado, BSIT, finished at Bayside." (POST-1 is shown with Tricia: BSIT has no required hours yet, F4. If Gabriel's "596 hours" comes up, say why: the school has not confirmed the BSIT hours, so the system shows none instead of inventing a number.)

| # | Account | Do | Should appear | IDs |
|---|---|---|---|---|
| 3.1 | Student **Tricia Soriano** (`2099demo.tricia@…`, BMMA, 480 h) | Dashboard; Rate your company | 635.5 / 480 hours, 100%, 19 of 19 steps; final grade P; her rating saved (**known odd text** "Your coordinator will encode your final grade") | POST-1, POST-5, DUR-18 |
| 3.2 | Maria | Rachel's detail; class grade sheet; CSV | Supervisor evaluation, adviser P, documents, presentation, final grade | POST-3, POST-4, POST-5 |
| 3.3 | Maria | SIP report: view, then print preview by eye | Every column on landscape A4 (**unverified item 3**) | POST-7 |
| 3.4 | Maria | Reports: HTE feedback, summary, adviser visits, honoraria | Each table filled from the demo data | POST-9, DUR-19 |
| 3.5 | OSPGE (`2099oospge@…`) | Memorandum of Agreement | Silang expiring 2027-02-01, Tagaytay expired | DUR-14 |
| 3.6 | OSPGE | Company ratings; Print (scroll to Carmona Robotics) | Lowest rating (3.42 / 5), Ulysses' comment, "6 yes · 1 no" across visits (each adviser's latest mark is yes); print view puts one company per page | POST-8, POST-10 |

## Act 4 · Next term and the rules around it (about 2 min)

| # | Account | Do | Should appear | IDs |
|---|---|---|---|---|
| 4.1 | Student **Wendell Aquino** (`2099demo.wendell@…`, past term) | Sign in | His Completed record, no new practicum opened (**known odd text** "Log a day" offered) | DUR-24 |
| 4.2 | Gabriel | Type `/coordinator` in the address bar | Refused / sent back to his own portal | SEC-2 |
| 4.3 | Administrator | Settings (programs with required hours, checklist, criteria); Audit log | Today's walkthrough actions listed | DUR-25, DUR-15 |
| 4.4 | Any | Profile; FAQ | Opens with own details | DUR-16, DUR-17 |

Not shown live (say it, point to the proof): SEC-1 tamper detection (`npm test` encryption tests), SEC-3 deny-by-default (migration 007), PLT-1 every page at phone width (`a11y.spec.ts`).

## After the dry run
- Light reset (keeps the letter numbers in order, F11): put Dominic's letter from step 1.9 back to requested (no reference number) and set the 2026 endorsement counter back to 25, so the next live letter is again END-2026-0026; delete the visit Teresa logged in step 2.7 (F7). Undo the other WRITE steps the same way (including Gabriel's new DTR, attendance mark, and journal approval/acknowledgement from steps 2.3, 2.4, and 2.6).
- Full reset: `npm run backup`, then `npm run demo-data -- --remove`, then `npm run demo-data -- --apply`. The new demo letters then continue after the counter, so the numbers no longer follow the issue dates; renumber them with the SQL in `docs/changes/2026-12-08-f3-seed-fixes.md` (F11).
- Findings go below; fixes only on aike's OK.

## Findings

### Dry run 1 (2026-12-08, Claude)
**Result:** every step did what it should: 29 steps ✅ (1.5 moved), 0 ❌. The WRITE steps saved and showed up for the next role (letter END-2026-0027, Gabriel's day 596 → 604 h, journal approved then acknowledged, visit with proof, document approved, announcements to one trainee and to 15 students). Afterwards the walkthrough's own rows were deleted (2 announcements, 16 notifications under the seed coordinator) and the demo data was removed and applied again (`npm run backup` first), so it is back to its starting state.

**Tools:** the app's built-in browser cannot answer the app's "Are you sure?" boxes, so the WRITE steps ran in a Playwright browser. The SIP and ratings print checks used Chromium's print-to-PDF (the same print engine as the browser's print preview).

**The three unverified items:**
1. Group badge popup at the closest zoom: **not reachable with this data.** No two demo companies share a spot, so tapping a group always splits it. Grouping and splitting work (student map at 390 px: a "4" badge zoomed in to separate pins).
2. Group badges on a real touch phone: **still unverified** (Chromium phone emulation only).
3. SIP report print preview by eye: ✅ all 17 columns fit landscape A4 and the header repeats on page 2, but see F9.

**⚠️ Would look odd to the panel** (no change made; each fix needs aike's OK):

*Test leftovers in the live data (from earlier e2e and retest runs, not the demo data):*
- F1. Names the panel would see: section **RETEST**, term **RETEST Term 2099** (term pickers on SIP, Reports and Ratings), **RETEST Department** (Settings), companies **RETEST Admin Company (synthetic)**, **RETEST OSPGE Company (synthetic)** and **Laguna Tech Startup Inc. (test)** (company picker, MOA list), student **Test New Student** (coordinator dashboard, students, grade sheet, SIP report), notifications "Retest Student Created submitted …" (coordinator dashboard).
- F2. The only blank form (Practicum Intent Form) downloads as **RETEST-blank-intent-form.pdf**; the other 7 documents have no blank form.
- ✅ F1 and F2 fixed 2026-12-08 (`npm run cleanup-test-data`, see docs/changes/2026-12-08-test-data-cleanup.md): the rows are gone and the Intent Form now has `Practicum-Intent-Form-sample.pdf` (synthetic sample, aike's choice). The 11 older October "(test)" rows (10 notifications and Elle's declined request) were deleted the same day on aike's OK.
- F3. Seed students: Elle's intent form has waited for review since Oct 5; Gian is Deployed, "not yet qualified", has final grade P, and shows **212.5 of 300 h** on the dashboard but **87.5** approved hours on the SIP report (the cause of the difference is not checked; possibly approved plus waiting hours).
- F3 checked 2026-12-08: (a) the hours are not a conflict: the coordinator dashboard column is **Hours left** (300 − 87.5 = 212.5, `app/coordinator/page.tsx`); Gian has one placement with 87.5 approved hours and no other time records. (b) ✅ Gian's grade P was a leftover from the 2026-11-16 retest (not from `demo-data`); deleted on aike's OK after checking it is in the 2026-12-08 backup. (c) Elle's form is a resubmission: v1 rejected, v2 waiting, both dated Oct 5 (seed). (d) ✅ Gian marked qualified on aike's OK (`qualified_by` his coordinator, Maria Coordinator (demo), as the app's own action sets it). (e) Elle's form stays waiting (aike, 2026-12-08): the coordinator can review it live to show reject and resubmit. (f) ✅ The dashboard cell now reads "212.5 h left of 300" (aike's OK; seen on a local production build as Maria Coordinator (demo)). F3 is closed.

*Hours for BSIT (pending institutional rule, matrix T-1b):*
- F4. BSIT has no required hours in Settings ("Not yet known for BSIT"), so every BSIT intern sees **"596 / ? hours"**, the step "Required hours completed" never completes, and a finished BSIT student sees "Every step is done" next to "23 of 24" (the known odd text). POST-1 cannot be shown with a BSIT student. This is correct behavior for a pending rule; the hours must not be invented. Options: tell the hours and finish parts of the story with a BMMA or BSME student (480 h, verified in practice), and/or reword the "?" and the step text.
- ✅ F4 handled 2026-12-08 (aike's choice "both"): POST-1 is shown with Tricia (BMMA, 480 h) in step 3.1; the app no longer says "Every step is done" while a step is open, says "Required hours not set for your program yet" for the hours step, and shows "596 hours" instead of "596 / ? hours" (docs/changes/2026-12-08-hours-not-set-texts.md).

*Demo data texts:*
- F5. Every demo company's description is "Synthetic demo company (defense demo data)." (student company list).
- ✅ F5 fixed 2026-12-08 (aike's OK): one invented sentence per company in `scripts/demo-data-plan.mjs` (`COMPANY_DESCRIPTIONS`) and the same 6 rows updated in `practicum-dev` (demo data not re-applied). Seen on the student company list as Gian; the placeholder text is gone.
- F6. Carmona's ratings page lists "Modern equipment, but trainees are often left without a task." twice.
- ✅ F6 fixed 2026-12-08 (aike's OK): the cause was the demo data (both visits of the low-rating placement got the same text), not the page. The second visit (Aug 19, "endorse next batch: no") now says "Trainees now get daily tasks, but supervision is still thin." (`scripts/demo-data-plan.mjs` and that one row in `practicum-dev`). Seen on the ratings page as the OSPGE. Found while checking: the same page also lists the supervisor feedback "Needs closer guidance on safety procedures." twice, for the same reason; ✅ fixed the same day on aike's OK (second visit: "Follows safety procedures now; still needs reminders on documentation."). Carmona now has no repeated comment.
- F6b (found 2026-12-08 by a script over the ratings page): Bayside, Los Baños and San Pedro each list 2 company comments and 2 supervisor comments twice. Cause: the demo data picks visit comments from short lists (`pick` in `scripts/demo-data-plan.mjs`), so two students at one company get the same lines. ✅ Fixed 2026-12-08 (aike's OK): 3 more lines in each list, and each company's visits now take the next unused lines (`slot` in `visits()`); unit test "no company's ratings page lists the same visit comment twice" (108/108); 24 of the 32 demo visits updated in `practicum-dev` (comment text only; all 32 matched the plan). Ratings page, current term: 22 comment lists, no repeat.
- F6c (found 2026-12-08, ratings page with "Every term"): the students' own comments about the company repeat once each at Bayside ("The tasks matched what we studied, and the staff were patient."), Los Baños ("Good company for trainees; I would choose it again.") and San Pedro ("Busy at times, but I always knew what to work on."). Same cause, in `HOST_COMMENTS`. The current-term view has none. ✅ Fixed 2026-12-08 (aike's OK): 3 more lines in `HOST_COMMENTS`, each company starts at its own line and takes the next unused one; unit test "no company gets the same student comment twice, across terms" (109/109); 7 of the 8 demo host evaluations updated in `practicum-dev` (comment text only). Ratings page in both term views: no repeated comment.
- F7. All of Teresa's companies are Visited, so the adviser map cannot show "partly" or "not yet visited" (MAP-4) with her; the adviser Forms page says no adviser forms are uploaded (DUR-20 shows only its empty state).
- ✅ F7 map part fixed 2026-12-08 (aike's OK): Gabriel's one earlier visit (Sep 16, Bayside, no proof file) deleted from `practicum-dev`, and `LIVE_VISIT_STUDENT` in `scripts/demo-data-plan.mjs` gives him none on a reload. Teresa's map now shows Bayside orange "Partly visited" (Rachel, a finished student, was visited; Gabriel not) and "Not yet visited: Gabriel Tan (demo) at Bayside Cloud Works"; step 2.7 updated. After each dry run, delete the visit logged in step 2.7 again. Side effect: 6 Bayside visit comments shifted to keep F6b (re-synced). A red "not yet visited" pin is still not shown with Teresa. Forms part: kept empty (aike, 2026-12-08: no adviser form is named, and forms are not invented, CLAUDE.md §6); step 2.8 now has the presenter's line. F7 is closed.
- F8. Andrea (pre-practicum, no adviser) has no announcements on her dashboard.
- ✅ F8 fixed 2026-12-08 (aike's OK): coordinator Maria's announcement "Check your requirements checklist" ("Upload what is due on your checklist before you request an endorsement.") to the 9 current BSIT demo students and Teresa, with their 10 notifications, in `practicum-dev`; in the demo data as `coordinatorOf: "BSIT"` (`scripts/demo-data.mjs` posts it as the program's existing coordinator and removes it by title). Andrea's dashboard shows it under "From your school" with 1 unread.
- F14 (seen 2026-12-08 while checking F8): Andrea's dashboard, the first screen of the demo, says "Your final grade unlocks once every requirement is approved." to a pre-practicum student who is not placed yet. ✅ Fixed 2026-12-08 (aike's OK): before placement the line reads "Upload each one; your coordinator reviews it." (`lib/next-action.ts`); placed students keep the final-grade line. Unit tests in `tests/next-action.test.ts`; seen on Andrea's dashboard on a local production build.

*Screens:*
- F9. SIP report in print: narrow columns break words mid-word ("Deploye/d", "Endors/ed", "Stude/nt no."). ✅ Fixed 2026-12-08 (aike's OK): print wraps between words (`overflow-wrap: break-word` instead of `anywhere` in `SipReport.tsx`); screens unchanged. The POST-7 browser test now checks, at a 1000 px print width, that no word is wider than its cell and the table still fits; it failed on the old style. Still left: student numbers, sections and dates can wrap at their hyphens ("2099-" / "0001").
- F10. Gabriel's rejected day (with the supervisor's reason) is near the bottom of a long list (Aug 31); the presenter has to scroll. ✅ Fixed 2026-12-08 (aike's OK, demo data only): the rejected day is now his last reviewed day (Nov 30), in the second week of his list, beside the waiting days. Approved hours unchanged (596). Unit test in `tests/demo-data.test.ts`; checked in the database, not seen on Gabriel's page.
- F11. Endorsement reference numbers jump (END-2026-0006 to END-2026-0027) because test runs used numbers. ✅ Fixed 2026-12-08 (aike's OK, data only): the demo letters had `DEMO-0005` to `DEMO-0025` numbers, and the counter was at 28. All 25 letters are now END-2026-0001 to 0025 in issue-date order (the 4 seed and test letters included) and the counter is at 25, so Dominic's letter in step 1.9 is END-2026-0026. The demo-data script now numbers its letters from the app's counter. See "After the dry run" for the reset. Checked in the database, not on the Endorsements page.
- F12. After a save, pages show a grey loading skeleton for 3 to 5 s (local server to the hosted database; the live site not timed).
- F13. Known texts, confirmed: "Your coordinator will encode your final grade" next to "Final grade: P"; "Every step is done" at 23 of 24 (cause F4); "Log a day" offered on a Completed record (Wendell).

*Not a problem (checked):*
- Only 1 internship posting shows to a BSIT student: postings are per program and only open ones show (the demo has 1 open BSIT posting).
- Maria's map shows one adviser color per pin; split and gray pins show on the admin's map (all programs).
- Hannah is refused (403) on Gabriel's file; Gabriel is sent back to his dashboard from `/coordinator` (SEC-2). The uploaded PDF and the visit proof come back as the exact 606-byte file (SEC-1).
