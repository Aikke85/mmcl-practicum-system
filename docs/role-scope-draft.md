# DRAFT: end goal and role-by-role scope

**Status: draft for aike's review (2026-12-02). Nothing here is approved.** Until it is, `docs/system-definition.md` stays the only scope file. Once approved, this text moves into it and this file is deleted, so there is still one scope file.

Sources: `system-definition.md`, `CLAUDE.md` section 1, and the role checks in the code (read 2026-12-02 at `15fb9eb`, not retested in the browser). "The code allows it" does not prove it is wanted, and nothing here is a confirmed school rule.

## 1. The end goal

**Already approved (2026-11-27, system-definition section 1):** one web system for all of Mapúa MCL that follows a practicum student from pre-practicum, through the practicum, to post-practicum. It must be equal to or better than E-Practicum, add the company map, keep Encrypt-then-MAC, and add the skill assessment last. Deadline: the defense, about mid-January 2027.

**Proposed one-sentence version:**
> Each person in a student's practicum can do their own part in one secure system, and see only what they need, from qualification to final grade.

**Proposed finish lines.** Today only the first has a written definition.

| Finish line | Finished when | State |
|---|---|---|
| **1. Defense** | All 49 Must requirements pass their "Done means" check | 49/49 marked done. Demo data and signed-in live checks are still open, but are not part of the 49 |
| **2. Trial with real users** | Not defined | aike decides whether this is part of the goal |
| **3. Real use by the school** | Not defined. Real data is blocked by decision A5 | Recommended: outside the capstone |

## 2. Scope of each role

"See" is view only. "Cannot" is what the code refuses today, unless marked *proposed*. Everyone can sign in, see announcements and notifications sent to them, and open FAQ and their own profile (DUR-13, DUR-16, DUR-17).

### 2.1 Practicum Coordinator (own program only)

**Agreed expectations (aike, 2026-12-07).** The coordinator takes their program's students from qualified to graded, and always knows who is stuck, where and why. They must be able to:

1. Add their program's students and group them into sections
2. Create adviser and supervisor accounts, and assign advisers to students
3. Mark who is qualified and track clearances, orientation and the intent form
4. Issue or decline endorsements and see who was not accepted
5. Place a student with a company and supervisor, and set the dates
6. Review documents: approve, or return with remarks
7. See each student's hours, journals and visits, and who is stuck (what "stuck" means: open)
8. Reach the right people with announcements and forms
9. See both evaluations and give the final grade once documents are approved
10. Produce the reports, including the SIP report

They must not: see other programs; edit companies, MOAs, postings or Settings; do the adviser's or supervisor's reviews; create coordinator, OSPGE or admin accounts.

Open for the coordinator: define "stuck" (item 7); fix the new-term problem (D6); test section rename, adviser account creation, orientation tick, forms, HTE feedback and honoraria reports, SIP print; the parked intent form.

The table below is the code-level detail.

| | What | ID |
|---|---|---|
| **Can** | Mark students qualified; tick pre-practicum steps and attach a scan; record orientation | PRE-1, 3, 4 |
| **Can** | Review documents: approve, or return with remarks | PRE-2, DUR-4, POST-2 |
| **Can** | Issue or decline endorsements; print the letter; see who was not accepted | PRE-6, 7, 8 |
| **Can** | Create student, adviser and supervisor accounts; import students; deactivate; reset passwords | DUR-1 |
| **Can** | Create sections and assign students; assign advisers, also from the map | DUR-2, 3; MAP-5, 6, 7 |
| **Can** | Post announcements; send blank forms | DUR-13, PRE-9 |
| **Can** | Record presentation details (no ID, N4) and the final grade, locked until required documents are approved | POST-5 |
| **See** | Dashboard, monitoring, time records, journals, visits, evaluations, SIP and other reports, audit log | DUR-11, 15, 19; POST-3, 4, 7, 9, 10 |
| **See** | Partner companies; checklist and documents | none (N1, N2) |
| **Cannot** | Reach other programs; edit companies, MOAs, postings or Settings; create or manage coordinator, OSPGE or admin accounts | SEC-2 |

**E-Practicum floor, coordinator (thesis App. L, M, N and P, read 2026-12-02; includes Program Chair tools):** 12 of 14 tools covered. Two differences:

| E-Practicum had | Decision | Reason |
|---|---|---|
| Advance a student to the next practicum | Left out (aike, 2026-12-02) | aike: no program has more than one practicum course. Owner statement, not yet confirmed by the Program Chairs |
| Practicum courses (code, title, hours) and a coordinator per class | Course records: proposed left out, same reason. Sections and hours per program stay | aike to confirm |

### 2.2 Practicum Adviser (assigned students only)

**Agreed expectations (aike, 2026-12-07).** The adviser supervises only their own advisees and reports back to the coordinator through journals, visits and P/F/C. They must be able to:

1. See their advisees, with each one's hours, documents, journals and progress
2. Acknowledge each week's journal, or return it with a remark
3. Plan visits on the map and log each visit with proof
4. Recommend the company for the next batch, or not
5. Give Pass, Fail or Conditional
6. See the company's evaluation of the student and the student's rating of the company
7. Announce to their advisees
8. Download the blank forms they need (to build: no forms page in the adviser menu yet)

They must not: see other students; approve documents or time records; give the final grade; manage accounts.

Decisions with it (aike, 2026-12-07): show the student's section on the adviser's list (to build); leave out the E-Practicum faculty list (the coordinator has it); documents stay view-only for the adviser, the coordinator alone reviews them, unless the Program Chairs say otherwise.

Decision (aike, 2026-12-07): E-Practicum let the adviser approve ("like") time records; here only the company supervisor approves them. Reasons: the 2016 IRR has the training supervisor verify the DTR; the supervisor sees the hours worked; one approver means no conflicting totals. The adviser sees every day and the approved total.

Open for the adviser: build items 8 and the section column; test returning a journal and the adviser's plain map.

The table below is the code-level detail.

| | What | ID |
|---|---|---|
| **Can** | Acknowledge or return journals | DUR-8 |
| **Can** | Log visits with proof; mark whether to endorse the company for the next batch | DUR-10, POST-10 |
| **Can** | Give Pass, Fail or Conditional | POST-4 |
| **Can** | Announce to their advisees | DUR-13 |
| **See** | Advisees' hours, documents and evaluations; visit map | DUR-9, 19; POST-3; MAP-4, 7 |
| **Cannot** | See students not assigned to them; approve documents; give final grades; manage accounts | SEC-2 |

### 2.3 Student Intern (own records only)

**Agreed expectations (aike, 2026-12-07).** The student always knows what to do next, and does it in one place, from qualification to the final grade. They must be able to:

1. See their progress and what to do next
2. Find companies: list, map and postings, searchable, including by location (location search to build)
3. Take the skill assessment and see recommended companies
4. Request an endorsement, or propose a company, then report the company's answer
5. Download blank forms and upload their documents, then fix returned ones
6. Log time each day and see only approved hours count
7. Submit a journal each week and see the feedback
8. Rate the company
9. See their final grade, announcements and notifications

They must not: see other students; change their own section or company; approve their own work; rate the company before deployment.

Decisions with it (aike, 2026-12-07): weekly journal instead of E-Practicum's daily one (BMMA uses weekly, ME allows daily; students in the E-Practicum survey found daily writing time-consuming); the company rating opens once deployed instead of at 80% of hours (so the student can rate before leaving).

Open for the student: location search; test proposing a company and the postings search.

The table below is the code-level detail.

| | What | ID |
|---|---|---|
| **Can** | Upload documents and download blank forms | PRE-2, 9; DUR-4; POST-2, 6 |
| **Can** | Request an endorsement, propose a company, report its answer, withdraw a request (withdrawing has no ID, N3) | PRE-6, 8 |
| **Can** | Log time; submit weekly journals; rate the company | DUR-6, 8, 18 |
| **Can** | Take the skill assessment | ASM-1 |
| **See** | Progress and approved hours; ticked steps and scans; companies, postings and map; recommendations | PRE-3, 5; POST-1; MAP-3; ASM-4 |
| **Cannot** | See other students; change own section; approve own work; rate the company before deployment | SEC-2, DUR-18 |

### 2.4 Company Supervisor (assigned trainees only)

**Agreed expectations (aike, 2026-12-07).** The supervisor confirms what their trainees actually did, and nothing else. They must be able to:

1. See only their own trainees and what is waiting for them
2. Confirm a trainee's acceptance
3. Approve each day's time record, or reject it with a reason
4. Record absences and lateness
5. Approve each week's journal, or reject it with a reason
6. Submit the performance evaluation at the end
7. Post announcements to their own trainees (to build; E-Practicum had it)

They must not: see other trainees; edit the company or MOA; give grades; see school documents, except the training plan.

Decision with it (aike, 2026-12-07): the supervisor can view each trainee's training plan (to build), since the coordinator, adviser and supervisor agree on it together (E-Practicum thesis p.3).

Open for the supervisor: items 7 and the training plan view; test rejecting a journal and recording absences and lateness.

The table below is the code-level detail.

| | What | ID |
|---|---|---|
| **Can** | Confirm a trainee's acceptance | DUR-5 |
| **Can** | Approve or reject time records (reason required); record attendance | DUR-7 |
| **Can** | Approve or reject journals (reason required) | DUR-8 |
| **Can** | Submit the performance evaluation | POST-3 |
| **See** | Own trainees and their records | SEC-2 |
| **Cannot** | See other trainees; edit company or MOA; give grades | SEC-2 |

### 2.5 OSPGE Staff (partner companies, every program)

**Agreed expectations (aike, 2026-12-07).** OSPGE keeps the school's list of partner companies accurate, so students only see companies the school can place them in. They must be able to:

1. Add and edit partner companies (address, map pin, skill requirements)
2. Record each company's MOA and renew it by changing its expiry date
3. Mark a company as no longer a partner by setting its MOA to expired, without deleting it, so past students' records stay
4. Post internship openings, edit them, and close them
5. See the companies students and advisers rated, and print them for the MOA review
6. Work across every program, not just one

They must not: see students' documents, grades or reports; create student or adviser accounts; change Settings.

Decisions with it (aike, 2026-12-07): setting the MOA to expired is our version of E-Practicum's "remove company" (no delete); no forms page for OSPGE until someone names a form they need; OSPGE stays refused from the SIP report (closes D2).

Open for OSPGE: test renewing an MOA, editing a posting and closing a posting.

The table below is the code-level detail.

| | What | ID |
|---|---|---|
| **Can** | Add and edit companies, coordinates and skill requirements | DUR-14, MAP-1, ASM-3 |
| **Can** | Add and edit MOAs and postings | DUR-14 |
| **See** | Company ratings, comments and adviser recommendations, printable | POST-8, 10 |
| **Cannot** | Open student, grade, account, report or Settings pages | SEC-2 |

**To decide (D2):** POST-7 is the SIP report *for* the OSPGE, but the code lets only coordinators and admins open or download it. Today the coordinator has to hand it over.

### 2.6 Administrator (every program)

**Agreed expectations (aike, 2026-12-07).** The Administrator sets up the school's practicum each term and keeps everyone's access right, but doesn't do the coordinators' daily work for them. They must be able to:

1. Set up departments and programs, including each program's required hours
2. Open terms and choose the current one
3. Create, deactivate and reset accounts for every role, including coordinators tied to their program
4. Set the checklist and upload the blank forms
5. Set the evaluation criteria and the skill assessment items
6. Do any coordinator task for any program, as a backup
7. Manage companies, MOAs and postings when OSPGE can't
8. Read the whole audit log

They must not: set final grades (the coordinator's); edit or delete the audit log; open student, adviser or supervisor portals as those users.

Decisions with it (aike, 2026-12-07): E-Practicum's Webmaster and Program Chair stay merged into this one role (Program Chairs not yet asked); required hours stay a per-program setting, never a number in the code (CLAUDE.md section 6).

Open for the admin: browser tests for creating staff accounts, departments and programs, the checklist and blank forms, evaluation criteria and skill assessment items. The audit-log usage check failed on 2026-12-07 (database password error), so how often these were used is unverified.

The table below is the code-level detail.

| | What | ID |
|---|---|---|
| **Can** | Do most coordinator work for any program | as 2.1 |
| **Can** | Create and manage every account type | DUR-1 |
| **Can** | Manage terms; blank forms; assessment questions | DUR-2, PRE-9, ASM-2 |
| **Can** | Manage departments, programs, checklist, evaluation criteria | none (N5) |
| **Can** | Manage companies, MOAs and postings as a backup | DUR-14 (D3) |
| **See** | Grades; the whole audit log | POST-5, DUR-15 |
| **Cannot** | Set final grades | POST-5 |

**Shared:** SEC-1 encryption, SEC-3 closed database, PLT-1 phones and PLT-2 deployment apply to every role. MAP-2 is the shared map. DUR-12 journal compliance (Later) would belong to the coordinator.

## 3. Built without a clear requirement ID

For each: **keep** (add an ID and source), **remove**, or **postpone**.

| # | Feature | Role | Recommendation |
|---|---|---|---|
| N1 | Read-only Partner companies page (aike approved 2026-11-21) | Coordinator | Keep |
| N2 | Read-only Checklist page (aike, 2026-11-10) | Coordinator | Keep, under PRE-9 |
| N3 | Withdraw an endorsement request | Student | Keep (saved twice, 2026-11-16) |
| N4 | Presentation schedule, score and comments | Coordinator, Admin | aike decides: is this part of the school's process? |
| N5 | Settings for departments, programs, checklist and criteria | Admin | Keep: school rules must stay settings |
| N6 | Messages (off; code and data remain) | All | Keep off; already decided |

## 4. Decisions for aike

| # | Question | Recommendation |
|---|---|---|
| D1 | Which finish line is the end goal? | Finish line 1; a small trial only if time allows |
| D2 | Should OSPGE open the SIP report directly? | Decided (aike, 2026-12-07): no; the coordinator hands it over |
| D3 | Does Admin keep backup access to companies, MOAs and postings? (open decision C3) | Keep as a backup |
| D4 | Should Admin be able to record presentation details, though not the grade? | Follow your answer to N4 |
| D6 | Opening a term gives every active student a new record, even one who finished (`ensurePlacementsForTerm`, read, not tested). Stop this for students who finished? | Yes, since a student takes only one practicum; first decide what "finished" means |
| D5 | Is each role's "cannot" list right? | Review the Coordinator first |

## 5. Corrections once approved (not made yet)

- `CLAUDE.md` section 1 says the coordinator has no companies page; N1 is an approved exception.
- `features-by-role.md` has old "not committed", "retest" and "never saved" notes to recheck.

## 6. Not ours to decide (school confirmation pending)

Official stages, required hours, requirement lists and eligibility (A3, A4); grading scale (E-2); whether the 2016 IRR is current (C-1); real data (A5). These stay settings or placeholders. See `docs/architecture/`.
