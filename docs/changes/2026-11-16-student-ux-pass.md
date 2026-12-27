# Student section UX pass, 2026-11-16

Branch: `uat/day2`, **not committed** (live on the local dev server for aike to review). Based on the review in `docs/status/design/student-review/review.md`. aike approved the dashboard redesign ("design A") and then said "do what you think is the best" for the rest of the review (2026-11-16).

## Why

People who saw the student pages said they "smell like AI": identical white boxes inside boxes, a pill on every status, an icon chip on every line, and paragraphs explaining how the system works (encryption, MOA, HTE, IRR, OVPAA codes) instead of what the student should do. The functions were right; the presentation got in the way.

The rules every student page now follows (the same as the new dashboard):
- A plain heading and at most one line of help. No explanation paragraphs above forms.
- One white sheet per list, rows separated by thin lines. No boxes inside boxes.
- One status per row, as coloured text: green done, amber waiting, red returned or rejected, navy something to do, grey not yet. No pills, no icon chips.
- No staff or thesis words on student pages: no IRR, HTE, OSPGE, MOA, encryption notes. Form codes stay, but small and grey after the title.
- Only show what applies: no dead buttons, no filters with nothing to filter, no request forms after placement unless asked for.

Staff, adviser and supervisor pages look exactly as before. Shared components were changed only behind a student-only option (see Files).

## What changed, page by page

### Menu and top bar (all student pages)
- **Menu grouped by stage:** Home; Before placement (Skill Assessment, Companies, Endorsements); During practicum (Requirements, Time & Journal); After (Rate your company); Account (Profile, FAQ).
- **Once the student is placed,** the menu reorders to Home, During practicum, After, Before placement, Account, because the weekly pages matter most then.
- **Phone tabs:** Home, Requirements, Time, plus Companies before placement or Profile once placed.
- **Renames:**
  - "Dashboard" is now "Home".
  - "Weekly Reports" is now "Time & Journal", because the page is mostly the daily time record.
  - "Host Evaluation" is now "Rate your company", because "host" is jargon.
- **The unread count shows once,** as a number on the bell. It was on both the bell and the menu.
- **The bell jumps to "From your school" on Home again.** This was broken by the dashboard redesign earlier the same day.

### Home (`/student`)
- **Design A, built earlier today:** a navy block with the next action and the hours; "Your practicum" as a phase line plus the steps in the school's order, each with one status; "From your school" with notifications and announcements in one dated list.
- **The phase follows the placement status,** and unfinished items from earlier phases stay on top (aike's choice).

### Requirements (`/student/requirements`): "Your documents"
- **Layout:**
  - One summary line ("6 of 8 still to be approved").
  - Phases with "x of y approved" next to each heading.
  - One row per document: the title, the code small after it, and one status (Approved / For review / Returned / To submit / Not open yet).
- **Actions on each row:** the links it needs (View file, Download blank form, the date sent, earlier versions) and an upload form only when the row needs one.
- **Returned documents come first,** under "Returned to you", with the coordinator's remark in red and "Re-upload".
- **A styled "Choose file" button** shows the chosen file name, replacing the browser's raw control.
- **Locked items** say "Opens after your Deployment documents are approved". The greyed-out Upload button is gone.
- **Removed:**
  - "Reviewed by: Not specified in the IRR"
  - the encryption and tamper-check paragraph
- **Unchanged:** staff and advisers still use the original `RequirementList`.

### Time & Journal (`/student/reports`)
- **The hours line comes first:** "87.5 of 300 hours approved (29%)", plus how much is waiting.
- **"Log a day":**
  - Date, time in and time out, with the lunch rule as the field hint.
  - "Enter hours instead" is a small toggle; the exception comes last, not first.
  - "Fix" on a rejected day loads it back into the form with the supervisor's reason.
- **"This week's journal":** the week is filled in. "Fix" on a returned or rejected week loads that week's text back, and sending it again replaces it (the existing server behaviour).
- **Time records:**
  - Grouped by week, with a weekly total ("40 h approved, 8 h waiting").
  - Approved days are plain; only waiting or rejected days show a status.
  - A stacked list instead of a 6-column table, so it works on phones.
  - The phone page is 2,400 px tall instead of 4,500.
- **Journals:**
  - One status each (Approved / Waiting for supervisor / Waiting for adviser / Returned by adviser / Rejected by supervisor) instead of two pills such as "Rejected by HTE" + "Returned".
  - The remark shows under the status.
  - Long entries fold with "Read more".

### Companies (`/student/companies`): "Companies that fit your skills"
- **Fit in plain words instead of a percentage:**
  - "Good fit. You meet what they ask in …"
  - "Partial fit. Below their level in Networking (you're Basic, they ask Working)."
  - The old "Meets all requirements · skill fit 80%" pill showed the same number for every company with the placeholder questions, so it said nothing.
  - The ranking is unchanged (`lib/alignment.ts` was not touched).
- **Placed students** see "You're placed at …" first, and the "Ask for a letter" links are hidden.
- **Before the assessment,** a company shows what it looks for in level words ("Software Development (Working)") instead of "≥ 3.5".
- **Postings:** the filters only show when there are postings. With none, there is one line that points back to the company list.
- **Removed:** the building icon chips and the "MOA valid until" line. The map stays, as "Where they are".

### Endorsements (`/student/endorsements`)
- **The form:**
  - The company list starts at "Choose a company". "Company name" and "Company address" only appear (and are required) when "Other company" is picked; this is the new `EndorsementForm` client component.
  - Plain labels: "Address the letter to", "Their position".
- **History:**
  - Letters that were issued, accepted or not accepted all have "View letter".
  - Each request has one coloured status and the coordinator's remark.
  - "Did the company accept you? Yes, accepted / Not accepted" on issued letters.
- **Placed students** see "You're placed at …", then the history, with the form under "Request another endorsement".

### Skill Assessment (`/student/assessment`)
- **The result reads "Your skill levels":** one row per area with the level as a word (Proficient, Working…) and a small bar, instead of "4.00 / 5".
- **The 1–5 scale is explained once at the top.** Each question has five compact numbered buttons instead of 65 repeated labels.
- **When a result exists,** the questions sit behind "Retake assessment", with the last answers filled in.
- **Removed:** the encryption sentence and "CCIS programs only".

### Rate your company (`/student/evaluation`)
- **Opens only once the student is Deployed, Completed or Not completed.** This is checked on the server too (`submitHostEvaluation`); before that it says "Opens when your practicum is underway".
- **Removed:** "averaged per company for the coordinator and OSPGE".
- **Buttons and messages:** "Send my rating" / "Update my rating"; the message is now "Thank you. Your rating was saved."

### Profile (`/student/profile`)
- **"Your school record"** is read-only: name, email, student number, program, section.
- **"Contact details"** has one privacy line ("only visible to you and practicum staff") instead of three "Stored encrypted" hints.
- **Section can't be changed by students anymore.** `saveProfile` no longer writes it, because the school sets it and it appears on the SIP report.

## Files

| File | Change |
|---|---|
| `components/practicum/StudentUi.tsx` | New: `PageSection`, `Sheet`, `FormSheet`, `StatusText`, `EmptyLine` (student pages only). |
| `components/practicum/StudentHome.tsx` | New earlier today (dashboard); status per step, checklist order. |
| `components/practicum/StudentRequirements.tsx` | New: the student's document list. |
| `components/practicum/FilePick.tsx` | New: styled file chooser. |
| `components/practicum/DtrForm.tsx` | New: "Log a day" with the hours toggle. |
| `components/practicum/EndorsementForm.tsx` | New: request form that shows only the needed fields. |
| `app/student/page.tsx`, `requirements/page.tsx`, `reports/page.tsx`, `companies/page.tsx`, `endorsements/page.tsx`, `assessment/page.tsx`, `evaluation/page.tsx`, `profile/page.tsx` | Rewritten as above. |
| `app/student/actions.ts` | `saveProfile` no longer writes section; `submitHostEvaluation` opens once deployed; two messages reworded. |
| `lib/constants.ts` | `LEVELS` and `levelWord()` (the assessment's scale words). |
| `components/layout/RoleShell.tsx` | Student menu groups and labels; reorder once placed; `placed` prop; the student's count shows only on the bell. Other roles unchanged. |
| `components/layout/AppShell.tsx` | `quietBadge` on a menu item (used only by the student menu); the bell shows the number when it is set. Other roles still see the dot and the menu badge. |
| `components/layout/PortalLayout.tsx` | Works out `placed` for students (one query on the current term's placement). |

No migration, no new dependency.

## How it was tested

- **Type check and lint** after each batch: clean.
- **Every student page** at 1440 and 390 px on the dev server: no sideways scroll, no console errors. Screenshots are in `docs/status/design/student-review/after/`.
- **Functional check of each action as the student** (`run-ux-functional.mjs`, RETEST data, cleaned up afterwards):
  - **Profile:** contact details save and the section stays unchanged.
  - **Assessment:** retake saves, then sends the student to Companies (existing behaviour).
  - **Endorsements:** the "Other company" fields appear only when picked; a request is sent, then withdrawn.
  - **Requirements:** a document is uploaded and its row shows "For review".
  - **Time & Journal:**
    - a day is saved from times (09:00–18:00 gives 8 h) and from the hours toggle (4 h);
    - "Fix" prefills the form;
    - the week total is shown;
    - a journal is submitted, and "Fix" on a returned week loads its text.
  - **Rate your company:** the rating is sent.
  - **Bell:** shows the count and lands on the updates.
- **Cleanup:** the RETEST days, journal and upload were deleted afterwards. Gian's approved hours are unchanged at 87.5.

## Still open

- Two checklist texts in Settings still say "HTE" ("Agreed with the HTE practicum supervisor", "Practicum Report (with HTE Evaluation Form OVPAA-030K)"). The admin can reword them; they are data, not code.
- The final `npm test`, the production build and the full screenshot set are recorded in the report for this pass.
