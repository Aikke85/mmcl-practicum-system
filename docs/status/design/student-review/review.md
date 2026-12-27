# Student Intern section: UI/UX review, 2026-11-16

Review only. No code or data was changed. Judged as a student using it, and as a lead developer who has to defend each choice. Screenshots of every page at 1440 px and 390 px are in this folder (`<page>-desktop.png`, `<page>-phone.png`).

## The one-line verdict

The functions are right and real. The problem is presentation: each page explains how the system works (encryption, IRR, MOA, HTE, codes) instead of telling the student what to do next. Every page except the new dashboard is still the boxed-card-with-pills style that people read as "made by AI".

## What already makes sense (keep)

- **The new dashboard (design A):** one place that says where you are and what to do next.
- **One row per document on Requirements**, with version history and a "Download blank form" link.
- **Saving a DTR day again updates it** (one row per day), and the lunch rule is stated right on the form.
- **The skill-match idea:** ranking companies by documented requirements is the capstone's core and is defensible.
- **The endorsement history with coordinator remarks** is useful and honest.
- **Bottom navigation on phones** with the five main destinations.

## Page by page

### Dashboard (`/student`)
- **Purpose:** where am I, and what do I do now.
- **Sections:** the navy block (next action and hours), "Your practicum" (phase line and steps), "From your school" (updates).
- **Bug (from today's redesign):** the bell links to `/student#notifications`, but the new page has no element with that id, so clicking the bell no longer jumps to the updates. Fix: give "From your school" `id="notifications"`.
- The red "19" badge in the menu and the bell dot show the same count twice.
- The phase line labels ("Evaluation and completion") wrap to 3 lines on phones.

### Skill Assessment (`/student/assessment`)
- **Task:** take or retake the self-rating. 13 items × 5 choices; the page is 2,133 px tall on desktop and 3,868 px on phone.
- **Confusing:**
  - "1 · No experience … 5 · Advanced" is repeated under every item: 65 labels where one shared scale would do.
  - "Your answers are encrypted and signed before they are stored" is developer reassurance, not user help.
- **Layout:** the result and a full retake form sit on the same page. A student who has already taken it scrolls past 13 questions for nothing. Show the result, with "Retake" opening the form.
- **Result:** "4.00 / 5" with two decimals looks falsely precise for a self-rating.

### Companies (`/student/companies`)
- **Task:** find a company that fits me and ask for an endorsement (1 click to the Endorsements form, prefilled).
- **Jargon:**
  - The heading "Company discovery and alignment".
  - The intro "Companies with an active MOA, ranked… This is decision support only".
  - Requirement chips like "Network and Security ≥ 3.5": students won't read a ≥ threshold. Say "Needs: Network and Security (Working level)".
- **Looks gimmicky:**
  - Every company shows "Meets all requirements · skill fit 80%". With these placeholder questions, all three tie, so the percentage carries no information. Show the percentage only when it actually separates companies, or show a ranked "best fit" order without a number.
  - A building icon in a tinted square on every card.
- **Dead ends:**
  - The "Internship postings" search, two dropdowns and the Filter button stay on screen when there are 0 postings ("No open internship postings yet.").
  - The map repeats the list it sits under.
- **Logic:** Gian is already placed and accepted, but every company still offers "Request endorsement". After placement, this page should say so ("You're placed at NorthPeak") and hide or soften the request buttons.

### Endorsements (`/student/endorsements`)
- **Task:** request a letter (fill in 4 to 6 fields, then Send request).
- **Confusing form:**
  - The dropdown "Partner company (active MOA)" defaults to "Other company (not listed)".
  - The helper "Or leave blank and type a company that is not on the list" sits under a field that is never blank.
  - "Company name (only if not listed)" and "Company address" are always visible, even when a partner company is picked. Show them only for "Other company".
- **Logic:**
  - A placed, accepted student still sees the request form first. The history ("My endorsement requests") matters more at that point.
  - "Accepted by company" letters have no visible "View / print letter" link in the history.
- **Wording:** "To RETEST Decline Me, RETEST HR Officer · requested Nov 16, 2026" is a middle-dot meta string, and every status is a pill.

### Requirements (`/student/requirements`)
- **Task:** upload a document, or fix a returned one (choose file, then Upload).
- **Jargon:**
  - "Reviewed by: Not specified in the IRR" on 4 items. This means nothing to a student; hide it when unknown.
  - The form codes ("OVPAA-030A", "RESUME", "REPORT") are shown as big as the title. Keep the code small or behind the title.
  - The intro talks about encryption and tamper checks.
- **Visual:**
  - A box for each item inside a box for the page.
  - The browser's raw "Choose File / No file chosen" control.
  - Pills for every status.
- **Dead buttons:** locked items show a greyed "Upload" button next to "Available after Deployment is complete". A disabled button with nothing to do is noise; the sentence alone is enough.
- **Good:** "Download blank form", the version history, and the "Keep the signed original" hint.

### Weekly Reports (`/student/reports`)
- **Tasks:** log today's hours (date, time in, time out, Save day); submit this week's journal; see whether hours are approved.
- **Naming:** the menu says "Weekly Reports", but the page is mostly the daily time record. "Time & journal" or "DTR & journal" would match what's inside. The journal text says "Submit your daily journal once a week", which contradicts itself.
- **Form order:**
  - "Or hours" sits before "Time in / Time out", although times are the normal path and plain hours the exception. Put the exception last.
  - The 4-line instruction paragraph above the form.
- **Table:**
  - "Approved" is a pill on all 11 rows, and the "Notes" column is "—" on every row.
  - There are no weekly totals, which is what students and supervisors actually check.
  - On a phone, a 6-column, 12-row table is a long squeeze; the page is 4,519 px tall on phone.
- **Journals:**
  - Two pills per week ("Rejected by HTE" + "Returned", "Approved by HTE" + "Acknowledged"). Students don't know "HTE", and two statuses at once is unclear. One plain status per week is enough: "Approved", "Waiting for adviser", or "Returned: fix and resubmit".
- **Duplicate:** the "Hours" card repeats the dashboard's hours bar.

### Host Evaluation (`/student/evaluation`)
- **Task:** rate the company (6 × 1 to 5, a comment, then submit).
- **Fine as a form.**
- **Labels don't match:** the menu says "Host Evaluation" and the heading says "Evaluate your host"; "host" is jargon. "Rate your company" is clearer.
- **Timing:** it's open from day one. It makes more sense near the end of training; at least say when it's due.

### Profile (`/student/profile`)
- **Task:** keep contact details current.
- **Jargon:** "Stored encrypted" appears 3 times.
- **Wording:** "Student number · Program" uses a middle-dot label.
- **Logic:** the student can edit their own Section. That's normally set by the school, and it shows on the SIP report.

### FAQ (`/faq`)
- 8 short questions. Useful, but it duplicates hints already on each page. Fine as is.

## Across pages

1. **Two visual languages:** the dashboard is now plain lists, while every other page is boxes inside boxes with pills. Bring the other pages to the dashboard's rules: one sheet per list, thin dividers, a status as coloured text, no icon chips.
2. **Jargon students don't use:** MOA, HTE, IRR, OVPAA codes, "alignment", "decision support", "encrypted and signed". Keep these for staff pages and the thesis, not for students.
3. **Menu order vs. real order:**
   - The menu groups "Placement" (Skill Assessment, Companies, Endorsements) before "Practicum" (Requirements, Weekly Reports, Host Evaluation). The school's real order starts with pre-practicum documents (Intent Form, Resume) before the endorsement.
   - Placement pages stop mattering once a student is placed, but they stay at the top of the menu all term.
   - Suggestion: order the menu by what the student does most during the term, which is Requirements, then Time & journal, then Companies and Endorsements.
4. **The same thing shown more than once:**
   - Hours: dashboard and Weekly Reports.
   - Unread count: the menu badge and the bell.
   - Requirement status: dashboard and Requirements.
   - Companies: the Companies list, the map, and the Endorsements dropdown.
5. **After placement, the "find a company" pages keep inviting requests.** They should change to "You're placed".
6. **Explanations above every form** (4 lines on Weekly Reports, 2 on Requirements, 2 on Companies). Short labels and one line of help are enough.

## Suggested order of work (if you agree)

1. **Quick fixes:** the bell anchor, the jargon, the duplicate pills, the dead Upload buttons and empty filters, and the Endorsements form showing only relevant fields.
2. **Bring Requirements and Weekly Reports to the dashboard's style.** These are the two pages students use every week.
3. **Companies and Endorsements after placement:** change to a "You're placed" view.
4. **Assessment:** collapse the retake form, use one shared scale, and show the skill fit without fake precision.
