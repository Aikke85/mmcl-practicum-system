# Style guide (2026-11-17)

How pages in the practicum system look and behave. It describes what is built, so new pages match the old ones. Each rule names where it comes from:
- **[GOV.UK]**: the GOV.UK Design System, https://design-system.service.gov.uk/
- **[NN/g]**: Nielsen Norman Group
- **[WCAG]**: W3C Web Content Accessibility Guidelines 2.2, level AA
- **[Owner]**: a decision by aike recorded in `docs/status/`

If a rule and a page disagree, fix the page or change the rule here. Don't leave them different.

## 1. Tokens (`tailwind.config.ts`)

| Token | Value | Use |
|---|---|---|
| `navy` / `navy-deep` | `#00204E` / `#001C43` | Menu, the "needs you now" block, focus rings. School colour. [Owner] |
| `action` | `#1F5BB0` | The one main button per form, links, selected states (aike 2026-12-13: red reads as harsh). A lighter step of the navy; white on it 6.6:1. |
| `brand` | `#D0141B` | The logo, errors, rejections, danger buttons, Cancel and Log out only. MCL red, darkened from `#ED1C24` so it passes contrast. [WCAG 1.4.3] |
| `ink` | `#171B24` | Body text and headings. |
| `muted` / `muted-light` | `#5B6472` / `#5F6673` | Help text and secondary details. 5.1–6.0:1 on every background. [WCAG 1.4.3] |
| `surface` / `track` | `#F1F3F7` / `#EFF0F3` | Page background / progress tracks. |
| `border` | `#DDE2EA` | Thin dividers between rows. |
| `success`, `warn`, `info` (+ `-soft`) | green, amber, blue | Status words only. Never the only signal: the word is always there. [WCAG 1.4.1] |

Type: Montserrat (`--font-montserrat`). Fields are 16 px on phones so iPhones don't zoom in, and 14 px from `sm` up.

## 2. Page structure

1. **One leading element.** Every main page and every page about one student starts with the navy block that answers "what do I do now".
   - Student Home: `StudentHome.tsx`.
   - Staff pages about one student: `StaffLead.tsx`.

   The block shows the person's name, then "Needs you now" with links that jump to each waiting item. When nothing is waiting, it says so in one sentence. [NN/g heuristic 1, visibility of system status]
2. **Plain sections below it.** Each section has a heading (`Section` / `PageSection`), at most one line of help, then its content. No paragraphs explaining how the system works.
3. **Rows, not boxes.** A list is one white sheet with thin dividers (`Sheet`). Don't put a box inside a box. Forms sit on one white panel (`FormSheet`).
4. **Pending first.** Anything waiting for this user comes before finished items. Finished items can be folded (`<details>`), with a total on the folded line, e.g. "Week of Aug 24 · 40 h · 5 days".
5. **The way back.** Detail pages show "← Back to …" above the title on desktop, and an arrow on phones (`AppShell`).

## 3. Status words

A status is a coloured word (`StatusText`, `ReviewWord`), in sentence case. [GOV.UK task list research: uppercase statuses were harder to read, and people clicked status tags thinking they were buttons]

| Meaning | Word(s) | Tone |
|---|---|---|
| Finished, nothing to do | Approved, Acknowledged, Completed, Submitted, Accepted by company | green |
| Waiting for **this** user | Needs your review, To submit, Waiting for the company | amber (a pill is allowed here) |
| Waiting for someone else | Waiting for the company supervisor, Waiting for review | grey |
| Sent back, must be fixed | For revision (student), Returned, Rejected (with the reason underneath), Not approved | amber for the student, red on staff pages |
| Not possible yet | Cannot start yet, Available after … | grey, no link |
| A step someone else ticks (an office, the Dean) | Not yet done | grey |

Student documents (Requirements task list and the Home checklist) use exactly: **To submit**, **For review**, **For revision** (the reviewer's remark underneath), **Completed** (aike, 2026-12-13). **To submit** is blue and a link when the student can do the step now, and grey with no link when the phase has not opened yet or someone else completes the step; the phase line says "Done", "Ongoing" (with "2 of 3 done" under it) or "Upcoming"; a phase that has not opened says "Upcoming" on the phase line and "Upcoming: opens when <phase> is done." above its list (aike, 2026-12-13).

Pills (`Pill`) are reserved for a state that needs action from the person looking at the page. [Owner, rubric P3]

## 4. Buttons and links

- **One main action per form**, blue (`primary`). Approve is green (`success`), reject or return is red outline (`danger`), and so is **Cancel**, which stops a change (aike, 2026-12-13); others are `secondary`.
- **Size:** at least 44 × 44 px on phones for main buttons (`min-h-11`). Small text buttons such as "Undo" or "View letter" are at least 24 px tall (`min-h-6`). [WCAG 2.5.8 sets the 24 px minimum; 44 px follows Apple's and Google's touch-target guidance]
- **While sending:** the button says "Saving…" and is disabled, so a double click can't submit twice (`SubmitButton`). Saves take 1.8–3.7 s; see `docs/status/system-review/baseline-2026-11-17.md`. [NN/g response-time limits: 1–10 s needs visible feedback]
- **Ask first** (`confirm`) for anything others act on or that can't be undone in the app: issuing or declining a letter, the final grade, P/F/C, performance evaluation, deactivation, broadcasts, making a term current. [WCAG 3.3.4]
- Links say where they go ("View letter", "Go to the MOA page"), never "click here".

## 5. Forms and errors

Follows the [GOV.UK validation pattern](https://design-system.service.gov.uk/patterns/validation/). Built for the time record, journal, endorsement request, document upload and the supervisor's approve/reject. Other forms still use the older `Flash` banner and `KeepDraft`, and should move to this pattern when they are next changed.

- **One schema per form** (`lib/schemas.ts`, Zod), checked on the server with `validate()` (`lib/validate.ts`). The action takes `(state, formData)` and is used with React's `useActionState`.
- **The form is `noValidate`** and fields have no `required`, so the browser's own popups never appear. GOV.UK: "turn off HTML5 validation".
- **On a problem**, the action returns a `FormState` with:
  - one message per field (`errors`)
  - a message for the whole form (`message`)
  - what was typed (`values`)
- **`ErrorSummary`** sits at the top of the form:
  - it starts "There is a problem", lists every problem, and links each one to its field
  - keyboard focus moves to it
  - the page title starts with "Error:"
- **`FieldError` + `fieldProps()`** put the message between the label and the input, give the input a red border, and set `aria-invalid` and `aria-describedby`.
- **Wording:** "Enter …", "Choose …", "… must be …". No "please", "valid" or "invalid".
- **A chosen file** can't be kept by a browser, so the file message asks to choose it again.
- **Success** still redirects with `?ok=` to a green `Flash` (`role="status"`), saying what was saved.
- **Checked by** `tests/e2e/forms.spec.ts`.

## 6. Empty, locked and loading states

- **Empty:** one line that says why and what happens next ("No days waiting for you."). Never an empty filter or a dead button. [Rubric S1]
- **Locked:** a sentence saying when it opens ("Available after Pre-practicum is complete"), not a greyed-out button. [Rubric S4]
- **Loading:** each portal and `coordinator/students/[id]` has a `loading.tsx`. New `[id]` pages under a list need one too (the 2026-11-10 click bug).
- **Not found / not allowed:** the shared 404 page ("The page does not exist, or your account cannot open it").

## 7. Tables on phones

Below 640 px, `Table` turns each row into a stacked card with its column names. Wide report tables scroll sideways inside a focusable, labelled region. [NN/g, "Mobile Tables" (Schade, 2017): sideways scrolling is fine with clear cues; let users choose the data. WCAG 2.1.1: keyboard access] No page may scroll sideways at 390 px (checked by `npm run e2e`).

## 8. Words

- Use the people's names for things:
  - "Company supervisor", not "HTE rep"
  - "Rate your company", not "host evaluation"
  - "Docs" on the student's phone tab
- Staff terms are fine on staff pages:
  - MOA, OSPGE, SIP
  - IRR sources, folded behind "Show source"
- Dates are written "Sep 21, 2026", in Asia/Manila time (`formatDate`, `formatDateTime` in `lib/flash.ts`). Never write a raw `2026-09-21` in text people read.

## 9. Checks that enforce this

- `npm run e2e`:
  - axe-core WCAG 2.2 AA on every main page of every role, at 1440 px and 390 px
  - no sideways scroll
  - no script errors
  - access checks
  - the full lifecycle
- `npm test`: unit rules (hours, steps, encryption, matching).
- CI (`.github/workflows/ci.yml`): unit tests, lint, type check, build on every push.
