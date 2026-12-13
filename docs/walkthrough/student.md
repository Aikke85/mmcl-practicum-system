# Student Intern (`student`): walkthrough ledger

Method: [METHOD.md](METHOD.md). Settings: [PROJECT.md](PROJECT.md). History: the first walk, before this system, is recorded in [2026-12-12-student-verdicts.md](../defense/2026-12-12-student-verdicts.md) (aike's verdicts and every Refine).

## Ledger

Every function has aike's verdict from the first walk, so each starts at **2 Accepted**. No handoff has yet been proven by signing in as the receiver, so none is at level 3 or 4. The first walk predates the `Files:`/`Walked at:` lines, so the drop-back check starts when each function is next walked.

| # | Function | Page | Level | Handoff | Next |
|---|---|---|---|---|---|
| 1 | Sign in | `/login` | 2 Accepted | none | — |
| 2 | Home | `/student` | 2 Accepted | none (reads only) | — |
| 3 | Notifications (bell) | header | 2 Accepted | receives only | — |
| 4 | Profile | `/student/profile` | 2 Accepted | none | — |
| 5 | Skill assessment | `/student/assessment` | 2 Accepted | none in code | — |
| 6 | Companies | `/student/companies` | 2 Accepted | none (reads only) | — |
| 7 | Endorsements | `/student/endorsements` | 2 Accepted | **not proven** | prove (card below) |
| 8 | Requirements | `/student/requirements` | 2 Accepted | **partly proven** | prove (card below) |
| 9 | Daily time record | `/student/reports` | 2 Accepted | **not proven** | prove (card below) |
| 10 | Weekly journal | `/student/reports` | 2 Accepted | **not proven** | prove (card below) |
| 11 | Rate your company | `/student/evaluation` | 2 Accepted | **not proven** | prove (card below) |
| 12 | FAQ | `/faq` | 2 Accepted | none | — |
| 13 | Phone layout | all | 2 Accepted | none | — |

Functions with no handoff reach level 3 once re-walked against the current code (steps 1–5), since "no handoff" counts as proven.

## Cards to complete (functions that send something)

Receivers below are what the code does today ([Code] `app/student/actions.ts`, read 2026-12-13); who *should* receive it is asked at step 4. "Program staff" is `staffUserIdsFor(program)`: the program's coordinators plus every admin (`lib/practicum.ts`).

### 7. Endorsements (`/student/endorsements`)
Task: "I want my coordinator to send a letter to the company I chose."
Files: `app/student/endorsements/`, `app/student/actions.ts` (`requestEndorsement`, `withdrawEndorsement`, `reportEndorsementOutcome`)
Handoff: code sends to: request → notice to program staff, link `/coordinator/endorsements` [Code]; outcome (accepted / not accepted) → notice to program staff, link to the student's page [Code]; withdraw → no notice [Code]. Should reach: _ask aike_. Proven: —
Not checked: everything at step 4.
Trust: 2

### 8. Requirements (`/student/requirements`)
Task: "I want to hand in my documents and fix the ones that come back."
Files: `app/student/requirements/`, `app/student/actions.ts` (`uploadSubmission`)
Handoff: code sends to: upload → notice to program staff, link `/coordinator/requirements` [Code]. Partly proven 2026-12-13 in the first walk (Bea uploaded, Maria approved and returned, Bea got both notices) [Seen, by hand, before this system; no handoff test]. Should reach: _ask aike_.
Not checked: re-uploading a returned document; no handoff test yet.
Trust: 2

### 9. Daily time record (`/student/reports`)
Task: "I want to log today's hours so my supervisor can approve them."
Files: `app/student/reports/`, `app/student/actions.ts` (`addTimeRecord`)
Handoff: code sends **no notice** [Code]; the day appears in the supervisor's list as waiting. Should reach: _ask aike_ (is a list enough, or should the supervisor be notified?). Proven: —
Not checked: everything at step 4.
Trust: 2

### 10. Weekly journal (`/student/reports`)
Task: "I want to send this week's journal."
Files: `app/student/reports/`, `components/practicum/JournalForm.tsx`, `app/student/actions.ts` (`submitJournal`)
Handoff: code sends to: the supervisor always; the adviser **only when the placement has no supervisor** [Code, lines 361–362]. Should reach: _ask aike_ (the design assumed supervisor and adviser). Proven: —
Not checked: everything at step 4.
Trust: 2

### 11. Rate your company (`/student/evaluation`)
Task: "I want to rate the company I trained at."
Files: `app/student/evaluation/`, `app/forms/030k/`, `app/student/actions.ts` (`submitHostEvaluation`)
Handoff: code sends to: the adviser and program staff, no link [Code]. The 030K copy is visible to the student, adviser, coordinator and admin, never the supervisor (first walk). Should reach: _ask aike_. Proven: —
Not checked: everything at step 4; whether the notice with no link leads the receiver anywhere.
Trust: 2
