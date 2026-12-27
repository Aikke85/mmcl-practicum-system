# Overnight report, 2026-12-10 night to Fri 2026-12-11 06:00 (PLT-4)

Testing, fixing and refining every role, under aike's free rein until Fri 2026-12-11 06:00 (Manila). This report has the three deliverables aike asked for:
1. a tested and fixed system, with UI, UX and validation improvements;
2. a table of every fix, with the reason and the before and after;
3. five UI design proposals that keep MCL's look.

It ends with an assessment of the system against the goal.

All work ran on a production build (`next start`, localhost:3000) against the dev database, which is also the live site's database. Only synthetic demo or test accounts were used. Claude signed in to each one itself and named it in the log. Test data was deleted after each run: 49 users remain, and the endorsement letter counter for 2026 is still 25 (no letter was issued).

## 1. What was tested

The baseline is the Administrator hand walk of 2026-12-10 (`docs/superpowers/plans/2026-12-10-walk-baseline.md`), the most thorough test so far. It works in three steps:
- every form's normal path;
- every refusal, with the browser's own checks removed so the server's check is the one that answers;
- ids forged from another program, then a database check that the other program's row did not change.

The other roles were brought up to that baseline one at a time.

| Order | Role | How | Result | Record |
|---|---|---|---|---|
| 1 | Student Intern | Full walk: profile, skill assessment, endorsement request, uploads, time record, journal, company rating; refusals; another student's records forged in | 6 findings (S1–S6), all fixed; re-run passed (10.0 min) | `2026-12-11-student-walk.md` |
| 2 | Practicum Coordinator | Full walk, 11 groups (accounts and import, placement, checklist, document review, endorsements, grades, adviser assignment, announcements, sections, Checklist Send, qualified mark); BSCS records forged in | 9 findings (C1–C9), all fixed; re-run passed (7.5 min) | `2026-12-11-coordinator-walk.md` |
| 3 | Administrator across programs | Coordinator pages as the admin, on a BSCS student, with a BSIT adviser and section | Both refused, the student's placement unchanged | `2026-12-11-adviser-supervisor-ospge-sweep.md` |
| 4 | Practicum Adviser | Refusals on visit log, P/F/C evaluation, journal review, announcements; another program's student forged in | 8 server gaps found by reading the code, fixed; 10/10 refused in the walk | same |
| 5 | Company Supervisor | Refusals on attendance and announcements; another company's trainee forged in | 4 gaps fixed; 5/5 refused | same |
| 6 | OSPGE Staff | Refusals on company, MOA and posting forms | 9 gaps fixed; 10/10 refused | same |
| 7 | All roles, phone | Tab bar at 360 px wide: sideways scrolling and cut-off labels | 3 cut-off labels fixed; 0 left | this report |

The adviser, supervisor and OSPGE roles had full hand walks the night before (2026-12-10). This night added only the refusal pass they were missing.

## 2. Fixes: what, why, before and after

### Validation

The common cause: a box's limit (length, whole number, real date) was enforced only by the browser. Anyone who got past the browser could save 5,000 characters, a rating of 2.5 or the date "2026-02-31". Some of these showed the database's own error text. Every limit below now matches the box's own limit, so nothing a user could type before is refused now.

| # | Where | Before | After | Why |
|---|---|---|---|---|
| S1 | Student skill assessment, company rating; supervisor performance rating | 2.5 and 3.5 saved (the buttons offer only 1–5) | "Each answer is a whole number from 1 to 5." | Fractional scores broke the averages and the recommendations |
| S2 | Student profile: phone, address, guardian | 5,000-character phone saved | "Phone number must be 40 characters or fewer." | Data quality; the profile shows on staff pages |
| S3 | Student journal week | A week before the training start was accepted | "That week ends before your training start, Dec 1, 2026" | A journal outside the training made no sense in the reports |
| S4 | Student time record and journal date 2026-02-31 | Database text, or the wrong reason ("must be on or after your training start") | "Enter a real date, like 2026-12-01" | A user can't act on a database message |
| S5 | Student journal week start | A Wednesday made a second, overlapping week | Any day counts as that week's Monday; the message names the week | All 307 existing journals start on a Monday; weeks must not overlap |
| S6 | Company rating comments (student and supervisor) | 5,000 characters saved | "Comments must be 4,000 characters or fewer." | Matches the box |
| C1 | Coordinator account, CSV import: bad email | "Unable to validate email address: invalid format" (sign-in service's text) | "Enter an email address like name@live.mcl.edu.ph." | Plain words, with an example |
| C2 | Coordinator account and import: name, email, student number, position | 3,000-character name and student number saved | "Name must be 150 characters or fewer." (per field; import names the line) | Matches the boxes |
| C3 | Placement: dates, hours, company | Database texts (`date/time field value out of range`, `invalid input syntax for type integer: "300.5"`, a foreign-key name) | "Enter real dates for the start and end, like 2026-12-01.", "Required hours must be a whole number from 1 to 5000 …", "That company is not on the list. Choose another." | A user can't act on a database message |
| C4 | Placement position | 3,000 characters saved | "Position must be 150 characters or fewer." | Matches the box |
| C5 | Document review remarks | 3,000 characters saved and sent to the student | Refused over 1,000 | Matches the box; the student received it |
| C6 | Endorsement decline reason | 3,000 characters saved and sent | Refused over 500, before anything is issued or declined | Same |
| C7 | Grade: presentation time, comments, grade, notes | Database message; 5,000-character comments saved | "Enter the presentation date and time, like 2026-12-05 10:00." and limits, all checked before saving | Same |
| C8 | Coordinator announcements | 300-character title, 3,000-character message sent | Refused with the limit named | Same |
| C9 | Checklist Send note | 900 characters sent | Refused over 500 | Same |
| V1 | Adviser visit date 2026-02-31 | Database message | "Enter a real visit date, like 2026-12-01." | Same as S4 |
| V2–V4 | Adviser visit observations, supervisor feedback, company strengths | Any length saved | Refused over 4,000, field named | Matches the boxes |
| V6, V8 | Adviser P/F/C notes, journal remarks | Any length saved | Refused over 2,000 / 1,000 | Same |
| V9–V10, H4–H5 | Adviser and supervisor announcements | Any length sent | Refused over 150 / 2,000 | Same as C8 |
| H1–H2 | Supervisor attendance: date 2026-02-31, note | Database message; any length saved | "Pick a real date, like 2026-12-01."; refused over 300 | Same |
| O1–O3 | OSPGE company form, 10 text fields | Any length saved | Refused, field and limit named | Same |
| O5–O7 | OSPGE MOA dates, notes, link | Database message; any length | "Enter real dates, like 2026-12-01."; limits | Same |
| O8–O10 | OSPGE posting title, description, closing date | Any length; database message | Limits; "Enter a real closing date, like 2026-12-31." | Same |

Already correct and re-confirmed: forged ids from another program or company were refused for every role, and the other program's rows were unchanged in the database.

### UI and UX

| # | Where | Before | After | Why |
|---|---|---|---|---|
| U1 | Every form field and file picker (`components/ui/Form.tsx`, `FilePick.tsx`) | Border #DDE2EA, 1.30:1 against white | #7A8598, 3.73:1; #5C677A on hover | WCAG 1.4.11 asks for 3:1 for a field's outline; light fields were hard to find, above all on phones in daylight |
| U2 | Every field label | 12 px | 14 px, semibold | Labels were smaller than the text typed into the box, so the hierarchy was backwards |
| U3 | Every field hint | 11 px, #5F6673 | 13 px, #5B6472 | 11 px was below a comfortable reading size on phones; hints carry rules users need (formats, limits) |
| U4 | Success and error banners on every page (`Flash`) | Thin outline, normal weight; easy to miss at the top of a long page | 4 px left bar in the banner's colour (red for errors, green for success), medium weight | The banner is the only sign a save worked or failed. The bar shows the kind without relying on colour alone in the text |
| U5 | Phone tab bar labels, every role | 11 px | 12 px | Smallest text in the app, on the most-tapped control |
| U6 | Phone "More" sheet group names | 11 px, light grey | 12 px, #5B6472 | Same |
| U7 | Phone tab labels that got cut off at 360 px: coordinator and admin "SIP Report", adviser and supervisor "Announcements" | "SIP Repo…", "Announcem…" | "SIP", "Announce" (the sidebar keeps the full names) | A cut-off word reads as a bug; checked on all 6 roles, 0 cut-off labels and no sideways scrolling |

## 3. Five UI design proposals

Full analysis, tokens, contrast ratios, effort and mockups: `docs/design/2026-12-11-ui-proposals.md` (with `.html` mockups). They all keep MCL's navy (#00204E) and red (#D0141B), the seal and Montserrat. They differ in what they put first:

| # | Name | Core idea | Best for | Effort |
|---|---|---|---|---|
| 1 | Seal, Refined | Today's look with its faults fixed: one heading per page, one status component, visible field borders, a lead block on every dashboard, a larger type floor | Everyone; lowest risk before the defense | 1–2 sessions |
| 2 | Campus Task List | A white, list-first page per role, every screen a to-do list | Students on phones | 3–4 sessions, large nav change |
| 3 | Coordinator Desk | List and detail side by side, queue counts up top | Coordinators and advisers at a desk | 3 sessions |
| 4 | Cardinal Banner | Strong red-and-navy school banner on sign-in and home pages | The defense panel; school identity | 2 sessions |
| 5 | Journey Rail | A pre / during / post rail through every page | Showing the practicum's phases | 3 sessions |

**Recommendation:** build Proposal 1, plus the compact phase stepper from 5 and the queue strip from 3. Tonight's U1–U3 and U5 are already the first parts of Proposal 1. aike picks the direction first, and it gets a requirement ID and a plan (CLAUDE.md section 1a).

## 4. Checks run

| Check | Result |
|---|---|
| `npm run build` | Passed (final tree) |
| `npm run lint` | 0 errors (warnings: the old `<img>` in the endorsement letter; unused helpers in the temporary walk specs, deleted) |
| `npm test` | 140/140 |
| Full e2e suite after the coordinator fixes | 301/301 (48.7 min) |
| Adviser, supervisor and OSPGE e2e specs after their fixes | 100/100 (19.8 min) |
| role-gaps, a11y and students-monitoring after the UI changes | 158/159; the 1 failure (a11y adviser menu, 30 s page-load timeout) passed on re-run |
| Walks: student, coordinator, others, admin across programs | All passed on the fixed builds |

Commits: `1680224` (student), `e99f48c` (coordinator), and the final commit of this night (adviser, supervisor, OSPGE and UI).

## 5. Assessment against the goal

The goal (`docs/system-definition.md`): retrofit the seniors' 2018 E-Practicum without ever falling below it, add pre- and post-practicum and the company map, keep Encrypt-then-MAC, and add the skill assessment last. Defense around mid-January 2027.

**Where it stands: 56 of 57 Must requirements are done (98%). The open one is PLT-4, the defense walkthrough itself.**

- **Feature scope is done.** Pre-practicum (10/10), during (23/23), post-practicum (10/10), map (7/7) and security (6/7) are all built and proven by tests. Every E-Practicum function in the floor list is present.
- **Robustness is much better than three days ago.** Every role has now been walked to the same standard: normal path, refusals with the browser bypassed, and cross-program forging. Since 2026-12-09, 50+ findings have been fixed:
  - the hand walks: C1–C8, A4–A7, H1–H4, O1–O5, Ad1–Ad8;
  - tonight: S1–S6, C1–C9, and 21 adviser, supervisor and OSPGE server gaps (V, H, O above).
  None of tonight's findings was a security hole: forged ids from other programs were refused every time. They were data-quality gaps and unfriendly messages.
- **The UI is consistent and accessible at the basics** (axe checks in the e2e suite, field contrast now passing). It still looks like a prototype in places; Proposal 1 is the cheapest real step up.

**Not yet proven (what stands between this and "done"):**
1. **PLT-4 dry run 2 on the live site**: the final demo script walked end to end on the deployed URL. Nothing tonight ran against the live URL (local build, same database).
2. **F12 live-site timing**: aike runs it on the live site.
3. **A real phone**: tonight's phone checks used a 360 px browser viewport, not a touch device.
4. **The skill assessment layer (ASM-)** is scored L and not counted; it is the last item in the goal.
5. **Institutional rules**: hours, statuses and checklists stay settings. They are pending institutional sources (decision record A1–A5), and the panel may ask about them.

**My read:** the system is feature-complete for the defense and, after tonight, consistently validated across all six roles. The remaining risk is presentation, not function: the live-site dry run and a real phone check, both of which need aike.
