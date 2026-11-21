# System review rubric (2026-11-16)

Every page is scored against these checks in [findings.md](findings.md). Each check names its source. "Project rule" means a rule from the owner's design decisions, not an outside standard.

## 1. Usability heuristics

Source: Jakob Nielsen, *10 Usability Heuristics for User Interface Design* (NN/g, 1994, updated 2020). https://www.nngroup.com/articles/ten-usability-heuristics/

| # | Heuristic | What we check on a page |
|---|---|---|
| H1 | Visibility of system status | After every save the page says what happened. Statuses use words, not only colours. Pending buttons say "Saving…". |
| H2 | Match with the real world | Words the user uses. No database or staff terms on a role's pages that the role doesn't use (for example "HTE" on student pages). |
| H3 | User control and freedom | Withdraw, undo or edit where it makes sense. No dead ends. |
| H4 | Consistency and standards | The same thing has the same name, place and look across roles. |
| H5 | Error prevention | Required fields marked. Impossible values blocked before sending. Destructive actions ask first. |
| H6 | Recognition rather than recall | Pickers instead of typed IDs. Context, such as the student's name and week, is shown next to the action. |
| H7 | Flexibility and efficiency | Bulk actions where staff repeat the same action, such as approving DTR days. |
| H8 | Aesthetic and minimalist design | One leading element per page. No repeated information. No explanations of how the system works. |
| H9 | Recover from errors | The message says what is wrong and how to fix it. What the user typed is kept. |
| H10 | Help and documentation | One line of help where it's needed. The FAQ exists. |

## 2. Accessibility: WCAG 2.2 level AA

Source: W3C, *Web Content Accessibility Guidelines (WCAG) 2.2*, W3C Recommendation. https://www.w3.org/TR/WCAG22/

| SC | Name | Check |
|---|---|---|
| 1.4.3 | Contrast (Minimum), AA | Text at least 4.5:1, large text at least 3:1 (measured by axe-core). |
| 1.4.11 | Non-text Contrast, AA | Input borders and focus rings at least 3:1. |
| 1.4.10 | Reflow, AA | Usable at 320 CSS px with no horizontal scroll. We test 390 px, plus 320 px for spot checks. |
| 2.4.7 | Focus Visible, AA | Every control shows a visible focus ring. |
| 2.4.11 | Focus Not Obscured (Minimum), AA | A sticky header or bottom bar doesn't hide the focused control. |
| 2.5.8 | Target Size (Minimum), AA | Targets at least 24 × 24 CSS px, or enough spacing around them. |
| 3.3.1 | Error Identification, A | Errors are described in text. |
| 3.3.2 | Labels or Instructions, A | Every input has a visible label. |
| 3.3.3 | Error Suggestion, AA | Errors say how to fix the problem. |
| 3.3.4 | Error Prevention (Legal, Financial, Data), AA | Grades, evaluations and account changes can be checked and confirmed before they're final. |
| 3.3.7 | Redundant Entry, A | Information the user already entered isn't asked for again in the same flow. |
| 3.2.3 | Consistent Navigation, AA | The menu keeps the same order on every page of a role. |
| 4.1.3 | Status Messages, AA | Save messages are announced, using `role="status"` or `alert`. |

Automated part: axe-core 4.x with the `wcag2a`, `wcag2aa`, `wcag21aa` and `wcag22aa` tags runs on every page. Automated tools catch only some WCAG issues, so the items above are also checked by hand.

## 3. Forms

Source: NN/g, *10 Design Guidelines for Reporting Errors in Forms*, https://www.nngroup.com/articles/errors-forms-design-guidelines/, and *Error-Message Guidelines*, https://www.nngroup.com/articles/error-message-guidelines/

- F1 The error appears next to the field it's about, or a summary at the top names the field.
- F2 **What the user typed is kept** when the server refuses the form. Long text such as journals, observations and remarks must never be lost.
- F3 No error shows before the user has finished the field.
- F4 Colour isn't the only signal.
- F5 The confirmation says exactly what was saved and what happens next.

## 4. Page states

- S1 Empty state: says why the page is empty and what to do next. No dead filters on empty lists.
- S2 Error state: a friendly page instead of a stack trace. A 404 for a missing record.
- S3 Loading state: a skeleton or "Loading…" on slow routes, and every `[id]` route has its own `loading.tsx` (project lesson from the 2026-11-10 click bug).
- S4 Locked state: a sentence saying when it opens, not a greyed-out button with no reason.

## 5. Project rules (owner's design language, from the student UX pass)

- P1 One leading element per page: the navy block that answers "what do I do now".
- P2 Plain rows on one sheet. No box inside a box.
- P3 Pills only for states that need action. Other statuses are coloured words.
- P4 No icon chip on every row.
- P5 Plain words. Staff terms only on staff pages.
- P6 Don't show the same information twice on one page or in one flow.
- P7 School look: navy `#00204E`, red `#D0141B`, Montserrat.
- P8 Phone first for students and supervisors, laptop first for staff (but no horizontal scroll at 390 px).

## Severity

- **Blocker:** a user can't finish a core task, data is wrong or lost, or someone can see or change data that isn't theirs.
- **Major:** the task works, but users are likely to fail, give up, or make mistakes. Includes WCAG AA failures on core tasks.
- **Minor:** cosmetic issues, wording, or consistency.
