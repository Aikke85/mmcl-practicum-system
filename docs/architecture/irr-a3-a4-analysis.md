# IRR Analysis for A3 and A4

**Project:** CCIS Practicum Information System
**Recorded:** 2026-09-29
**Purpose:** Extract the formal practicum rules from the institution's Practicum Supervision IRR, compare them with the current prototype, and record what A3 (workflow) and A4 (requirements and eligibility) still need.
**Related record:** `docs/architecture/decision-record-a1-a5.md`. That record has **not** been changed by this analysis. A3 and A4 remain **PENDING INSTITUTIONAL SOURCE** there until you decide whether the findings below justify changing their status.

## Evidence labels

| Label | Meaning |
|---|---|
| **FORMAL RULE** | Written in the IRR. Formal policy, not proof of how it is done today. |
| **ACTUAL PRACTICE NOT YET VERIFIED** | How programs really operate. Not confirmed by any source read so far. |
| **PROJECT** | Comes from the prototype code or project documents, not from the IRR. |

Page references use the printed footers "Page N of 6". Page contents: p.1 cover, purpose, scope, terms 1 to 4. p.2 terms 5 to 11 and admission procedures. p.3 enrolment, adviser assignment, and start of monitoring. p.4 rest of monitoring, evaluation of student-trainees, start of HTE selection. p.5 rest of HTE selection, start of HTE evaluation. p.6 rest of HTE evaluation, honorarium payment, form documents.

Where the IRR gives no answer, this document says **"Not specified in the IRR."** No gap has been filled from the prototype.

---

## 1. IRR identification, version, and currency caveats

| Item | Finding | Evidence |
|---|---|---|
| Title | Implementing Rules and Regulations: Practicum Supervision | p.1 |
| Institution named | Malayan Colleges Laguna (MCL) | p.1 |
| Document numbers | SPG-IRR-…-016 (middle part obscured in the scan). The policy list shows SPG-PD-016, "IRR on Practicum Supervision". Footer form number: QMO-023B | p.1 (all pages) |
| Version | Revision 01 | p.1 |
| Dates | Approved August 8, 2016. Implemented August 9, 2016 | p.1 |
| Circulation | Public | p.1 |
| Reason for change | Updated based on CHED CMO No. 23-s2009 and the Revised Guidelines for Student Internship Program in the Philippines (SIPP) for All Programs | p.1 |
| Internal inconsistency | Every page header reads "Revision No. 00, Revision Date February 16, 2016", while the cover box says Revision 01. The IRR does not explain this | pp.1 to 6 |
| Sign-offs | Prepared by Dr. Joy G. Hofilena (Proponent). Reviewed by Engr. Dennis H. Tablante (Chair, Council/Group). Approved by Engr. Dojie S. Maestrecampo (Executive Vice-President) | p.1 |
| Sections | Purpose, Scope, Definition of Terms (11 terms), Policies and Guidelines, Procedures on Student Admission (pre-practicum), Enrolling and Assignment of Practicum Advisers, Monitoring, Evaluation of Student-Trainees, Selection of HTE, Evaluation of HTE, Honorarium Payment of Practicum Adviser/Coordinator, Form Documents | pp.1 to 6 |

**Caveats**
1. **Not necessarily current.** The IRR dates from 2016. Whether it has been revised or replaced is **ACTUAL PRACTICE NOT YET VERIFIED**. The project's login page names the institution "Mapúa Malayan Colleges Laguna" (**PROJECT**), while the IRR says "Malayan Colleges Laguna (MCL)". The relationship between the two names was not established.
2. **Scanned copy.** The PDF has no text layer. It was read visually from page images. Small text may have been misread, and part of the document number and a stamp are obscured.
3. **Forms are listed, not reviewed.** The IRR names forms OVPAA-030A to 030K (p.6). The forms themselves have **not** been reviewed. Their current contents, numbering, and versions are unknown. Their existence in the IRR is not evidence of what the current forms contain.
4. **Referenced sources not read.** The IRR cites CHED CMO No. 23-s2009 and the SIPP guidelines (p.1). Neither was read. Practicum hours are not in this IRR and must not be assumed from those references.

---

## 2. Formal practicum workflow findings (A3)

The IRR presents its procedures as ordered tables with a description, an output, and a responsible party. It does not call them "stages". Rows are listed here in table order. "Preconditions" shows only what the IRR states.

### 2.1 Pre-practicum admission (p.2)

| Activity | Who performs it | Preconditions | Output | Evidence |
|---|---|---|---|---|
| Identify students who will enrol in practicum the following term | Program Chair | Not specified in the IRR | List of students who will take practicum | p.2, row 1 |
| Conduct practicum orientation and advising; present the practicum plan | Program Chair | Not specified in the IRR | Orientation Attendance Record | p.2, row 2 |
| Submit pre-practicum requirements to the program chair, "preferably one term prior to enrolment of the practicum course" | Student | Not specified in the IRR | Practicum Intent Form (OVPAA-030A) and resume with recent photo | p.2, row 3 |
| Check resume and photo for appropriateness and correctness of format | Program Chair | Resume submitted | Reviewed resume | p.2, row 4 |
| Identify preferred HTE and request an endorsement letter from the college | Student | Not specified in the IRR | List of preferred HTEs (maximum of 3 per request) | p.2, row 5 |
| Issue endorsement letter(s) to requesting students | Program Chair | Request made | Standard Endorsement Letter (per program) | p.2, row 6 |

### 2.2 Enrolment and adviser assignment (p.3)

| Activity | Who performs it | Preconditions | Output | Evidence |
|---|---|---|---|---|
| Enrol the practicum course | Student | Not specified in the IRR | Certificate of Matriculation | p.3, row 1 |
| Load the practicum course to the Practicum Coordinator | Program Chair | Not specified in the IRR | Acceptance of Teaching Assignment | p.3, row 2 |
| Assign a maximum of five (5) students to each practicum adviser on top of a 15-unit teaching load. Advisorship of the whole class may be assigned to the Coordinator, subject to the Dean's approval | Practicum Coordinator / Program Chair | Not specified in the IRR | List of Practicum Advisers and their students | p.3, row 3 |
| Satisfy the hiring requirements of the HTE | Student | Not specified in the IRR | Practicum Confirmation and Acceptance Form (OVPAA-030B) | p.3, row 4 |
| For new partner companies, coordinate with the HTE on the requirements/tasks the student should comply with before acceptance | Practicum Adviser | HTE is a new partner company | List of Requirements | p.3, sub-bullet |
| Submit the filled-out Practicum Confirmation and Acceptance Form | Student | Not specified in the IRR | Filled-out Form OVPAA-030B | p.3, row 5 |
| Agree with the Practicum Supervisor on learning/training outcomes | Student and Practicum Supervisor | Not specified in the IRR | Training Plan from the College (OVPAA-030D) | p.3, row 6 |
| Prepare a summary of student trainees and their respective HTE | Practicum Adviser | Not specified in the IRR | Summary of Practicum Placements (OVPAA-030E) | p.3, row 7 |

### 2.3 Monitoring (pp.3 to 4)

| Activity | Who performs it | Preconditions | Output | Evidence |
|---|---|---|---|---|
| Conduct practicum at the HTE and submit proof of attendance to the adviser weekly | Student | Not specified in the IRR | Daily Time Record (OVPAA-030H), or the HTE's DTR verified by the Training Supervisor | p.3 |
| Accomplish the Daily Journal (verified by the practicum supervisor), scan it, and submit it to the practicum adviser through the LMS weekly | Student | Not specified in the IRR | Daily journal uploaded weekly (OVPAA-030G) | p.3 |
| Check the Attendance Log Sheet and journal through the LMS weekly | Practicum Adviser | Weekly submissions | Remarks in the appropriate columns of the LMS grade center | p.3 |
| Conduct at least one (1) visit to all practicumers, "preferably halfway through the training period" | Practicum Adviser | Not specified in the IRR | Practicum Progress Report (OVPAA-030I) with proof of visit | p.3 |
| If the adviser cannot visit because the HTE is abroad or outside Metro Manila and CALABARZON, alternative means of communicating with the trainee(s) and supervisor(s) may be used | Practicum Adviser | HTE abroad or outside Metro Manila and CALABARZON | Proof of communication with the trainee and practicum supervisor (for example video logs or recordings, or e-mail with video link) | pp.3 to 4 |

### 2.4 Evaluation and completion (p.4)

| Activity | Who performs it | Preconditions | Output | Evidence |
|---|---|---|---|---|
| Rate the performance of the practicumer for the whole duration of the training | Practicum Supervisor | Not specified in the IRR | OJT Performance Evaluation Form (OVPAA-030J), based on the Training Plan | p.4, row 1 |
| Submit the practicum report one week after the end of training | Student | End of training | Practicum Report including the HTE Evaluation Form (OVPAA-030K) | p.4, row 2 |
| Conduct validation interview / oral presentation | Student, Adviser, Practicum Coordinator | Report submitted | Practicum Report/Portfolio including Forms OVPAA-030A to 030D and 030G to 030K | p.4, row 3 |
| Submit evaluation of students based on evaluation of the HTE and compliance to all practicum requirements: P – Pass, F – Fail, C – Continuing | Practicum Adviser | Not specified in the IRR | Adviser's report | p.4, row 4 |
| Encode letter grades based on consolidated evaluation reports | Practicum Coordinator | Adviser reports | Official Grade Sheet | p.4, row 5 |
| If the grade is "C", follow the standard procedures in grade completion set by the OCR | Student | Grade is "C" | NA | p.4, row 6 |
| Submit the Adviser's Report to the Practicum Coordinator / Program Chair | Advisers | Not specified in the IRR | Adviser's Report including Student Portfolio and Form OVPAA-030I | p.4, row 7 |
| Archive the OJT Portfolio | Program Chair | Not specified in the IRR | Archived Portfolio (digital if facility is available) | p.4, row 8 |
| Submit the Annual Report per program, based on CHED requirements, to the OVPAA | Program Chair | Not specified in the IRR | Uploaded file in SharePoint | p.4, last row |

The IRR says the coordinator "encodes letter grades" and the adviser reports P, F, or C. It does not say whether these are the same grades.

### 2.5 HTE selection and evaluation (institution level, pp.4 to 6)

| Activity | Who | Output | Evidence |
|---|---|---|---|
| Scout and select companies using the selection criteria | Program Chair | Shortlist of host companies | pp.4 to 5 |
| Endorse the list of qualified companies to the Dean | Program Chair | Not stated | p.5 |
| Review the list and endorse it to the VPAA | Dean | Submitted list of host companies | p.5 |
| Endorse the list to the MCL Management Committee for approval | VPAA | Endorsed list | p.5 |
| Approve the list of host companies | MCL Management Committee | Approved list | p.5 |
| Forward the approved list to the OEP for drafting of the MOA | VPAA | Transmittal form | p.5 |
| Facilitate drafting and signing of the MOA/MOU | OEP Director | Signed MOA/MOU | p.5 |
| Submit the list of approved host companies to CHED | OCR | Submitted list | pp.5 to 6 |
| Assess HTEs against the criteria in the HTE Evaluation Form (OVPAA-030K) | Practicum Coordinator | Assessment Summary per HTE | p.5 |
| Prepare and submit the HTE evaluation summary report to the Program Chair | Practicum Coordinator | Summary Report | p.5 |
| Review and endorse to the Dean the companies to be retained, removed from, or added to the approved list | Program Chair | Updated list of HTE | p.5 |
| Endorse the list to the VPAA; forward to the Management Committee; approve; forward to OEP; facilitate MOA/MOU for newly approved companies | Dean, VPAA, MCL Management Committee, VPAA, OEP Director | Endorsed list, forwarded list, approved list, transmittal form, signed MOA/MOU | pp.5 to 6 |

**HTE selection criteria (FORMAL RULE, pp.4 to 5):** students should be able to develop personal and professional skills through a reputable company operating for at least a year. The terms and conditions of the training should be covered by an MOA. The training outcomes should be specified in the training plan in order to assess the students' learning. The position to be acquired by the student in the HTE should be congruent with the student's future career.

### 2.6 Specific workflow questions

| Question | Finding |
|---|---|
| Are the steps sequential? | The tables are ordered top to bottom, but the IRR states no explicit sequencing rule. Not specified in the IRR. |
| Do activities overlap? | Weekly attendance and journal submissions and checks recur during the whole training (p.3). HTE selection and evaluation is an institution-level process separate from any one student (pp.4 to 6). Other overlaps: Not specified in the IRR. |
| Who approves or moves a student forward? | The IRR has no "advance the student" gate. The responsible-party column names who performs each step. The only explicit multi-level approval chain is for the HTE list (Program Chair, Dean, VPAA, MCL Management Committee) (p.5). |
| Rollback, withdrawal, change of placement | Not specified in the IRR. The nearest text is grade "C – Continuing" and the OCR's grade completion procedure (p.4). |
| Practicum duration and required hours | Not specified in the IRR. It says only "within a prescribed period of time" (p.1, term 1) and that the training plan includes areas/phases of training and time allotment (p.1, term 4). |
| Differences between programs or courses | The IRR states none. It applies to "All Programs" (p.1), and mentions an endorsement letter "per program" (p.2) and an annual report "per program" (p.4). The coordinator must belong to the student's program and the adviser to the same or relevant discipline (p.2, terms 8 and 9). Whether programs differ in practice is ACTUAL PRACTICE NOT YET VERIFIED. |

---

## 3. Formal requirements and document findings (A4)

The table lists every requirement or document the IRR mentions. **The forms' actual content and current versions have not been reviewed.**

| Requirement / document | Who submits | Who verifies / approves | When required | Acceptance / validation rule | Evidence |
|---|---|---|---|---|---|
| Practicum Letter of Intent / Practicum Intent Form (OVPAA-030A). The IRR uses both names | Student | Not specified in the IRR | "Preferably one term prior to enrolment" | Not specified in the IRR | p.2 row 3; p.6 |
| Resume with recent photo | Student | Program Chair | Same as above | Appropriateness and correctness of format | p.2 rows 3 to 4 |
| Orientation Attendance Record | Program Chair (produces) | Not specified in the IRR | At orientation | Not specified in the IRR | p.2 row 2 |
| List of preferred HTEs | Student | Not specified in the IRR | When requesting an endorsement letter | Maximum of 3 per request | p.2 row 5 |
| Standard Endorsement Letter (per program) | Issued by Program Chair | Program Chair | On the student's request | Not specified in the IRR | p.2 row 6 |
| Certificate of Matriculation | Student (as enrolment output) | Not specified in the IRR | At enrolment | Not specified in the IRR | p.3 row 1 |
| Liability Waiver (OVPAA-030C) | Not specified in the IRR | Not specified in the IRR | Not specified in the IRR. It appears in the forms list and in the portfolio contents only | 4 copies | p.6; p.4 row 3 |
| Practicum Confirmation and Acceptance Form (OVPAA-030B) | Student | Not specified in the IRR | After satisfying HTE hiring requirements | 3 copies | p.3 rows 4 to 5; p.6 |
| Training Plan (OVPAA-030D) | Student and Practicum Supervisor agree on it | Not specified in the IRR | Before or at the start of training | Based on agreed learning/training outcomes; 3 copies | p.3 row 6; p.6 |
| Summary of Practicum Placements (OVPAA-030E) | Practicum Adviser | Not specified in the IRR | Not specified. The honorarium row references it in the 2nd week of the term | 2 copies | p.3 row 7; p.6 |
| Daily Time Record (OVPAA-030H) or HTE DTR | Student | Training Supervisor verifies the HTE DTR | Weekly | Not specified in the IRR | p.3 |
| Daily Journal (OVPAA-030G) | Student | Practicum supervisor verifies | Uploaded weekly through the LMS | Not specified in the IRR | p.3 |
| Practicum Progress Report Form (OVPAA-030I) with proof of visit | Practicum Adviser | Not specified in the IRR | At least one visit, preferably halfway | Alternative proof of communication allowed only as described in section 2.3 | pp.3 to 4 |
| OJT Performance Evaluation Report (OVPAA-030J) | Practicum Supervisor | Not specified in the IRR | For the whole training duration | Based on the Training Plan | p.4 row 1 |
| HTE Evaluation Form (OVPAA-030K) | Student (with the report); assessed by Practicum Coordinator | Practicum Coordinator | One week after the end of training | Assessed against the criteria in the form | p.4 row 2; p.5 |
| Practicum Report / Portfolio | Student | Student, Adviser, Practicum Coordinator at the validation interview | One week after the end of training | Validation interview / oral presentation | p.4 row 3 |
| Adviser's Report | Practicum Adviser | Practicum Coordinator / Program Chair | After evaluation | Result P, F, or C | p.4 rows 4, 7 |
| Request for Practicum Honoraria (OVPAA-030F) | Practicum Coordinator | Program Chair, then Dean's Office | Initial request (50%) in the 2nd week of the term; final request (50%) at the end of the term | Not specified in the IRR | p.6 |

Form copies and custody (p.6): every form lists COLLEGE as custodian. Copies: 030A 2, 030B 3, 030C 4, 030D 3, 030E 2, 030F 3, 030G 1, 030H 1, 030I 3, 030J 1, 030K 1.

### 3.1 Other A4 findings

| Topic | Finding |
|---|---|
| Rejection behavior | Not specified in the IRR |
| Resubmission | Not specified in the IRR |
| Document version / history | Not specified in the IRR for documents. The IRR requires the OJT Portfolio to be archived, digitally if a facility is available (p.4) |
| Deadlines stated | Pre-practicum requirements "preferably one term prior to enrolment" (p.2). Weekly attendance proof and journal (p.3). Adviser visit "preferably halfway" (p.3). Practicum report "one week after the end of training" (p.4). Initial honorarium request in the "2nd week of the term" (p.6). All others: Not specified in the IRR |
| Requirements belonging to the company, not the student | MOA/MOU between the college and the partner establishment (p.2 term 6; p.5). HTE selection criteria (pp.4 to 5). The Practicum Supervisor's evaluation (030J) and verification of DTR and journal (pp.3 to 4). The HTE's own "hiring requirements" (p.3) |
| Completion and eligibility | The adviser's evaluation is based on the HTE's evaluation and "compliance to all practicum requirements", with results P, F, or C (p.4). The coordinator encodes the grades into the Official Grade Sheet (p.4) |
| "Export eligibility" | Not a concept in the IRR. Not specified in the IRR. The nearest outputs are the Official Grade Sheet, the list of approved host companies submitted to CHED by the OCR (pp.5 to 6), and the annual program report to the OVPAA (p.4) |
| Current submission channel | The IRR names an LMS for journal submission and adviser remarks (p.3) and SharePoint for the annual report (p.4). Which systems are in use now is ACTUAL PRACTICE NOT YET VERIFIED |

---

## 4. Role responsibilities (FORMAL RULE, IRR only)

| Role | What the IRR assigns | Evidence |
|---|---|---|
| **Student / Practicumer / Student-Trainee** | Submit intent form and resume. List preferred HTEs (max 3) and request endorsement. Enrol. Satisfy HTE hiring requirements. Submit the confirmation form. Agree on the training plan with the supervisor. Conduct the practicum. Submit weekly attendance proof and daily journal. Submit the practicum report including the HTE evaluation one week after training. Take part in the validation interview. Follow grade completion if "C" | pp.2 to 4 |
| **Practicum Coordinator** | Faculty of the same program; responsible for "all aspects" of the practicum program, including selection of host companies, student orientation and placement, evaluation and coordination with the HTE, and grade encoding. May assume adviser functions concurrently during summer terms subject to the Dean's approval. Also: assigns advisers with the Program Chair, takes part in the validation interview, encodes grades, assesses HTEs and submits the HTE summary report, prepares honorarium requests | p.2 term 9; pp.3 to 6 |
| **Practicum Adviser** | Faculty of the same or relevant discipline; guides students on arrangements and activities; conducts at least one visit to each student; evaluates students' reports; endorses final grades. Also: coordinates requirements with new partner HTEs, prepares the Summary of Practicum Placements, checks attendance and journal through the LMS weekly, prepares the Practicum Progress Report, submits the P/F/C evaluation and the Adviser's Report | p.2 term 8; pp.3 to 4 |
| **Program Chair** | Identifies students, conducts orientation, checks resumes, issues endorsement letters, loads the course to the coordinator, assigns advisers with the coordinator, archives the portfolio, submits the annual report, scouts and selects HTEs, reviews HTE evaluation results, endorses honorarium requests | pp.2 to 6 |
| **HTE (Host Training Establishment)** | A company that accommodates and supervises the training and industry-based learning of enrolled students | p.2 term 5 |
| **Practicum Supervisor / Training Supervisor** | An HTE employee who supervises the student's activities, assigns tasks, and evaluates performance. Agrees on the training plan, verifies the journal and DTR, rates performance with 030J | p.2 term 10; pp.3 to 4 |
| **Other roles named** | Dean (endorses HTE list, approves coordinator as adviser, honorarium). VPAA. MCL Management Committee (approves HTE list). OEP and OEP Director (MOA/MOU). OCR (submits approved list to CHED, grade completion procedure). Dean's Office and HRMO (honorarium). CHED (external) | pp.2 to 6 |

The IRR describes no responsibilities for system administrators, account provisioning, or password resets. **Not specified in the IRR.**

---

## 5. Items confirmed by the IRR

| Prototype item (PROJECT) | Support in the IRR (FORMAL RULE) |
|---|---|
| The three roles Student, Faculty Adviser, Coordinator (`app/login/page.tsx`, `middleware.ts`) | Student, Practicum Adviser, and Practicum Coordinator exist (pp.2 to 4). The IRR has additional roles the prototype lacks (section 7) |
| Adviser assignment page caps advisers at 5 (`MAX_STUDENTS = 5`, `app/coordinator/faculty/page.tsx:21`) | Maximum of five students per practicum adviser (p.3) |
| Faculty visit logs and monitoring content | At least one adviser visit and a Practicum Progress Report with proof of visit (p.3) |
| Text referring to a "host training establishment" | HTE definition (p.2 term 5) |
| Monitoring and evaluation as activities | Monitoring and evaluation procedures (pp.3 to 4) |
| Coordinator responsibilities for placement, HTE coordination, and evaluation | Practicum Coordinator definition (p.2 term 9) |
| The concept of an endorsement | Endorsement letter (p.2). See conflict 4 for the difference in meaning |
| Keeping company data (names, locations) | HTE selection and evaluation records (pp.4 to 6) |
| The decision record's A4 note that requirements involve documents and verification | The IRR lists forms and verifiers (section 3) |

---

## 6. Conflicts between the IRR and the prototype

These are surfaced for decision. None has been reconciled or changed.

1. **Adviser capacity.** PROJECT: `lib/data.ts:150-152` sets adviser capacities of 25, 25, and 20 with loads of 18, 14, and 9. `app/faculty/page.tsx:41,49` shows "Assigned Students 18" and "18 practicumers". FORMAL RULE: a maximum of 5 students per adviser (p.3), with the Coordinator able to advise the whole class with the Dean's approval. The prototype also conflicts with itself (5 on the assignment page, 25 in the data).
2. **Who reviews the application.** PROJECT: `app/student/page.tsx:49,137` says the application is under review by the faculty adviser, "Prof. Teodoro Revano". FORMAL RULE: the Program Chair checks pre-practicum submissions (p.2). Advisers are assigned later, at enrolment (p.3).
3. **MOA as a student requirement.** PROJECT: `lib/data.ts:157` lists "Pending: MOA signature" as a student's eligibility item. FORMAL RULE: the MOA is between the college and the HTE (p.2 term 6; p.5), not a student document.
4. **Meaning of "endorsement" and who places students.** PROJECT: "Endorsed" is a status after requirements are verified, leading to placement coordination. FORMAL RULE: the endorsement is a letter issued by the Program Chair to a student before the student approaches HTEs (p.2). The student lists up to 3 preferred HTEs (p.2) and confirms acceptance through Form OVPAA-030B (p.3). The Coordinator's responsibilities include "placement" (p.2 term 9). ACTUAL PRACTICE NOT YET VERIFIED as to who actually picks and confirms the HTE.
5. **Stage and status vocabulary.** PROJECT: stages Application, Requirements, Endorsement, Placement, Deployment, Monitoring, Evaluation, Completion, and statuses Under Review, Requirements Pending, Placement Pending, Deployed, For Evaluation, Completed. FORMAL RULE: the IRR uses none of these as stage names. Its outcomes are P, F, and C (p.4). The prototype has no Fail or Continuing state.
6. **Generic requirements.** PROJECT: "Application record", "Placement record", and "Supervision record". FORMAL RULE: the IRR's documents are the forms and items in section 3. The prototype's three items do not map to them.
7. **Virtual check-ins.** PROJECT: `lib/data.ts:113-116` shows a "Virtual check-in" for Vantage Data Systems in Biñan, Laguna. FORMAL RULE: alternative communication is allowed only if the HTE is abroad or outside Metro Manila and CALABARZON (pp.3 to 4). This is mock data, so it may not reflect a system rule.
8. **Progress percentages.** PROJECT: progress bars (for example 65%). FORMAL RULE: the IRR defines no progress percentage. Not specified in the IRR.
9. **Terminology.** PROJECT: "Faculty Adviser", "Company". FORMAL RULE: "Practicum Adviser", "HTE". A naming decision is needed.

---

## 7. Important requirements missing from the prototype

- **Roles and offices:** Program Chair and all of its functions. Practicum Supervisor (HTE side). Dean, VPAA, MCL Management Committee, OEP, OCR, and HRMO in their approval roles.
- **HTE approval workflow:** selection criteria, the approval chain, MOA/MOU signing, annual review (retain, remove, add), and submission to CHED (pp.4 to 6).
- **Pre-practicum steps:** orientation and attendance record, intent form, resume review, preferred HTE list (max 3), endorsement letter (p.2).
- **Enrolment step:** Certificate of Matriculation, and adviser assignment governed by the 5-student rule and the Dean's approval exception (p.3).
- **Forms:** OVPAA-030A to 030K, including the liability waiver and the training plan, plus form copies and custody (p.6).
- **Weekly monitoring:** attendance proof, daily journal, and adviser checks with remarks in the LMS (p.3).
- **Supervision outputs:** progress report with proof of visit, and proof of communication where the alternative applies (pp.3 to 4).
- **Evaluation:** supervisor rating (030J), student's HTE evaluation (030K), HTE assessment summary, validation interview or oral presentation, practicum report and portfolio, archiving (pp.4 to 5).
- **Grading:** P/F/C, Adviser's Report, Official Grade Sheet, and the "C" completion handling by the OCR (p.4).
- **Reporting:** annual program report to the OVPAA (p.4).
- **Honorarium requests:** initial 50% and final 50% (p.6). Whether this belongs in the system is a scope decision.
- **Not from the IRR:** the prototype's skill assessment and match-percentage recommendation have no basis in the IRR. This is not a conflict. The IRR asks only that the position be congruent with the student's future career (pp.4 to 5).

---

## 8. A3 decision updates

Nothing below changes the decision record. These are findings for you to review.

| A3 question (from the decision record) | Status after IRR | Basis |
|---|---|---|
| Official stages, their order, and definitions | **Partly answered (FORMAL RULE).** Ordered procedure groups and steps exist, but no named stage list | pp.2 to 4 |
| Who performs each transition and what must be true first | **Partly answered (FORMAL RULE).** Responsible parties given; preconditions mostly not | pp.2 to 6 |
| Rollback, withdrawal, and change-of-company rules | **Unanswered.** Not specified in the IRR | n/a |
| Whether all programs and courses follow the same workflow | **Formally generic (FORMAL RULE), "All Programs"; ACTUAL PRACTICE NOT YET VERIFIED** | p.1 |
| Practicum period and hour requirements | **Unanswered.** Not specified in the IRR | p.1 |
| How the IRR compares with actual implementation | **ACTUAL PRACTICE NOT YET VERIFIED** | n/a |

---

## 9. A4 decision updates

| A4 question (from the decision record) | Status after IRR | Basis |
|---|---|---|
| Real requirement catalog: documents, submitters, deadlines | **Mostly answered as FORMAL RULE** for the documents listed in section 3. The forms' current contents have not been reviewed | pp.2 to 6 |
| Who verifies each requirement | **Partly answered.** Verifiers stated for the resume, DTR, journal, and evaluation; not stated for several forms | pp.2 to 4 |
| Deadlines | **Partly answered** (list in section 3.1) | pp.2 to 6 |
| Rejection behavior | **Unanswered.** Not specified in the IRR | n/a |
| Resubmission and version history | **Unanswered.** Not specified in the IRR | n/a |
| What "eligible for export" means and who receives an export | **Unanswered.** The concept is not in the IRR | n/a |

---

## 10. Items still requiring verification

Sources that could resolve them: the coordinator, the Program Chair, the OCR and other school offices, current forms and checklists, and the CHED documents the IRR cites. The IRR is formal policy only.

| Item | Verify through |
|---|---|
| Whether the 2016 Rev 01 IRR is current or has been revised or replaced | School quality office (the IRR's CQIO stamp suggests one exists), coordinator |
| Current contents, numbering, and versions of forms OVPAA-030A to 030K | The actual forms and checklists |
| How the workflow runs in practice, including who picks and confirms the HTE | Coordinator and Program Chair interviews |
| Whether BSIT and BSCS (and other programs) differ | Coordinator and Program Chairs per program |
| Whether the Program Chair and Practicum Coordinator are separate people at CCIS | Coordinator |
| Practicum duration and required hours | CHED CMO No. 23-s2009 and SIPP guidelines, and the program's training manual |
| Grade completion procedure for "C" | OCR |
| Which LMS and SharePoint tools are in use and how the new system relates to them | School IT, coordinator |
| Whether honorarium requests and the annual report are in scope | Your decision, with the coordinator |
| Rejection, resubmission, and deadline rules for documents | Coordinator and the actual checklists |

---

## 11. A3/A4 unresolved questions

Only questions that remain unanswered after the IRR.

1. What are the official stage names, if the school uses any, and is the IRR's table order the actual order?
2. In practice, does the student find the HTE (max 3 preferred), or does the coordinator place students? Who confirms the placement?
3. Who reviews pre-practicum submissions in CCIS: the Program Chair, the coordinator, or the adviser?
4. Are the Program Chair and Practicum Coordinator different people at CCIS?
5. What are the practicum duration and required hours for each program? These are not in the IRR.
6. What are the rules for withdrawal, dropping, and changing placement mid-practicum?
7. What happens when a document is rejected or incomplete, and can it be resubmitted?
8. Who verifies each form that lists no verifier (030A, 030B, 030C, 030D, 030E)?
9. When is the Liability Waiver (030C) required, and by whom?
10. What are the deadlines the IRR does not state (for example the training plan and confirmation form)?
11. What does the adviser's "compliance to all practicum requirements" mean concretely?
12. Are P, F, and C the "letter grades" the coordinator encodes, or are there other grades?
13. What is the OCR's grade completion procedure for "C"?
14. What is "export eligibility" for, who receives it, and what does it contain?
15. Which LMS does the college use, and will the new system replace, feed, or read from it?
16. Are honorarium requests and the annual program report in scope for this system?
17. Is the 2016 IRR (Rev 01) current, and have the forms been renumbered or revised?
18. Do all programs and courses follow the IRR as written?

---

## Change history

- 2026-09-29: Document created from the completed IRR analysis. The decision record `decision-record-a1-a5.md` was not modified.
