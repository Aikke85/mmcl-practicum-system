# Overnight walks, 2026-12-14: report for aike

aike, going to sleep (2026-12-14, about 00:30): "do every user and every function … I want to make sure you do what we have planned." What that covered and what waits for you: see "Ground rules" at the end.

Nothing is committed or pushed. Every check below was run in the session that wrote it.

## Done on aike's delegation (2026-12-14)

aike (2026-12-14): "Do all what you suggested and by 7pm later ill check it". Every item below was built or decided as the report proposed; the verdicts are Claude's call on that delegation, never aike's words. **Nothing is committed or pushed.**

| Item | What changed | Proof |
|---|---|---|
| AD3 + AF1 (Adviser 2) | The adviser home loses its Notifications column: notices are under the bell (with a pop-up, as the student's), and a new page `/faculty/updates` lists them all. My students gets the full width; the section stays on one line. | Unit "AD3/AF1", "AD3 bell" (failed first). Seen: `adviser-home-1280.png`, `-390.png`, `adviser-bell-open-1280.png`, `adviser-updates-390.png`; names one line (20 px). |
| AF2 + HF2 (Adviser 9, Supervisor 11) | "They get it as a notification under the bell." | Unit "AF2/HF2". Seen: `adviser-announcements-*.png`, `hte-announcements-*.png`. |
| AF3 (Adviser 4) | The student page shows the last 7 time-record days and "Show all 40 days"; Evaluations now sit above the P/F/C form. | Unit "AF3". Seen: `adviser-time-390.png` (7 rows, then 40), `adviser-evaluations-1280.png`. |
| AD1 (Adviser 7) | Decided: P/F/C stays open while Deployed. No code. | — |
| AF4 (Adviser 12) | FAQ: "use Log a visit under Company visits". | Unit "AF4". |
| XF1 (every staff role) | The menu no longer repeats the unread count; the bell carries it (quiet badge, as the student's). | Unit "XF1". Seen: `hte-home-1280.png`, `adviser-home-1280.png`, `admin-dashboard-1280.png`. |
| HF3 (Supervisor 6) | A day's rejection reason is limited to 300 on the server, as in the form (journal stays 500). | Unit "HF3" (300 ok, 301 refused; 500/501). |
| CD2 (Coordinator 24) | Decided: the Audit Log stays untouched. No code. | — |
| CF1 (Coordinator 24) | On a phone the Audit Log's Details wrap instead of "…". | Unit "CF1". Seen: `coordinator-audit-view-390.png`, `-1280.png`. |
| CD1 (Coordinator 2) | "Adviser endorsement" counts one mark per student this term (the latest visit), not every visit ever (San Pedro showed "7 yes" for 4 students). | Unit "CD1" (`lib/endorsement-marks.ts`). Seen: dashboard numbers match the database's placements this term. |
| CF3 (Coordinator 2) | "2 yes · 0 no" on one line on a phone. Cause: a two-line label floated into the next card row; every phone table's cells now contain their own float (`app/globals.css`, shared). | Unit "CF3". Seen: `coordinator-host-ratings-view-390.png` (each cell 26 px). |
| CQ1 (Coordinator 6) | New handoff test "Coordinator 6 placement form": Andrea to Endorsed with Bayside and Lorna → only Andrea and Lorna told; every placement field restored and compared. Never Deployed, never "accepted". | Full handoff run (below). |
| CF2 (Coordinator 21–22) | `docs/status/features-by-role.md`: four blank forms uploaded for every program (counted in the database first). | Database: 4 forms, all programs. |
| OF1 (OSPGE 4) | "Postings for every program are managed by the OSPGE (the administrator can too)." | Unit "OF1". Seen: `ospge-postings-390.png`. |
| OQ1 (OSPGE 2, 3) | New handoff test "OSPGE 2+3": a "[walk-test]" company and its MOA; Andrea and Maria see it; every row deleted (an MOA stores a link, not a file: nothing in storage); 0 notices. | Full handoff run (below). |
| MF1 (Admin 2–5, 7–8) | Every Settings text field's server limit equals its form maxLength, from one list (`SETTINGS_FIELDS`, `lib/settings-rules.ts`). | Unit "MF1" ×2 (forms equal the list; each action refuses max+1). |
| MQ1 (Admin 13) | Checked: the admin's More sheet scrolls to Profile and FAQ at 390 px; the student's fits. No fix needed. | Seen: `admin-more-bottom-390.png`, `student-more-bottom-390.png`. |

Screenshots: `tour-shots/verdicts-2026-12-14/` (local build, signed in to demo accounts). New test file: `tests/walk-staff-verdicts.test.ts` (13 tests, each failed before its change).

**Verdicts written** in every ledger (Good, or Refine where a fix was built; nothing Delete): Adviser, Supervisor, Coordinator, OSPGE, Admin. A function goes to **4 Locked** where its handoff test passed in the final run, otherwise **2 Accepted**.

**HF1 (added later the same day):** aike said "Do what you recommend". The supervisor home lost its Notifications column; the notices are under the bell, with "See all updates" at `/hte/updates`, as for the adviser. Screenshots `tour-shots/verdicts-2026-12-14/hf1-*.png`.

**Worth knowing:** the CF3 fix is in the shared phone-table style, so every table shown as cards on a phone now keeps each label beside its own value. `/faculty/updates` is a new page.

**Full handoff run** (`npx playwright test tests/e2e/handoffs/ --workers=1`, nothing else running, local production build): **26 passed (11.0 min)**, 2026-12-14 05:41–05:53 UTC, including the two new tests. The run before it had 25 passed, 1 failed: Coordinator 6's handoff passed, but its final check compared `updated_at`, which the database stamps on every update (`set_updated_at` trigger), so it can never be put back. That check failed before the notice cleanup, leaving its two notices (Andrea, Lorna), which were deleted by SQL. The test now leaves `updated_at` out and deletes notices before any check.

**Database after the run** (SQL, 2026-12-14): 0 notices since the first run started (05:29 UTC); 0 "[walk-test]" companies, announcements, postings or journals; Andrea back to Pre-practicum, no company, supervisor or adviser, her section unchanged; Gian Deployed, no P/F/C, 0 performance evaluations, 0 retakes, new-endorsement flag false, acceptance date 2026-10-09 01:00 UTC; `endorsement_counter` 2026 = 25.

**Checks** (2026-12-14, final code): `npm test` 183/183; `npx tsc --noEmit` only the two known errors in `tests/demo-data.test.ts`; `npm run lint` 0 errors (2 old warnings); `npm run build` compiled successfully (`/faculty/updates` built).

**Worth a lesson (for aike, not written):** a handoff test's cleanup must delete its notices before any check in `finally`, or a failing check leaves notices behind. `docs/lessons-learned.md` belongs to another session tonight, so it was not edited.

## In short (all six roles)

| Role | Ledger | Functions | Handoff tests | Bugs fixed | Open for you |
|---|---|---|---|---|---|
| Student Intern | [student.md](student.md) | done earlier | 6, `student.spec.ts` | F1, F2 (on your verdict) | 3 |
| Practicum Adviser | [adviser.md](adviser.md) | 13 | 4, `adviser.spec.ts` | none found | 7 |
| Company Supervisor | [supervisor.md](supervisor.md) | 14 | 6, `supervisor.spec.ts` | none found | 5 |
| Practicum Coordinator | [coordinator.md](coordinator.md) | 26 | 6, `coordinator.spec.ts` | none found | 7 |
| OSPGE | [ospge.md](ospge.md) | 7 | 1, `ospge.spec.ts` | none found | 3 |
| Administrator | [admin.md](admin.md) | 13 | 1, `admin.spec.ts` | none found | 3 |

- No role's function list was shown to you before walking (you were asleep). No verdict is yours yet: the new roles' functions are at **1 Walked**, written "1 Walked + handoff locked" where a handoff test proves them (they go to 4 Locked once you say Good).
- Each role's handoff tests passed when run on their own, and after each role the database was checked: 0 notices, every test row deleted or restored, endorsement counter still 25.
- **All 24 handoff tests pass together:** `npx playwright test tests/e2e/handoffs/`, run on its own, gave 24 passed (9.0 min). Afterwards: 0 notices, no test rows, every touched row restored, endorsement counter 25. An earlier full run overlapped with another session's run and had 4 failures; the last section explains it.
- Same family across roles: **the server's length limit ≠ the form's** in HF3 (supervisor reason 300/500) and MF1 (admin Settings with no server limit); **notices to every admin** (D2/D4/D6, AD2, HD1); **"on their dashboard"** wording (AF2, HF2).
- Not run on purpose (tonight's rules): placing a student, issuing a new letter number, grades, making a term current, creating accounts, saving real MOAs and companies, "Approve all days", "Everyone" broadcasts.
- `npm test` 168/168, `npm run lint` 0 errors (2 old warnings), `npx tsc --noEmit` only the two known errors in `tests/demo-data.test.ts` (2026-12-14). No app code changed tonight; new files: the five ledgers and five handoff test files.

## Student Intern: done

Ledger: [student.md](student.md). Every function that sends something is now at **3 Proven**: each handoff was proven by signing in as every receiver, and each is a handoff test in `tests/e2e/handoffs/student.spec.ts` (all 6 handoff tests passed together; the database checked afterwards: 0 notices left, letter counter back at 25, no test rows).

| # | Function | Proven chain |
|---|---|---|
| 7 | Endorsements | Andrea requests → Maria (only coordinators now, your D1) → issues → Andrea → answers → Maria |
| 8 | Requirements | Andrea uploads → Maria → returns with a remark → Andrea sees the remark |
| 9 | Time record | Gian saves a day (no notice) → supervisor sees it waiting → rejects → Gian sees the reason |
| 10 | Weekly journal | Gian → supervisor (adviser not yet) → approves → Ramon → acknowledges → Gian |
| 11 | Rate your company | Gabriel rates → adviser, Maria and admin told (the notice has no link) |

Fixed on your verdict ("Refine, fix F1 and F2"): F1 a student at the request limit now sees how to free a slot instead of a greyed form; F2 the reference, date and View letter stay on one line. D3 (a test run used a real letter number) is solved: the test puts the counter back.

### Waiting for you (one at a time, in this order)
1. ~~**F3 (Fix, 11):**~~ aike: "Add link" (2026-12-14). Done: the adviser's notice opens the student's adviser page, the coordinator's and admin's the coordinator page. Unit test "F3" (failed first), Student 11 handoff re-run (1 passed, Maria clicked through), 0 notices left; `npm test` 169/169, lint 0 errors, build OK. Not committed.
2. ~~**D2/D4/D6 (Decide, 7, 8, 11):**~~ aike: "Coordinators only" (2026-12-14). Done for all six notices about a program's student: endorsement outcome, upload, host evaluation, P/F/C (AD2), acceptance and performance evaluation (HD1). They reach the program's coordinators, and the admin only when a program has none (`programNoticeReceivers`). Unit test (failed first) and the Student, Adviser and Supervisor handoff tests, which now check that the admin gets nothing: 15 passed, 0 notices left. `npm test` 170/170, lint 0 errors, build OK. Not committed.
3. ~~**D5 (Decide, 9):**~~ aike: keep it (2026-12-14). A saved day notifies nobody; the supervisor's "Needs you now" count and the weekly journal notice remind them. No code change; Student 9's handoff test already checks that a saved day sends no notice.

## Other roles

See the sections below, added as each role is walked.

## Practicum Adviser: walked

Ledger: [adviser.md](adviser.md) (13 functions; the list was not shown to you first, you were asleep). Every function is at **1 Walked**: none has your verdict yet. The four that send something are proven by signing in as every receiver and locked as handoff tests in `tests/e2e/handoffs/adviser.spec.ts` (4 passed together; database checked afterwards: 0 notices, 0 test rows, Gian's P/F/C back to empty, letter counter 25). Sweep of all 7 adviser pages at laptop and phone width: 0 items.

| # | Function | Proven chain |
|---|---|---|
| 5 | Journal review | Ramon returns a week with a remark → Gian told which week, sees the remark |
| 6 | Company visit | Ramon logs a visit → no notice → Maria sees it on Gian's page |
| 7 | P/F/C | Ramon sends C → Maria (and every admin) told, the link opens Gian, the notes are there |
| 9 | Announcements | Ramon announces → exactly his 3 advisees told; Gian sees it in the bell |

Nothing was fixed: no bug found; every finding changes a page or a rule.

### Waiting for you (one at a time, in this order)
**Done on aike's delegation (2026-12-14):** every item below was built or decided; see the summary at the top.
1. **Verdicts:** Good / Refine / Delete per function (ledger table).
2. **AF2 (Fix, 9):** the Announcements page says students "see it on their dashboard"; since your Home verdict they see it under the bell. Change the line to "They get it as a notification under the bell."?
3. **AD3 (Decide, 2):** the adviser home keeps Notifications as a third column, which squeezes My students (AF1: "BSIT- / 4A"). Move them to the bell, as you chose for the student?
4. **AF3 (Fix, 4):** the student page lists all 40 time-record days between the P/F/C form and the evaluations it rests on. Show the last 7 with "Show all", and put Evaluations above the P/F/C form?
5. **AD1 (Decide, 7):** P/F/C can be sent while the student is still Deployed, before the supervisor's evaluation. Keep it open, or open it only after the supervisor's evaluation (a per-program setting, not a hard rule)?
6. ~~**AD2 (Decide, 7):**~~ decided with D2/D4/D6: coordinators only.
7. **AF4 (Fix, 12):** the FAQ says "Log a company visit"; the form says "Log a visit".

## Company Supervisor: walked

Ledger: [supervisor.md](supervisor.md) (14 functions; list not shown to you first). Every function at **1 Walked**, no verdicts. Six handoffs proven by signing in as each receiver, locked in `tests/e2e/handoffs/supervisor.spec.ts` (6 passed; database checked: 0 notices, 0 test rows, Gian's acceptance date restored). Sweep of the 5 supervisor pages: 0 items.

| # | Function | Proven chain |
|---|---|---|
| 4 | Confirm acceptance | Ana confirms → Gian, Ramon and Maria told, each link opens the student |
| 6 | Approve a day | no notice; the day counts (reject → Gian: Student 9) |
| 8 | Attendance | Ana marks a day absent → Gian told, sees the note |
| 9 | Journal | Ana rejects → Gian told which week, Ramon not (approve → Ramon: Student 10) |
| 10 | Performance evaluation | Ana rates → Ramon ("Average 4.00 / 5") and Maria told, both see it |
| 11 | Announcement to one | only Gian told |

Not run on purpose: **Approve all days** (it would approve Gian's 5 real waiting days).

### Waiting for you (one at a time)
**Done on aike's delegation (2026-12-14):** every item below was built or decided; see the summary at the top. HF1 was built later the same day on aike's "Do what you recommend".
1. **Verdicts** per function.
2. **XF1 (Fix, every staff role):** the menu badge counts unread notices ("1") right beside "6 items are waiting". Make it quiet like the student's, or show it only on the bell?
3. **HF2 (Fix):** same stale "on their dashboard" line as the adviser (AF2): one answer for both.
4. **HF3 (Fix):** a day's rejection reason is 300 in the form, 500 on the server (your rule: they match). Set the server to 300?
5. ~~**HD1 (Decide):**~~ decided with D2/D4/D6: coordinators only.

## Practicum Coordinator: walked

Ledger: [coordinator.md](coordinator.md) (26 functions; list not shown to you first). Every function at **1 Walked**, no verdicts. Six handoffs proven by signing in as each receiver, locked in `tests/e2e/handoffs/coordinator.spec.ts` (6 passed; database checked: 0 notices, 0 test rows, Andrea's adviser and Gian's flag restored, endorsement counter still 25). Sweep of the 16 coordinator pages: 9 items, all cut text on the Audit Log at phone width.

| # | Function | Proven chain |
|---|---|---|
| 4 | Reopen the skill assessment | Maria reopens with a reason → Gian told the reason; his page offers "Take the assessment again" |
| 5 | Allow a new endorsement (PRE-14) | Maria allows → Gian told, his request form opens; closing tells no one |
| 11 | Decline an endorsement | Maria declines with a remark → Andrea told, sees "Not approved" and the remark |
| 14 | Assign an adviser | Maria assigns Ramon → Andrea and Ramon told; Ramon sees her, her Home names him |
| 16 | Announcement | "Company supervisors of my interns" → only supervisors told; Ana sees it on her home |
| 22 | Send a blank form | Liability Waiver to "Practicum advisers" → only BSIT advisers told; the link downloads for Ramon |

Not run on purpose: the placement form (it places a student), issuing a letter (takes a number; proven in Student 7), grades, creating accounts. Adviser forms (DUR-20) could not be walked: none is uploaded.

Nothing was fixed: no bug found.

### Waiting for you (one at a time, in this order)
**Done on aike's delegation (2026-12-14):** every item below was built or decided; see the summary at the top.
1. **Verdicts** per function.
2. **CD2 (Decide, 24):** handoff tests leave their "[walk-test]" entries in the Audit Log (they delete notices and rows, not audit entries). Keep the log untouched (my recommendation), or let each test delete its audit entries?
3. **CF1 (Fix, 24):** on a phone the Audit Log's Details line is cut with "…". Let it wrap?
4. **CD1 (Decide, 2):** the dashboard's "Adviser endorsement" says e.g. "7 yes · 0 no" for a company with 2 evaluations. Should it count one mark per student this term?
5. **CF3 (Fix, 2):** on a phone the host-ratings card breaks "1 / yes · 0 no" over two lines.
6. **CQ1:** may a test change a demo student's placement form (status, supervisor) and restore it, to prove those notices?
7. **CF2 (docs):** `features-by-role.md` says no blank form is uploaded; four are. Fix at the next `/handoff`.

## OSPGE: walked

Ledger: [ospge.md](ospge.md) (7 functions; list not shown to you first). Every function at **1 Walked**, no verdicts. Sweep of the 6 OSPGE pages: 0 items. The OSPGE sends no notices (code); its handoffs are data other roles read. One proven and locked in `tests/e2e/handoffs/ospge.spec.ts` (1 passed; the posting deleted, 0 notices):

| # | Function | Proven chain |
|---|---|---|
| 4 | Postings | Olive publishes a Bayside posting → no notice; Andrea finds it under Companies with "Ask for a letter" |

Not run on purpose: MOA and company saves (they change real partners; proven earlier on synthetic companies). Nothing was fixed: no bug found.

### Waiting for you (one at a time)
**Done on aike's delegation (2026-12-14):** every item below was built or decided; see the summary at the top.
1. **Verdicts** per function.
2. **OF1 (Fix, 4):** the Postings page says postings "are managed by the administrator"; the OSPGE manages them. Change it to "managed by the OSPGE (the administrator can too)"?
3. **OQ1:** add a handoff test with a synthetic company and MOA that a student and the coordinator then see?

## Administrator: walked

Ledger: [admin.md](admin.md) (13 functions; list not shown to you first; the shared coordinator and OSPGE pages are in their own ledgers). Every function at **1 Walked**, no verdicts. Sweep of the 4 admin pages: 2 items, both the department name "CCIS" in Settings data (no finding). Settings send no notices; their data handoffs were proven earlier (`settings.spec.ts`, `role-gaps.spec.ts`) and not repeated. One handoff locked in `tests/e2e/handoffs/admin.spec.ts` (1 passed; 0 notices left):

| # | Function | Proven chain |
|---|---|---|
| 9 | School-wide announcement | Alex → "All company supervisors" → exactly every active supervisor of every program; Ana sees it |

Not run on purpose: making a term current, saving settings, staff accounts, "Everyone" (reaches non-demo accounts).

### Waiting for you (one at a time)
**Done on aike's delegation (2026-12-14):** every item below was built or decided; see the summary at the top.
1. **Verdicts** per function.
2. **MF1 (Fix, your rule):** Settings text fields (departments, programs, terms, checklist items, assessment) have form limits but none on the server. Add the same limits on the server with a unit test? Same family as HF3.
3. **MQ1:** on a phone, can the More sheet scroll to Profile and FAQ? The screenshot cuts it at Support; I could not tell whether that is the page or the capture.

## Ground rules for the night
- Done without asking (the plan): walking, proving handoffs with test notices to demo accounts and deleting them, handoff tests, ledgers and cards, unit tests for findings.
- Waiting for you: every verdict and Decide question; Fix items that change a page; every commit and push (your message did not mention them, CLAUDE.md 9).
- One walk at a time, in one session at a time: the handoff tests share one database and clean up notices by time, so two at once would delete each other's notices.

## Full handoff run (all roles together)

2026-12-14, `npx playwright test tests/e2e/handoffs/ --workers=1` against the local production build: **20 passed, 4 failed** (Coordinator 14, OSPGE 4, Student 9, Supervisor 6). All four failed on a notice-count check: notices were there that the test had not sent. The audit log shows every action twice, about a minute apart (for example two "Midterm visit week" broadcasts at 17:20:36 and 17:21:39 UTC), so a second run of the same tests overlapped with this one. Each test passed when run alone earlier tonight. Afterwards the database was clean: 0 notices from the last 2 hours, no test rows, Gian's and Andrea's rows restored, endorsement counter 25 (checked by SQL).

The overlapping run was the parent session's own full run (it confirmed this and stopped running tests).

**Clean run, 2026-12-14 17:28–17:37 UTC, with nothing else running: 24 passed (9.0 min), no test changed.** Database afterwards (SQL): 0 notices from the last 2 hours; 0 `[walk-test]` announcements, journals, visits, postings or retakes; no new `Form:` announcements; Andrea has 0 endorsement requests and no adviser; Gian has 40 time-record days, 0 performance evaluations, no P/F/C, new-endorsement flag false, acceptance date 2026-10-09 01:00 UTC; `endorsement_counter` 2026 = 25.
