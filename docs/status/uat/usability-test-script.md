# Usability test kit (2026-11-17)

A ready-to-run script for testing the system with real people, one role at a time. The SUS questionnaire and its scoring are in [sus.md](sus.md).

## Why this design

- **5 people per role, then fix, then test again.** Nielsen found that the first 5 users of one kind reveal most usability problems (about 85% in his model). He recommends several small rounds with fixes in between, rather than one big test, and more users when the users differ a lot. Our roles differ a lot, so each role is its own group. (J. Nielsen, "Why You Only Need to Test with 5 Users", NN/g, 2000, https://www.nngroup.com/articles/why-you-only-need-to-test-with-5-users/)
- **Real tasks, not opinions.** Each task is something the role really does, with a clear end state that can be checked. We watch what people do, not what they say they would do.
- **SUS after each session** gives one comparable score per role and per round (Brooke, 1996). See [sus.md](sus.md).

Order: students first (most users, used weekly), then a coordinator and an adviser, then a company supervisor.

## Before each session

- **Device:** the participant's own phone for students and supervisors, a laptop for staff. Use the live or staging site, not localhost.
- **Accounts:** use the demo accounts or a fresh synthetic one. **No real student data** (decision A5).
- **Consent:** read it out:
  > "We're testing the system, not you. There are no wrong answers. You can stop at any time. We'll take notes on what happens on screen, not your name."
- **Recording:** none, unless the person agrees.
- **Running it:** one facilitator and one note-taker. The facilitator reads each task card and then stays quiet.
  - When asked a question, reply "What would you try?"
  - Help only after 2 minutes stuck. Mark that task "with help".

## Tasks

Each task has a **card** to read aloud, what counts as **success**, and what to **watch for**. Note for each task:
- **Result:** success / success with help / failed
- **Time** in seconds
- **Wrong turns:** each time they open the wrong page or start the wrong action
- **Hesitation:** more than 5 seconds of searching
- **Their words:** anything they say

### Student Intern (phone)

| # | Card (read aloud) | Success when | Watch for |
|---|---|---|---|
| S1 | "You worked today from 8 in the morning to 5 in the afternoon. Record it." | The day shows as "Waiting for the company supervisor" with 8 h | Finding "Time"; understanding that lunch is taken off |
| S2 | "Your coordinator returned one of your documents. Find out why, and send a corrected one." (Set up a returned document first.) | New version uploaded; status "Waiting for review" | Seeing "Returned" first; reading the remark; the file picker on a phone |
| S3 | "Send this week's journal." Then try to send it with only one word. | First try: the error message is understood and fixed; journal sent | Whether the error summary is noticed and the text is still there |
| S4 | "Ask the school for an endorsement letter to a company that suits you." | Request sent | Using Companies vs Endorsements; the company list |
| S5 | "How many hours do you still need?" | Correct number said aloud | Finding it on Home without help |
| S6 | "Rate the company you trained at." (Student must be deployed.) | Rating saved | Finding "Rate your company" |

### Practicum Coordinator (laptop)

| # | Card | Success when | Watch for |
|---|---|---|---|
| C1 | "A student uploaded a document. Review it and return it because the photo is missing." | Returned with a remark | Finding the queue vs the student page |
| C2 | "A student asked for an endorsement letter. Issue it and print it." | Letter issued and opened | The confirmation; finding the letter |
| C3 | "Give Prof. Ramon one more student." | Adviser assigned | Faculty Assignment vs the student page |
| C4 | "Encode the final grade for a student who has finished." Use one with a missing document first. | They notice the lock, say why, then encode for a finished student | Whether the lock reason is clear |
| C5 | "Send all your students a reminder about Friday's orientation." | Announcement sent to "All my students" | The audience words |
| C6 | "Download the SIP report for this term." | CSV downloaded | Finding SIP Report |

### Practicum Adviser (laptop or phone)

| # | Card | Success when | Watch for |
|---|---|---|---|
| A1 | "One of your students is waiting for you. Do what they need." | Journal acknowledged or returned | Using "Needs you now" |
| A2 | "You visited a student's company today. Record the visit, with a photo as proof." | Visit saved, proof opens | The long form |
| A3 | "Give a student a Pass." | P saved after the confirm | The P/F/C meaning |

### Company Supervisor (phone)

| # | Card | Success when | Watch for |
|---|---|---|---|
| H1 | "Your trainee logged some days. Approve the correct ones and reject one with a reason." | Days approved; one rejected with a reason | The reason rule; the error if it's left empty |
| H2 | "How many hours did your trainee work last week?" | Correct total said | The weekly totals |
| H3 | "Your trainee is almost done. Submit their evaluation." | Evaluation saved | Finding it; the rating buttons on a phone |

## Observation sheet (one per participant)

| Task | Result (S / H / F) | Time (s) | Wrong turns | Hesitations | Notes, quotes |
|---|---|---|---|---|---|
| 1 | | | | | |
| 2 | | | | | |
| 3 | | | | | |
| 4 | | | | | |
| 5 | | | | | |
| 6 | | | | | |

Participant code (no names): ____ · Role: ____ · Device: ____ · Date: ____ · Round: ____ · SUS score: ____

## After each round

1. **Tally per task:** success rate (S / total), median time, and the number of people who hesitated.
2. **List each problem once**, with how many people hit it, and a severity:
   - **Blocker:** couldn't finish
   - **Major:** finished with help or made a mistake
   - **Minor:** slowed down
3. **Fix the blockers and majors,** then run the next round with 5 new people.
4. **Record everything** in `docs/status/uat/round-<n>.md`: the tallies, the SUS scores ([sus.md](sus.md)) and the fixes. Then compare rounds.
