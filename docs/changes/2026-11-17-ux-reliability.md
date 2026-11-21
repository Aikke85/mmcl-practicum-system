# UX and reliability, evidence-based (2026-11-17)

Branch `uat/day2`, **not committed**. aike asked for research-led UI/UX work "to make it better and most of all do its job reliably", then said "do what you have to do" (2026-11-17) on the plan. That plan was: protect what works, test with users, GOV.UK forms, the task list, then speed. Research and baseline: [`docs/status/system-review/baseline-2026-11-17.md`](../status/system-review/baseline-2026-11-17.md).

No database or migration changes. Business rules are unchanged; only where they are checked and how errors are shown.

## 1. Tests inside the project, and CI

- **`npm run e2e`** runs Playwright 1.52 with `@axe-core/playwright` 4.10 (dev dependencies only) and `playwright.config.ts`. It runs against a running app, on Edge on Windows. `playwright-core` is pinned to 1.52.0 with an npm `overrides` entry, so axe uses the same copy.
  - `tests/e2e/access.spec.ts`:
    - every role refused from other roles' pages and other students' records
    - the raw HTML checked for other people's names
    - signed-out visitors
    - export links
    - direct server-action calls, including bug B1
  - `tests/e2e/a11y.spec.ts`: axe WCAG 2.2 A/AA, no sideways scroll and no script errors, on 27 main pages of all 6 roles, at 1440 and 390 px.
  - `tests/e2e/lifecycle.spec.ts`: one synthetic student through the whole practicum in 11 ordered steps, each checked in the database. Its UAT-TEST data is deleted afterwards (`tests/e2e/uat-data.ts`).
  - `tests/e2e/forms.spec.ts`: the GOV.UK error pattern on the converted forms (section 3).
  - The demo password is **not** in the repo; pass it as `E2E_PASSWORD`. The database key is read from `.env.local` and never printed.
- **CI:** `.github/workflows/ci.yml` runs `npm ci`, unit tests, lint, the type check and the build on every push and pull request.
  - It uses no secrets and no database; Supabase values are placeholders.
  - The e2e suite stays on the PC until a separate test database exists.
- **Unit tests:** 20 → 25. `tests/time-format.test.ts` covers Manila dates on a UTC server.

## 2. Style guide

[`docs/design/style-guide.md`](../design/style-guide.md) records what is built, with sources (GOV.UK, NN/g, WCAG):
- tokens
- page structure
- status words
- buttons (44 px on phones)
- forms and errors
- empty, locked and loading states
- tables on phones
- wording
- the checks that enforce each rule

## 3. Forms: GOV.UK validation pattern

Source: https://design-system.service.gov.uk/patterns/validation/

| Part | File |
|---|---|
| One schema per form (Zod 3.24.2), checked on the server | `lib/schemas.ts`, `lib/validate.ts` |
| What an action returns when it can't save: per-field messages, a form message, the typed values | `lib/form-state.ts` |
| Error summary ("There is a problem", links to each field, focus moves to it, title starts "Error:") | `components/ui/ErrorSummary.tsx` |
| Message next to the field, red border, `aria-invalid` and `aria-describedby` | `ErrorSummary.tsx` (`FieldError`, `fieldProps`), `components/ui/Form.tsx` (`Field` error slot) |

Converted, using `useActionState` and `noValidate` (no browser popups):

| Form | Action | Component |
|---|---|---|
| Student: log a day | `addTimeRecord` | `DtrForm.tsx` |
| Student: weekly journal | `submitJournal` | `JournalForm.tsx` (new) |
| Student: endorsement request | `requestEndorsement` | `EndorsementForm.tsx` |
| Student: document upload | `uploadSubmission` | `UploadForm.tsx` (new), `FilePick.tsx` |
| Supervisor: approve or reject a day or journal (C1 reason) | `reviewDayForm`, `reviewJournalForm` (new wrappers that check, then call the existing `reviewTimeRecord` / `verifyJournal`) | `SupervisorReviewForm.tsx` (new) |

- **Wording:** "Enter …", "Choose …", "… must be …".
- **Still the older pattern:** other forms keep the `Flash` banner and `KeepDraft`, and should be converted when they are next changed (style guide §5).

## 4. Student Requirements as a GOV.UK task list

Source: https://design-system.service.gov.uk/components/task-list/ — `components/practicum/StudentRequirements.tsx`.

- **The whole row opens the task** (native `<details>`). GOV.UK's research found that people clicked the status instead of the name.
- **Plain, sentence-case statuses:** Completed, To submit, Waiting for review, Returned, Cannot start yet. "Cannot start yet" is grey and not a link, with the reason underneath.
- **Returned documents** are listed first, with the row already open and the coordinator's remark shown.
- **"You have completed N of M documents"** sits at the top.
- **Home uses the same words** (`StudentHome.tsx`): "Done" → "Completed", "For review" → "Waiting for review".

## 5. Phone targets and dates

- **Tap size:** six compact buttons were 36 px tall: Mark all read, Withdraw, the company's answer buttons, and Remove form. They are now 44 px on phones (`min-h-11 sm:!min-h-9`). The shared button was already 44 px.
- **Dates:**
  - `formatDate`, `formatDateTime` and the new `formatDay` now live in `lib/time.ts` with the rest of the Asia/Manila handling.
  - `lib/flash.ts` re-exports them, so existing imports work.
  - The Time & Journal page uses `formatDay` instead of its own formatter.

## 6. Speed

Measured with the baseline method: production build, median of 3, phone = 390 px with 4× slower CPU and slow 4G.

| Page | LCP before | LCP after |
|---|---|---|
| Coordinator Dashboard (desktop / phone) | 2.33 / 2.41 s | **1.86 / 1.86 s** |
| Coordinator student page (desktop / phone) | 2.34 / 2.44 s | **1.87 / 2.12 s** |
| Click: Students → a student | 3.0 s | **2.0 s** |

How:
- `coordinatorRows` fetches the term and the program's students at the same time.
- The Dashboard starts the company ratings at the same time as the student list.
- The student page runs the access check and the pick-lists together, and shows nothing until the check passes.
- `getCurrentTerm` and `listPrograms` are cached for one request (React `cache`).

**Vercel Speed Insights** (`@vercel/speed-insights` 1.1.0) is added to the root layout and renders only on Vercel (`process.env.VERCEL`).
- aike: turn it on in the Vercel project's Speed Insights tab to see real users' Core Web Vitals.
- Its postinstall script (which only reads `.env.local` to print a warning) was **denied** with `npm install-scripts deny`. The package works without it.

## 7. Usability test kit

- **[`docs/status/uat/usability-test-script.md`](../status/uat/usability-test-script.md):**
  - task cards per role (6 student, 6 coordinator, 3 adviser, 3 supervisor), each with a success state and what to watch
  - the consent wording
  - an observation sheet
  - the round procedure: 5 people per role, fix, retest (Nielsen 2000)
- **[`docs/status/uat/sus.md`](../status/uat/sus.md):** the SUS questionnaire with the original wording and scoring (Brooke 1996), a worked example, and a note on citing benchmark figures from their own sources.

## 8. Backup (Supabase Free has no automatic backups)

`scripts/backup.mjs` and `npm run backup`:
- **Read-only.** It saves every public table (listed from the API itself, so new tables are included) and every object in the encrypted `documents` bucket.
- **Destination:** `C:\Users\raikk\Projects\backups\<date>\`, outside the repo. The last 14 days are kept.
- **Not run yet:** this session's safety check blocked running it, because it copies the whole database with the secret key. aike runs it, or says so here.
- **No daily scheduled task** was created; that's a permanent change to the PC and needs aike's go.

**Leaked-password protection** needs Supabase **Pro** (official docs: https://supabase.com/docs/guides/auth/password-security). Not available on Free.

## Verification (production build, 2026-11-17)

| Check | Result |
|---|---|
| `npm run e2e` (access, a11y at 1440 and 390 px, forms, lifecycle) | **115 of 115 pass** in 16.5 min |
| `npm test` | **25 of 25** |
| `npx tsc --noEmit` / `npm run lint` / `npm run build` | Pass (lint: 0 errors, the old `<img>` warning) |
| Speed (baseline method) | Dashboard LCP 2.4 → 1.9 s; student page 2.4 → 1.9–2.1 s; list → detail click 3.0 → 2.0 s |
| Screenshots | `docs/status/system-review/after-2026-11-17/`: task list, Home, the DTR and journal error states (desktop and phone), and the supervisor's reject-without-reason error |

**Data note:** every e2e run issues one test endorsement letter, because the lifecycle test issues one; reference numbers can't be reused. After today's runs, the next real letter is **END-2026-0012**. A separate test database would avoid this; see A8 in `to-build-and-decisions.md`.
