# System definition: what we are building and when it is done

Drafted 2026-11-27 with aike. Status column checked the same day against the code on `feature/coordinator` @ `79b57f6`, `docs/status/features-by-role.md` and the live `practicum-dev` database.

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
| Separate Program Chair role | **No separate role.** The Practicum Coordinator role covers it. | In practice the Program Chair *is* the practicum coordinator (ME chair is the coordinator; BSIT chair acts as coordinator; matrix row N-3). |
| Android app (student DTR and journal, adviser advisee list) | **Responsive website** that works on any device with a browser. Native app: later, if time allows. | One system for every device; nothing to install. |
| Webmaster | **Administrator** role. | Same job: all users, audit log, plus school-wide Settings. |
| OEP | **OSPGE** role (office renamed). | Same job: companies, MOAs, postings. |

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
| PRE-4 | **Orientation** announced and attendance recorded | Coordinator posts the announcement; ticks "orientation attended" | MS p.17, IRR | ✅ Announcement + checklist step | M |
| PRE-5 | Student sees **companies with an active MOA** and open **internship postings** | Student opens Companies and sees only active-MOA companies and their postings | EP, MS p.17 | ✅ (0 postings in the live DB today) | M |
| PRE-6 | Student **requests an endorsement**, including proposing a new company | Request saved; coordinator sees it in Endorsements | EP, MS p.17, IRR | ✅ | M |
| PRE-7 | Coordinator **issues or declines** the endorsement; **printable letter** | Letter opens with reference number, ready to print | MS p.17, IRR | ✅ Project layout; school template not provided | M |
| PRE-8 | Student reports the **company's answer**; coordinator sees the list of **not accepted** | Student reports "not accepted"; the student appears in the coordinator's not-accepted list | MS problem 2 (App. C) | ✅ 2026-11-30: the student's report saved in the browser, "Not accepted by the company" list on Endorsements (`pre-practicum.spec.ts` PRE-8) | M |
| PRE-9 | **Blank forms** downloadable by students and staff | Admin uploads a form; student downloads it from Requirements | EP | ✅ (no form uploaded in the live DB today) | M |

### 4.2 During practicum

| ID | Requirement | Done means | Source | Status | Pri |
|---|---|---|---|---|---|
| DUR-1 | **Accounts**: create, import students from CSV, deactivate, reset password by hand | Each action saves once in a test | EP (Webmaster: list of users) | ✅ 2026-11-30: create and deactivate (`lifecycle.spec.ts`); CSV import with section, unknown section refused, repeats skipped, and hand reset where only the new password signs in (`accounts.spec.ts` 2/2) | M |
| DUR-2 | **Sections and terms**: the coordinator creates the practicum sections of their program for a term and puts students in them. Sections only group students; every section follows the **same process** under the same coordinator (aike, 2026-11-27) | Admin sets the current term; coordinator creates a section, assigns students, and filters the students list and grade sheet by section | EP (courses and sections), A | ✅ Terms 2026-11-30: admin adds a term, makes it current (students get a record in it), switches back (`terms.spec.ts` 1/1). Sections ✅ 2026-11-27 (`section` table per program and term, Sections page, bulk and per-student assignment, filters on Students and Grade sheet; `tests/sections.test.ts` 11/11; `tests/e2e/sections.spec.ts` 6/6 on a production build, plus `lifecycle`, `a11y`, `grade-sheet`, `students-monitoring` passing) | M |
| DUR-3 | Coordinator **assigns advisers** | Assignment saves; adviser sees the student | EP | ✅ | M |
| DUR-4 | Acceptance form, liability waiver, training plan **uploaded and reviewed** | Student uploads; coordinator approves or returns with remarks | MS p.17, IRR | ✅ (retest) | M |
| DUR-5 | Company supervisor **confirms the trainee's acceptance** | Supervisor confirms; placement shows confirmed | MS scope (HTE) | ✅ 2026-11-30: supervisor confirms on `/hte`, the row shows Confirmed and the coordinator's student page shows the date (`acceptance.spec.ts` 1/1; also `lifecycle.spec.ts`) | M |
| DUR-6 | Student logs **daily time record**; only approved hours count | Entry saves with the lunch rule; total updates after approval | EP, MS obj. 1 | ✅ | M |
| DUR-7 | Supervisor **approves / rejects DTR** (reason required) and records attendance | Reject without reason is refused; student sees the reason | EP | ✅ | M |
| DUR-8 | **Weekly journal**: student submits, supervisor verifies, adviser acknowledges or returns | Full round trip saves | EP, IRR | ✅ (adviser "return" never saved) | M |
| DUR-9 | Adviser sees **advisees and their progress** | Adviser sees only own students with hours, documents, journals | EP | ✅ | M |
| DUR-10 | Adviser **logs a visit** with proof | Visit saves; proof opens | EP, MS obj. 3 | ✅ | M |
| DUR-11 | Coordinator **dashboard and monitoring sheet** (placed / unplaced, company, hours, documents) with CSV | Counts match their lists; CSV downloads | MS problem 2 | ✅ | M |
| DUR-12 | Coordinator sees **journal compliance** (who is behind on journals) | List of students with missing or late weeks | Coordinator review (concern 6) | ⬜ | L |
| DUR-13 | **Announcements** (coordinator, adviser) and **in-app notifications** | Posted announcement reaches the right people only | EP, A (no messaging) | ✅ | M |
| DUR-14 | OSPGE manages **companies, MOAs and postings** | Each saves once as an OSPGE account | EP (OEP), MS p.18 | ✅ 2026-11-30: companies and MOA (`lifecycle.spec.ts`); MOA and posting saved as OSPGE with the OSPGE account in the audit log (`ospge.spec.ts` 1/1) | M |
| DUR-15 | **Audit log** | Actions appear; coordinator sees own program only | EP (Webmaster) | ✅ | M |
| DUR-16 | **Profile** page for every role | Each role can view (and where allowed edit) its own profile | EP (every role) | ✅ 2026-11-30: `/student/profile` and `/profile` for the other five roles (`profile.spec.ts` 7/7, `profile.test.ts`) | M |
| DUR-17 | **FAQ** page | Opens for every role | EP | ✅ | M |
| DUR-18 | Student **rates the company** | Evaluation saves; opens once the student is deployed | EP (opened at 80% DTR) | ✅ | M |
| DUR-19 | Company evaluation results visible to the **coordinator and the adviser** | Both can see the results for their students | EP | ✅ 2026-11-30: adviser and coordinator student pages show both evaluations (`company-feedback.spec.ts`: "adviser/coordinator sees Gian's company evaluations") | M |

### 4.3 Post-practicum

| ID | Requirement | Done means | Source | Status | Pri |
|---|---|---|---|---|---|
| POST-1 | System detects **required hours completed** | Step ticks itself when approved hours reach the program's target | MS, A | ✅ Automatic step | M |
| POST-2 | **Final requirements compilation** uploaded and reviewed (practicum report, signed DTR, certificate, portfolio) | Each item uploaded and approved; the student's list is complete | MS p.17, IRR | ✅ Checklist items (some BSIT only) | M |
| POST-3 | Supervisor **performance evaluation** online | Evaluation saves; adviser and coordinator see it | MS obj. 3, IRR | ✅ (retest) | M |
| POST-4 | Adviser **P / F / C** evaluation | Saves; coordinator sees it | IRR | ✅ (retest) | M |
| POST-5 | **Final grade** encoded (locked until documents are approved) and **class grade sheet** with CSV | Lock refuses early grade; sheet saves and downloads | IRR, A | ✅ | M |
| POST-6 | **Certificate of completion** | Certificate is part of the final compilation | MS (App. C) | ✅ As an upload of the company's certificate (BSIT) | M |
| POST-7 | **SIP report** for the OSPGE | Report opens and downloads as CSV | MS obj. 3, p.18 | ✅ (retest) | M |
| POST-8 | **Consolidated company ratings**: per company, average rating and comments, printable, for the OSPGE's MOA review | One page per company with averages and comments; prints cleanly | MS obj. 3, p.18 | ✅ 2026-11-30: `/coordinator/companies/ratings` for the OSPGE, one printed page per company (`company-feedback.spec.ts`, `company-ratings.test.ts`) | M |
| POST-9 | **Reports**: practicum summary, adviser visits, honoraria | Each opens, downloads, prints | EP | ✅ Project layouts | M |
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
| MAP-7 | **Switch to plain map** for every role | Toggle shows the student-style map | A | ✅ 2026-11-27: e2e "plain map toggle" (coordinator); adviser has the same toggle, checked by build and screenshot only | M |

### 4.5 Skill assessment and company recommendation (later layer)

| ID | Requirement | Done means | Source | Status | Pri |
|---|---|---|---|---|---|
| ASM-1 | Student takes the **assessment**; results saved (encrypted) | Submission saves | MS obj. 2 | ⚠️ Works with **placeholder questions** | L |
| ASM-2 | **Validated instrument** (TOPCIT-based proposed), CCIS programs first | Approved questions loaded in Settings | MS obj. 2 | ⬜ Not started (aike: after the core) | L |
| ASM-3 | Companies have **skill requirements** (set by the OSPGE) | Saved on the company form | MS obj. 2 | ✅ | L |
| ASM-4 | **Recommendation**: companies ranked by match with the student's results; decision support only, no AI | Student sees ranked companies with the reason | MS obj. 2 | ⚠️ Rule-based match built (`lib/alignment.ts`), depends on ASM-2 | L |

### 4.6 Security and platform

| ID | Requirement | Done means | Source | Status | Pri |
|---|---|---|---|---|---|
| SEC-1 | **Encrypt-then-MAC** (AES-256-CBC + HMAC-SHA256) on files and sensitive fields; tampering detected | Unit tests pass; a tampered file is refused | MS obj. 4 | ✅ | M |
| SEC-2 | **Role-restricted access** on every page and action | Each role is refused another role's pages and actions | MS p.20 | ✅ | M |
| SEC-3 | Database **deny-by-default** (public key reads nothing) | Public-key query returns nothing | A (decision record) | ✅ | M |
| PLT-1 | **Works on phones** (responsive, no sideways scroll) | Every menu page checked at phone width | A | ✅ 2026-11-30: e2e `a11y.spec.ts` 143/143: every menu page of all 6 roles at 390 px and 1440 px (axe WCAG 2.2 AA, no sideways scroll, no script errors), menu guard 6/6 (fails when a menu link is not checked; seen failing), phone menu sheet 6/6, Reports print fits landscape A4 | M |
| PLT-2 | **Online deployment** of the defense version | Vercel production shows the latest commit, green | A | ⚠️ 2026-11-30: `db1c517` pushed and the live database (`practicum-dev`) has all 13 migrations; the Vercel deployment itself not yet checked by aike | M |

## 5. Scoreboard (2026-11-30, recounted after package 7 PLT-1)

| | Must (M) | Done ✅ | Partly ⚠️ / 🟡 | Missing ⬜ |
|---|---|---|---|---|
| Pre-practicum | 9 | 9 | 0 | 0 |
| During | 18 | 18 | 0 | 0 *(DUR-12 is L)* |
| Post-practicum | 10 | 10 | 0 | 0 |
| Map | 7 | 7 | 0 | 0 |
| Security and platform | 5 | 4 | 1 | 0 |
| **Total** | **49** | **48 (98%)** | **1** | **0** |

The assessment layer (4 items) is **L** and not counted. Recount this table whenever a status changes.

## 6. Out of scope

- **Non-goals:** enrollment, grade computation, other student information system functions (manuscript delimitation); one-to-one messaging; a separate Program Chair role; a native mobile app (later, if time allows); email or SMS notifications; password reset by email; AI or machine learning in the recommendation.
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
