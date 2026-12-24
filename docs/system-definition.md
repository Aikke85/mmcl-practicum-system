# System definition: what we are building and when it is done

Drafted 2026-11-27 with aike. Status column checked the same day against the code on `feature/coordinator` @ `79b57f6`, `docs/status/features-by-role.md` and the live `practicum-dev` database.

Role expectations (section 3a), new requirements PRE-10 and DUR-20 to DUR-25, and the role-review floor decisions added 2026-12-07 with aike (from the role-by-role review in `docs/role-scope-draft.md`).

This is the one reference every task is checked against. **If a feature is not on this list, it is out of scope until aike adds it here.**

## 1. The goal

A web-based practicum management system for the whole of Mapúa MCL that **retrofits E-Practicum** (the seniors' 2018 system, our predecessor) with current technology, then goes beyond it:

1. **Equal or better than E-Practicum, never below it** (the panel's rule). E-Practicum covered mainly the *during* stage.
2. **Adds pre-practicum and post-practicum**, so the system covers the whole process: pre → during → post.
3. **Adds the company map** as a working tool for the coordinator, the adviser and the student.
4. **Adds the skill assessment and company recommendation** as the final layer ("the cherry on top"), after the core works.
5. Keeps the **Encrypt-then-MAC security** from the manuscript (objective 4).

**Deadline:** the capstone defense, about mid-January 2027 (about 6 weeks from 2026-11-27). "Must" items below are what has to work by then.

**We build on what exists.** No rewrite. Each requirement below is checked against the current system; the gaps are the build list.

## 2. The three stages (aike's definitions, 2026-11-27)

- **Pre-practicum:** everything before the student starts at a company: qualification, intent form, clearances, plan of study, dean approval, orientation, list of companies with active MOAs, endorsement letter, the company's answer. Steps that belong to other offices (registrar, clinic, guidance office, dean) are **recorded and tracked** by the coordinator, not run inside the system. Qualification is marked **by hand** by the coordinator (no registrar data).
- **During practicum:** the student is at the company: acceptance documents, time record, journal, supervisor checks, adviser monitoring and visits.
- **Post-practicum:** starts once the student **has finished the required hours and everything required during the practicum**: final requirements compilation, company and adviser evaluations, P/F/C and final grade, certificate of completion, SIP report to the OSPGE.

## 3. Decisions that keep us at or above the E-Practicum floor (aike, 2026-11-27)

| E-Practicum had | Our decision | Reason to give the panel |
|---|---|---|
| Messaging in the sitemap | **Left out.** Announcements and in-app notifications only. | Per the interview with the E-Practicum authors, messaging was in their manuscript but never materialized; their real system had announcements only. |
| Separate Program Chair role | **No separate role.** Its tools are split: the coordinator adds students and sections; the Administrator creates staff accounts (coordinators included) and sets each program's required hours (aike, 2026-12-07). | In practice the Program Chair *is* the practicum coordinator (ME chair is the coordinator; BSIT chair acts as coordinator; matrix row N-3). |
| Android app (student DTR and journal, adviser advisee list) | **Responsive website** that works on any device with a browser. Native app: later, if time allows. | One system for every device; nothing to install. |
| Webmaster | **Administrator** role. | Same job: all users, audit log, plus school-wide Settings. |
| OEP | **OSPGE** role (office renamed). | Same job: companies, MOAs, postings. |

**Floor decisions from the role-by-role review (aike, 2026-12-02 to 2026-12-07; thesis App. L, M, N and P and its test cases):**

| E-Practicum had | Our decision | Reason |
|---|---|---|
| Advance a student to the next practicum | Left out (2026-12-02) | aike: no program has more than one practicum course. Owner statement, not yet confirmed by the Program Chairs |
| Practicum courses (code, title, hours) and a coordinator per class | Left out (2026-12-07, with the Administrator list). Sections, and required hours per program in Settings, stay | Same reason; hours stay a setting (CLAUDE.md section 6) |
| Adviser approves ("likes") time records | Only the company supervisor approves them; the adviser sees every day and the approved total | The 2016 IRR has the training supervisor verify the DTR; the supervisor sees the hours worked; one approver means no conflicting totals |
| Daily journal | Weekly journal | BMMA uses weekly, ME allows daily; students in the E-Practicum survey found daily writing time-consuming |
| Company rating opens at 80% of hours | Opens once the student is deployed | The student can rate before leaving |
| OEP removes a company | OSPGE sets the MOA to expired; nothing is deleted | Past students' records stay; the company disappears from students' lists |
| Adviser's faculty list | Left out for the adviser | The coordinator has it |
| OEP downloadable forms page | No forms page for OSPGE | Until someone names a form OSPGE needs |
| Supervisor views the training plan (thesis p.3) | Left out (aike, 2026-12-07, DUR-23 dropped) | The supervisor writes the plan outside the system and gives it to the student; the student uploads it, the coordinator approves or returns it, and it is kept for the portfolio. The supervisor is not part of this step in the system |

## 3a. What each role must be able to do (aike, 2026-12-07)

Agreed role by role, comparing E-Practicum with ours. IDs in brackets; **new** marks a requirement added in this review. Everyone also signs in, sees announcements and notifications sent to them, and opens FAQ and their own profile (DUR-13, DUR-16, DUR-17).

**Practicum Coordinator** takes their program's students from qualified to graded, and always knows who is stuck, where and why.
1. Add their program's students and group them into sections (DUR-1, DUR-2)
2. Create adviser and supervisor accounts, and assign advisers to students (DUR-1, DUR-3, MAP-5)
3. Mark who is qualified and track clearances, orientation and the intent form (PRE-1 to PRE-4)
4. Issue or decline endorsements and see who was not accepted (PRE-6 to PRE-8)
5. Place a student with a company and supervisor, and set the dates (saved in `lifecycle.spec.ts`; DUR-5)
6. Review documents: approve, or return with remarks (PRE-2, DUR-4, POST-2)
7. See each student's hours, journals and visits, and who is stuck (DUR-11; DUR-12 later). What "stuck" means is still open
8. Reach the right people with announcements and forms (DUR-13, PRE-9)
9. See both evaluations and give the final grade once documents are approved (DUR-19, POST-3, POST-4, POST-5)
10. Produce the reports, including the SIP report (POST-7, POST-9)

Must not: see other programs; edit companies, MOAs, postings or Settings; do the adviser's or supervisor's reviews; create coordinator, OSPGE or admin accounts.

**Practicum Adviser** supervises only their own advisees and reports back to the coordinator through journals, visits and P/F/C.
1. See their advisees, with each one's section, hours, documents, journals and progress (DUR-9; section: **new** DUR-21)
2. Acknowledge each week's journal, or return it with a remark (DUR-8)
3. Plan visits on the map and log each visit with proof (MAP-4, DUR-10)
4. Recommend the company for the next batch, or not (POST-10)
5. Give Pass, Fail or Conditional (POST-4)
6. See the company's evaluation of the student and the student's rating of the company (POST-3, DUR-19)
7. Announce to their advisees (DUR-13)
8. Download the blank forms they need (**new** DUR-20)

Must not: see other students; approve documents or time records; give the final grade; manage accounts. Documents stay view-only for the adviser unless the Program Chairs say otherwise.

**Student Intern** always knows what to do next, and does it in one place, from qualification to the final grade.
1. See their progress and what to do next (PRE-3, POST-1)
2. Find companies: list, map and postings, searchable, including by location (PRE-5, MAP-3; location: **new** PRE-10)
3. Take the skill assessment and see recommended companies (ASM-1, ASM-4; later layer)
4. Request an endorsement, or propose a company, then report the company's answer (PRE-6, PRE-8)
5. Download blank forms and upload their documents, then fix returned ones (PRE-9, PRE-2, DUR-4, POST-2)
6. Log time each day and see only approved hours count (DUR-6)
7. Submit a journal each week and see the feedback (DUR-8)
8. Rate the company (DUR-18)
9. See their final grade, announcements and notifications (POST-5, DUR-13)

Must not: see other students; change their own section or company; approve their own work; rate the company before deployment.

**Company Supervisor** confirms what their trainees actually did, and nothing else.
1. See only their own trainees and what is waiting for them (SEC-2)
2. Confirm a trainee's acceptance (DUR-5)
3. Approve each day's time record, or reject it with a reason (DUR-7)
4. Record absences and lateness (DUR-7)
5. Approve each week's journal, or reject it with a reason (DUR-8)
6. Submit the performance evaluation at the end (POST-3)
7. Post announcements to all their trainees or to one (**new** DUR-22)

Must not: see other trainees; edit the company or MOA; give grades; see school documents (the training plan included: DUR-23 dropped 2026-12-07).

**OSPGE Staff** keep the school's list of partner companies accurate, so students only see companies the school can place them in.
1. Add and edit partner companies: address, map pin, skill requirements (DUR-14, MAP-1, ASM-3)
2. Record each company's MOA and renew it by changing its expiry date (DUR-14)
3. Mark a company as no longer a partner by setting its MOA to expired, without deleting it (DUR-14, PRE-5)
4. Post internship openings, edit them, and close them (DUR-14)
5. See the companies students and advisers rated, and print them for the MOA review (POST-8, POST-10)
6. Work across every program (SEC-2)

Must not: see students' documents, grades or reports (the SIP report included: the coordinator hands it over); create student or adviser accounts; change Settings.

**Administrator** sets up the school's practicum each term and keeps everyone's access right, but doesn't do the coordinators' daily work for them.
1. Set up departments and programs, including each program's required hours (**new** DUR-25)
2. Open terms and choose the current one (DUR-2; finished students: **new** DUR-24)
3. Create, deactivate and reset accounts for every role, including coordinators tied to their program (DUR-1)
4. Set the checklist and upload the blank forms (DUR-25, PRE-9)
5. Set the evaluation criteria and the skill assessment items (DUR-25, ASM-2)
6. Do any coordinator task for any program, as a backup (SEC-2)
7. Manage companies, MOAs and postings when OSPGE can't (DUR-14)
8. Read the whole audit log (DUR-15)

Must not: set final grades (the coordinator's); edit or delete the audit log; open student, adviser or supervisor portals as those users.

## 4. Requirements

**Status:** ✅ done and tested · 🟡 built, never proven by a saved test · ⚠️ partly (gap stated) · ⬜ missing.
**Priority:** **M** = must work by the defense · **L** = later.
**Source:** **EP** = E-Practicum sitemap or decomposition (thesis App. L and N) · **MS** = our manuscript (objective number or page) · **IRR** = 2016 IRR (currency unconfirmed) · **A** = aike's decision.

A requirement counts as **done** only when its "Done means" check passes.

### 4.1 Pre-practicum

| ID | Requirement | Done means | Source | Status | Pri |
|---|---|---|---|---|---|
| PRE-1 | Coordinator marks a student **qualified** to take the practicum | Coordinator sets "Qualified" on a student; the student list can filter qualified / not yet | MS p.17, A | ✅ 2026-11-30: mark on the student page and in bulk, Students filter and CSV (`pre-practicum.spec.ts` PRE-1; `tests/pre-practicum.test.ts`) | M |
| PRE-2 | Student submits the **practicum intent form**; coordinator approves or returns it | Student uploads; coordinator approves; the step shows done on both sides | MS p.17, IRR | ✅ Checklist item OVPAA-030A (upload + review) | M |
| PRE-3 | **Outside-office steps tracked**: clinic and guidance clearances, plan of study checked, dean approval | Coordinator ticks each step for a student; the student sees it ticked. Optional scanned copy can be attached | MS p.17, A | ✅ 2026-11-30: ticks (BSIT steps seeded) plus an optional encrypted scan on a ticked step, opened by staff and the student (`pre-practicum.spec.ts` PRE-3) | M |
| PRE-4 | **Orientation** announced and attendance recorded | Coordinator posts the announcement; ticks "orientation attended" | MS p.17, IRR | ✅ Announcement + checklist step; tick proven 2026-12-07 (e2e `coordinator-proofs.spec.ts` "PRE-4") | M |
| PRE-5 | Student sees **companies with an active MOA** and open **internship postings** | Student opens Companies and sees only active-MOA companies and their postings | EP, MS p.17 | ✅ (0 postings in the live DB today); 2026-12-07: search by title and skill filter finds a posting only once its company's MOA is renewed, and not after it closes (`renewal-proofs.spec.ts`) | M |
| PRE-6 | Student **requests an endorsement**, including proposing a new company | Request saved; coordinator sees it in Endorsements | EP, MS p.17, IRR | ✅ 2026-12-07: proposed company saved without an MOA, the same name again makes no second company or request, coordinator sees it (`proposal-proofs.spec.ts` 1/1) | M |
| PRE-7 | Coordinator **issues or declines** the endorsement; **printable letter** | Letter opens with reference number, ready to print | MS p.17, IRR | ✅ Project layout; school template not provided | M |
| PRE-8 | Student reports the **company's answer**; coordinator sees the list of **not accepted** | Student reports "not accepted"; the student appears in the coordinator's not-accepted list | MS problem 2 (App. C) | ✅ 2026-11-30: the student's report saved in the browser, "Not accepted by the company" list on Endorsements (`pre-practicum.spec.ts` PRE-8) | M |
| PRE-9 | **Blank forms** downloadable by students and staff | Admin uploads a form; student downloads it from Requirements | EP | ✅ (no form uploaded in the live DB today); the coordinator's Send to students proven 2026-12-07 (e2e `coordinator-proofs.spec.ts` "PRE-9") | M |
| PRE-10 | Student **searches companies by location** (city or area) | Typing a city in the Companies search shows only companies there | A (role review 2026-12-07) | ✅ 2026-12-07: one search on the Companies page narrows the company list, postings and map by city, address, name, title or skill. e2e `role-gaps.spec.ts` "PRE-10"; unit `company-search.test.ts` 6/6 | M |
| PRE-11 | The **coordinator sets which work setups** (On-site, Hybrid, Remote) their program allows; the student's Companies page offers only those | The coordinator turns Remote off for their program; the "Any setup" filter no longer lists Remote and remote postings are not shown to that program's students; another program is unchanged; with nothing set, all three are allowed | aike, 2026-12-13 (walkthrough, function 6). No reference limits the setup: the IRR is silent and Ma'am Sude's interview mentions remote and face-to-face work, so it is the coordinator's setting, not a rule (CLAUDE.md §6) | ⬜ | S |
| PRE-12 | A posting can state the **allowance** the company gives (optional, in the OSPGE's words, e.g. "₱500 a day" or "None"); the student sees it | The OSPGE saves an allowance on a posting; the student sees it on the posting and in the company's details; a posting without one shows nothing | aike, 2026-12-13 (walkthrough, function 6). Per posting, not per company (aike). Information only: no reference sets an allowance rule | ⚠️ 2026-12-13: built (`307679a`, `e6d5b2f`); unit `company-search.test.ts` passes; the OSPGE save and the student view were not checked in a browser in one run | S |
| PRE-13 | Students see a partner company's **average rating from past students** and how many rated it, never the comments | In the company's details on Companies, a company with at least 3 student ratings shows "4.2 of 5 from 6 students"; with fewer it says not enough ratings yet; no comment or name appears | aike, 2026-12-13 (student review D1): "the reviews should also benefit fellow students in the future without comments". The minimum of 3 is Claude's privacy proposal, accepted with the list | ⚠️ 2026-12-13: built (`6be074b`); unit `company-ratings.test.ts` covers 3 or more ratings; in the browser only "Not enough ratings yet" was seen (the demo data has at most 2 ratings per company) | S |
| PRE-14 | Once a student is placed, the **endorsement request is greyed out** until the coordinator opens it again for that student | A placed student sees the form greyed out and the server refuses a request; after the coordinator's "Allow a new request" the student can send one; "Close new requests" greys it out again | aike, 2026-12-13 (student review D2). Working decision, not a school rule: the coordinator decides case by case (e.g. the placement fell through) | ✅ 2026-12-13: checked in a local build (Gian's form greyed out; Maria Coordinator's Allow and Close switched it on and off, the notice was sent and then deleted); e2e `forms.spec` "a placed student's form is greyed out" and `proposal-proofs.spec` updated, not run | S |

### 4.2 During practicum

| ID | Requirement | Done means | Source | Status | Pri |
|---|---|---|---|---|---|
| DUR-1 | **Accounts**: create, import students from CSV, deactivate, reset password by hand | Each action saves once in a test | EP (Webmaster: list of users) | ✅ 2026-11-30: create and deactivate (`lifecycle.spec.ts`); CSV import with section, unknown section refused, repeats skipped, and hand reset where only the new password signs in (`accounts.spec.ts` 2/2); 2026-12-07: the admin creates coordinator, OSPGE and admin accounts and the coordinator an adviser, each signs in to its portal (`staff-accounts.spec.ts` 2/2) | M |
| DUR-2 | **Sections and terms**: the coordinator creates the practicum sections of their program for a term and puts students in them. Sections only group students; every section follows the **same process** under the same coordinator (aike, 2026-11-27) | Admin sets the current term; coordinator creates a section, assigns students, and filters the students list and grade sheet by section | EP (courses and sections), A | ✅ Terms 2026-11-30: admin adds a term, makes it current (students get a record in it), switches back (`terms.spec.ts` 1/1). Sections ✅ 2026-11-27 (`section` table per program and term, Sections page, bulk and per-student assignment, filters on Students and Grade sheet; `tests/sections.test.ts` 11/11; `tests/e2e/sections.spec.ts` 6/6 on a production build, plus `lifecycle`, `a11y`, `grade-sheet`, `students-monitoring` passing) | M |
| DUR-3 | Coordinator **assigns advisers** | Assignment saves; adviser sees the student | EP | ✅ | M |
| DUR-4 | Acceptance form, liability waiver, training plan **uploaded and reviewed** | Student uploads; coordinator approves or returns with remarks | MS p.17, IRR | ✅ (retest) | M |
| DUR-5 | Company supervisor **confirms the trainee's acceptance** | Supervisor confirms; placement shows confirmed | MS scope (HTE) | ✅ 2026-11-30: supervisor confirms on `/hte`, the row shows Confirmed and the coordinator's student page shows the date (`acceptance.spec.ts` 1/1; also `lifecycle.spec.ts`) | M |
| DUR-6 | Student logs **daily time record**; only approved hours count | Entry saves with the lunch rule; total updates after approval | EP, MS obj. 1 | ✅ | M |
| DUR-7 | Supervisor **approves / rejects DTR** (reason required) and records attendance | Reject without reason is refused; student sees the reason | EP | ✅; 2026-12-07: absences (with and without a logged day) and a late day recorded, a future day refused (`review-proofs.spec.ts`) | M |
| DUR-8 | **Weekly journal**: student submits, supervisor verifies, adviser acknowledges or returns | Full round trip saves | EP, IRR | ✅; 2026-12-07: supervisor reject (reason required) and adviser return (remark required) saved, the student sees both (`review-proofs.spec.ts` 3/3) | M |
| DUR-9 | Adviser sees **advisees and their progress** | Adviser sees only own students with hours, documents, journals | EP | ✅ | M |
| DUR-10 | Adviser **logs a visit** with proof | Visit saves; proof opens | EP, MS obj. 3 | ✅ | M |
| DUR-11 | Coordinator **dashboard and monitoring sheet** (placed / unplaced, company, hours, documents) with CSV | Counts match their lists; CSV downloads | MS problem 2 | ✅ | M |
| DUR-12 | Coordinator sees **journal compliance** (who is behind on journals) | List of students with missing or late weeks | Coordinator review (concern 6) | ⬜ | L |
| DUR-13 | **Announcements** (coordinator, adviser) and **in-app notifications** | Posted announcement reaches the right people only | EP, A (no messaging) | ✅ | M |
| DUR-14 | OSPGE manages **companies, MOAs and postings** | Each saves once as an OSPGE account | EP (OEP), MS p.18 | ✅ 2026-11-30: companies and MOA (`lifecycle.spec.ts`); MOA and posting saved as OSPGE with the OSPGE account in the audit log (`ospge.spec.ts` 1/1); 2026-12-07: MOA renewal, posting edit and close as OSPGE (`renewal-proofs.spec.ts` 2/2); 2026-12-19: companies and MOAs from one CSV list (`company-list.test.ts` 10/10, `company-upload.spec.ts` 4/4) | M |
| DUR-15 | **Audit log** | Actions appear; coordinator sees own program only | EP (Webmaster) | ✅ | M |
| DUR-16 | **Profile** page for every role | Each role can view (and where allowed edit) its own profile | EP (every role) | ✅ 2026-11-30: `/student/profile` and `/profile` for the other five roles (`profile.spec.ts` 7/7, `profile.test.ts`) | M |
| DUR-17 | **FAQ** page | Opens for every role | EP | ✅ | M |
| DUR-18 | Student **rates the company** | Evaluation saves; opens once the student is deployed | EP (opened at 80% DTR) | ✅ | M |
| DUR-19 | Company evaluation results visible to the **coordinator and the adviser** | Both can see the results for their students | EP | ✅ 2026-11-30: adviser and coordinator student pages show both evaluations (`company-feedback.spec.ts`: "adviser/coordinator sees Gian's company evaluations") | M |
| DUR-20 | Adviser **downloads blank forms** | Adviser opens a forms page from the menu and downloads a form the admin uploaded | A (role review 2026-12-07) | ✅ 2026-12-07: Forms page with "Your forms" (Settings > Adviser forms, admin uploads) and "Your students' forms" kept apart; students and supervisors refused (403). e2e `role-gaps.spec.ts` "DUR-20" | M |
| DUR-21 | Adviser sees each advisee's **section** | Section column on the adviser's student list | A (role review 2026-12-07) | ✅ 2026-12-07: e2e `role-gaps.spec.ts` "DUR-21" (Gian's row shows his section) | M |
| DUR-22 | Supervisor **announces to their own trainees**, all or one (aike, 2026-12-07) | Supervisor posts; only their trainees see it, or only the one trainee chosen | EP (HTE), A | ✅ 2026-12-07: e2e `role-gaps.spec.ts` "DUR-22" (all: own trainees only, another company's trainee left out; one: only Gian; the student sees both) | M |
| DUR-23 | ~~Supervisor views each trainee's training plan~~ **Dropped** (aike, 2026-12-07; see section 3) | — | EP (thesis p.3), A | Dropped | — |
| DUR-24 | A new term **does not reopen finished students** | Opening a term gives no new record to a student whose placement is Completed | A (role review D6) | ✅ 2026-12-07: "finished" = a placement in any term with status Completed (aike, 2026-12-07); Not completed and Withdrawn still get a record. A finished student who signs in keeps their Completed record. Unit `term-placements.test.ts` 4/4; e2e `terms.spec.ts` (the Completed student gets no record in the new term; the message says one was skipped) | M |
| DUR-25 | Admin **Settings**: departments, programs with required hours, checklist and blank forms, evaluation criteria | Each saves once as the admin and shows where it is used | EP (Program Chair tools), A | ✅ 2026-12-07: e2e `settings.spec.ts` 3/3 (department and program with required hours, offered on Accounts; checklist item with blank form, on the student's tracker and downloadable; performance criterion, on the supervisor's evaluation form); terms in `terms.spec.ts` | M |

### 4.3 Post-practicum

| ID | Requirement | Done means | Source | Status | Pri |
|---|---|---|---|---|---|
| POST-1 | System detects **required hours completed** | Step ticks itself when approved hours reach the program's target | MS, A | ✅ Automatic step | M |
| POST-2 | **Final requirements compilation** uploaded and reviewed (practicum report, signed DTR, certificate, portfolio) | Each item uploaded and approved; the student's list is complete | MS p.17, IRR | ✅ Checklist items (some BSIT only) | M |
| POST-3 | Supervisor **performance evaluation** online | Evaluation saves; adviser and coordinator see it | MS obj. 3, IRR | ✅ (retest) | M |
| POST-4 | Adviser **P / F / C** evaluation | Saves; coordinator sees it | IRR | ✅ (retest) | M |
| POST-5 | **Final grade** encoded (locked until documents are approved) and **class grade sheet** with CSV | Lock refuses early grade; sheet saves and downloads | IRR, A | ✅ | M |
| POST-6 | **Certificate of completion** | Certificate is part of the final compilation | MS (App. C) | ✅ As an upload of the company's certificate (BSIT) | M |
| POST-7 | **SIP report** for the OSPGE | Report opens and downloads as CSV | MS obj. 3, p.18 | ✅ (retest); prints on landscape A4 with every column, fixed and proven 2026-12-07 (e2e `coordinator-proofs.spec.ts` "POST-7") | M |
| POST-8 | **Consolidated company ratings**: per company, average rating and comments, printable, for the OSPGE's MOA review | One page per company with averages and comments; prints cleanly | MS obj. 3, p.18 | ✅ 2026-11-30: `/coordinator/companies/ratings` for the OSPGE, one printed page per company (`company-feedback.spec.ts`, `company-ratings.test.ts`) | M |
| POST-9 | **Reports**: practicum summary, adviser visits, honoraria | Each opens, downloads, prints | EP | ✅ Project layouts; Feedback on HTE and honoraria open, download and print, proven 2026-12-07 (e2e `coordinator-proofs.spec.ts`) | M |
| POST-10 | Adviser **recommends (or not) the company for the next batch** | Adviser marks a recommendation per company; coordinator and OSPGE see it | MS p.18 | ✅ 2026-11-30: marked on each visit log; coordinator sees it in Reports, the OSPGE in Company ratings with each adviser's latest mark (`company-feedback.spec.ts`) | M |

### 4.4 Company map (aike, 2026-11-27)

One map on the companies' stored coordinates. Every role can **switch to the plain map** (the student view).

| ID | Requirement | Done means | Source | Status | Pri |
|---|---|---|---|---|---|
| MAP-1 | Companies have **coordinates** (entered by the OSPGE) | Company form saves latitude and longitude | MS p.19 | ✅ | M |
| MAP-2 | A **real interactive map** with one pin per company | Pins appear at the right places; zoom and pan work on a phone | MS p.19, A | ✅ 2026-11-27: Leaflet + OpenStreetMap tiles (`PracticumMap`); e2e `map.spec.ts` (all 6), production build, 375 px | M |
| MAP-3 | **Student view**: all active-MOA companies, name on each pin; tapping a pin shows the company's details (address, industry, MOA validity, open postings) | Student taps a pin and sees the details | A | ✅ 2026-11-27: e2e "student sees active-MOA companies and a popup on tap" | M |
| MAP-4 | **Adviser view**: only the companies of their own advisees, each marked **visited / not yet visited** (from the visit log) | After logging a visit, that pin shows visited | A | ✅ 2026-11-27: e2e "adviser sees only their advisees' companies, with visit marks"; unit `adviserPins` | M |
| MAP-5 | **Coordinator view**: pins only for companies that have the coordinator's placed students, with the **student count** on each pin (hotspots); tapping shows the company's details, its students, and **Assign adviser** | Coordinator assigns an adviser from a pin; all unassigned students there get that adviser | A | ✅ 2026-11-27: e2e "coordinator sees one pin per company…", "assigning from a pin colors it" | M |
| MAP-6 | **Adviser colors**: an assigned pin takes its adviser's color, unassigned pins are gray, a company with students under different advisers shows a split color; a legend shows each adviser's color and student count | Colors update right after an assignment | A | ✅ 2026-11-27: e2e "assigning from a pin colors it" (legend +1); unit `coordinatorPins`, `legend`. Split colors proven by unit test only (demo data has one company) | M |
| MAP-7 | **Switch to plain map** for every role | Toggle shows the student-style map | A | ✅ 2026-11-27: e2e "plain map toggle" (coordinator); 2026-12-07: the adviser's toggle too (`map.spec.ts` "plain map toggle (adviser)") | M |

### 4.5 Skill assessment and company recommendation (later layer)

| ID | Requirement | Done means | Source | Status | Pri |
|---|---|---|---|---|---|
| ASM-1 | Student takes the **assessment**; results saved (encrypted) | Submission saves | MS obj. 2 | ⚠️ Works with **placeholder questions** | L |
| ASM-2 | **Validated instrument** (TOPCIT-based proposed), CCIS programs first | Approved questions loaded in Settings | MS obj. 2 | ⬜ Not started (aike: after the core) | L |
| ASM-3 | Companies have **skill requirements** (set by the OSPGE) | Saved on the company form | MS obj. 2 | ✅ | L |
| ASM-4 | **Recommendation**: companies ranked by match with the student's results; decision support only, no AI | Student sees ranked companies with the reason | MS obj. 2 | ⚠️ Rule-based match built (`lib/alignment.ts`), depends on ASM-2 | L |
| ASM-5 | **One take**: after the student takes the assessment it is greyed out ("You took this on …; ask your coordinator if something went wrong"). The coordinator reopens it for **one student** with a reason, only for an unforeseen problem (internet drop, misread scale, unclear instructions), never to improve a score. Every take is kept and the reason is logged | Retake greyed out after one take; the coordinator's reopen (with reason) lets the student take it once more; the earlier take stays | aike, 2026-12-13 (walkthrough, function 5: integrity, fairness to students who don't retake) | ⚠️ Built 2026-12-13 (`lib/assessment-rules.ts`, tests `ASM-5: …` in `tests/assessment-rules.test.ts`, table `assessment_retake`); the browser check is pending | L |
| ASM-6 | The **coordinator manages the skill areas and questions** of their own program, on their own page (the admin for every program, as a backup); the OSPGE or the company supervisor sets the required level per area on each job posting (aike, 2026-12-13) | A coordinator adds an area and a question; the student sees them; a posting can require that area's level; other programs unchanged | aike, 2026-12-13 (walkthrough, function 5; changes the 2026-11-10 decision for this part of Settings) | ⬜ Plan: `docs/superpowers/plans/2026-12-13-asm6-coordinator-skill-areas.md` | L |

### 4.6 Security and platform

| ID | Requirement | Done means | Source | Status | Pri |
|---|---|---|---|---|---|
| SEC-1 | **Encrypt-then-MAC** (AES-256-CBC + HMAC-SHA256) on files and sensitive fields; tampering detected | Unit tests pass; a tampered file is refused | MS obj. 4 | ✅ | M |
| SEC-2 | **Role-restricted access** on every page and action | Each role is refused another role's pages and actions | MS p.20 | ✅ | M |
| SEC-3 | Database **deny-by-default** (public key reads nothing) | Public-key query returns nothing | A (decision record) | ✅ | M |
| PLT-1 | **Works on phones** (responsive, no sideways scroll) | Every menu page checked at phone width | A | ✅ 2026-11-30: e2e `a11y.spec.ts` 143/143: every menu page of all 6 roles at 390 px and 1440 px (axe WCAG 2.2 AA, no sideways scroll, no script errors), menu guard 6/6 (fails when a menu link is not checked; seen failing), phone menu sheet 6/6, Reports print fits landscape A4 | M |
| PLT-2 | **Online deployment** of the defense version | Vercel production shows the latest commit, green | A | ✅ 2026-12-02: Vercel dashboard (aike signed in, Claude read it): production is `15fb9eb`, the latest commit on `feature/coordinator`, status Ready; `/login` on the live URL renders with no console errors. Live database `practicum-dev` had all 13 migrations (checked 2026-11-30) | M |
| PLT-3 | **Defense demo data**: synthetic records (decision A5) cover every role and every stage (pre, during, post), with enough companies, advisers and sections to show the map colors, ratings and reports (added by aike 2026-12-08) | The script runs twice without duplicates and can be removed; the full e2e suite passes on the populated data; each role's menu pages are opened and show data | A | ✅ 2026-12-08: `npm run demo-data` (37 accounts, 25 placements at every stage, 6 companies, 1,461 time records, 115 encrypted documents); a second `--apply` refused, `--remove` returned the counts to the backup's, then applied again; unit `demo-data.test.ts` 11/11; full e2e on the populated data 297/301 with the other 4 passing on rerun (3 failed only because a timed-out map test had cleared Gian's adviser, and POST-7 was skipped after one of them; lessons-learned 2026-12-08); the run found overlapping map pins, fixed by grouping (`map.test.ts` groupClosePins, e2e `map.spec.ts` 9/9, axe on every map page 8/8); every menu page of 8 accounts (coordinator, admin, OSPGE, adviser, supervisor, during, finished and past-term student) returned 200 with data and no error text | M |
| PLT-4 | **Defense walkthrough**: a written demo script that follows one demo student from pre- to post-practicum through every role, in the order the panel will see it, each step tagged with its requirement ID (added by aike 2026-12-08) | The script is walked end to end in the browser on the live site with the demo data; every step is marked pass, fail or odd, the findings are listed, and the three unverified items (group badge at the closest zoom, badges at phone width, SIP report print preview) are checked | A | ⚠️ 2026-12-08: dry run 1 walked every step (29 ✅, 0 ❌; local production build on `practicum-dev`), findings F1–F13 in `docs/defense/demo-walkthrough.md`; SIP print checked; group popup at closest zoom not reachable with the demo data; real touch phone not checked. Fixed the same day on aike's OK: F1 and F2 (test leftovers removed, `npm run cleanup-test-data`; sample blank form), F4 (POST-1 shown with Tricia; hours texts, `tests/next-action.test.ts`). Also fixed 2026-12-08 on aike's OK: F3, F5–F11 and F14 (demo data on `practicum-dev` and `scripts/demo-data-plan.mjs`, `tests/demo-data.test.ts`; SIP print keeps words whole, e2e `coordinator-proofs` POST-7; no final-grade line before placement, `tests/next-action.test.ts`). 2026-12-09: Student, Practicum Adviser and Practicum Coordinator walked (coordinator by hand, all 11 functions; findings C1–C8 fixed the same day, `docs/changes/2026-12-09-coordinator-hand-walk.md`). 2026-12-10: Practicum Adviser walked by hand (A4–A7 fixed, `docs/changes/2026-12-10-adviser-hand-walk.md`) and Company Supervisor walked by hand (H1–H4 fixed and re-tested, `docs/changes/2026-12-10-supervisor-hand-walk.md`, `tests/hte-no-route-loading.test.ts`; e2e supervisor specs 68/69, the one failure a test made stale by H4, fixed, `review-proofs` 3/3). OSPGE Staff walked by hand 2026-12-10 (O1–O5 fixed and re-tested, `4a63cdc`, `docs/changes/2026-12-10-ospge-hand-walk.md`, `tests/company-rules.test.ts`; e2e ospge, renewal-proofs, lifecycle, company-feedback, map 34/34). Administrator walked by hand 2026-12-10 (Ad1–Ad8 fixed and re-tested, `docs/changes/2026-12-10-admin-hand-walk.md`, `tests/settings-rules.test.ts`; uploads over 4 MB stopped in the browser in every form, `components/ui/FileSizeGuard.tsx`; e2e settings, terms, accounts, staff-accounts, forms, sections, role-gaps, pre-practicum 28/28). Overnight 2026-12-11: every role walked to the admin baseline (refusals with the browser checks removed, forged ids from another program): student S1–S6 and coordinator C1–C9 fixed and re-walked, adviser, supervisor and OSPGE server limits and real dates fixed (refusal walk 25/25), admin across programs refused; UI: field borders 3.73:1, larger labels, hints and phone tab labels (`docs/changes/2026-12-11-overnight-report.md`; `npm test` 140/140, full e2e 301/301, role specs 100/100). 2026-12-12/13: Student walkthrough with aike on the live site (`docs/defense/2026-12-12-student-verdicts.md`): Home refined and phases run in order behind the Phase lock (`e63389d`, `tests/phases.test.ts`, e2e lifecycle 12/12), four student statuses and blue for actions (`5ebe970`, e2e a11y + forms 156/156); 2026-12-13: function 3 Notifications Good, function 4 Profile Good after refinements, function 5 Skill assessment Refine (one take, ASM-5; Top match 1-3; `docs/changes/2026-12-13-walkthrough-functions-3-5.md`). 2026-12-13/14: walkthrough system (`docs/walkthrough/`, `/walk`); every role walked with ledgers and handoff tests (`tests/e2e/handoffs/`, full run 26/26 on 2026-12-14, local build); aike's answers F3, D2/D4/D6 (notices about a student go to the program's coordinators only), D5, HF1; the other staff fixes on aike's delegation (`fcbe74c`..`11136a0`, `tests/walk-staff-verdicts.test.ts`, `npm test` 184/184; `docs/changes/2026-12-14-walkthrough-all-roles.md`). Open: aike's verdicts on the staff functions (Claude's calls so far), F12 (live-site timing, aike runs it), F13, then the final script and a second run | M |

### 4.7 Proof still missing (role review, 2026-12-07)

These parts of done requirements work in the code but no saved test shows them. They do not change a status; add the test when working near them.

- ~~Coordinator: section rename, orientation tick, forms Send, HTE feedback and honoraria reports, SIP print.~~ Proven 2026-12-07 (`coordinator-proofs.spec.ts` 7/7; the SIP print was cut off and is fixed). Adviser account creation proven 2026-12-07 (`staff-accounts.spec.ts`).
- ~~Adviser: returning a journal (DUR-8), the adviser's plain map (MAP-7).~~ Proven 2026-12-07 (`review-proofs.spec.ts`, `map.spec.ts`).
- ~~Student: proposing a new company (PRE-6), the postings search (PRE-5).~~ Proven 2026-12-07 (`proposal-proofs.spec.ts`, `renewal-proofs.spec.ts`).
- ~~Supervisor: rejecting a journal (DUR-8), recording absences and lateness (DUR-7).~~ Proven 2026-12-07 (`review-proofs.spec.ts`).
- ~~OSPGE: renewing an MOA, editing and closing a posting (DUR-14).~~ Proven 2026-12-07 (`renewal-proofs.spec.ts`).
- ~~Admin: creating staff accounts (DUR-1).~~ Proven 2026-12-07 (`staff-accounts.spec.ts`). The settings pages are proven (DUR-25, 2026-12-07).

## 5. Scoreboard (2026-12-08, recounted after PLT-4 defense walkthrough was added)

| | Must (M) | Done ✅ | Partly ⚠️ / 🟡 | Missing ⬜ |
|---|---|---|---|---|
| Pre-practicum | 10 | 10 | 0 | 0 |
| During | 23 | 23 | 0 | 0 *(DUR-12 is L; DUR-23 dropped)* |
| Post-practicum | 10 | 10 | 0 | 0 |
| Map | 7 | 7 | 0 | 0 |
| Security and platform | 7 | 6 | 1 *(PLT-4)* | 0 |
| **Total** | **57** | **56 (98%)** | **1** | **0** |

The assessment layer (6 items; ASM-5 and ASM-6 added 2026-12-13) is **L** and not counted. Recount this table whenever a status changes.

## 6. Out of scope

- **Non-goals:** enrollment, grade computation, other student information system functions (manuscript delimitation); one-to-one messaging; a separate Program Chair role; deleting companies (an expired MOA retires them); the adviser approving time records; a forms page for OSPGE; a native mobile app (later, if time allows); email or SMS notifications; password reset by email; AI or machine learning in the recommendation.
- **Anti-goals** (would count as failure even if it works): hard-coding practicum rules the school has not confirmed (stages, hours, requirement lists stay **settings**, CLAUDE.md §6); real student data in development (decision A5); dropping below anything on the E-Practicum floor without a recorded reason (section 3).

## 7. Calls made while writing (Claude's, for aike to check)

- **PRE-1 Qualified** is a mark and a filter only. It does not block endorsement requests, because the qualification rule (units remaining) is not confirmed for every program (anti-goal: no hard-coded rules).
- **DUR-16 Profile** for staff and supervisors: view name, email, role and program; edit own contact number. No self-service password change (password resets stay with staff, decision A2).
- **POST-10 Company recommendation:** keep the existing per-visit "Endorse next batch" mark; the gap is a per-company summary the OSPGE can see.
- **Map (MAP-2 to MAP-7):** needs a real map library with pins (Leaflet with OpenStreetMap tiles is the likely choice). That is a new dependency, which CLAUDE.md §8 allows when clearly necessary; it will be named in the map's plan before it is installed. The coordinator view covers the current term only.
- **Statuses** were taken from `features-by-role.md` (last full check 2026-11-21) plus a code and database check today; items marked "retest" there count as ✅ here.

## 8. How to use this file

1. **Before any task:** find its requirement ID here. No ID means it is out of scope; ask aike to add it first.
2. **Order of work:** Must items that are ⬜ or ⚠️, map first (6 missing), then the rest by stage.
3. **When a requirement is done:** run its "Done means" check, change its status here with the date, and update the scoreboard in the same commit.
4. **Adding or changing a requirement** needs aike's OK and a source.
