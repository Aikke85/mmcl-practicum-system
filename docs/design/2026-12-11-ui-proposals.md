# UI redesign proposals, 2026-12-11

Five directions for the Practicum Management System's look and layout, each keeping the identity of Mapúa Malayan Colleges Laguna (mcl.edu.ph). Written overnight as a design document only: no code, token or page has changed. The visual mockups are in `docs/design/2026-12-11-ui-proposals.html` (open it in a browser; it is one file with no external requests except Montserrat from Google Fonts).

Status of this document: **proposal**. Nothing here is decided. Choosing one (or a mix) is aike's call, and any build work needs a requirement ID (most likely PLT-4 or the package that owns the touched pages) before it starts (CLAUDE.md section 1a).

Sources used:
- The code as it is on `feature/coordinator` on 2026-12-10 (files cited inline).
- `docs/design/style-guide.md` (2026-11-17) and `docs/changes/2026-11-12-school-design.md`.
- **mcl.edu.ph could not be read tonight**: the site answered HTTP 403 to the fetch tool. The brand DNA below is taken from what the project already recorded from the site on 2026-11-12 (navy `#00204E`, red `#ED1C24`, Montserrat, navy copyright bar) and from the existing logo file `public/images/mcl-logo.png`. Anything beyond that (imagery style, tone) is marked as inference.
- All contrast ratios were computed tonight with the WCAG 2.x relative-luminance formula (script in the session scratchpad, not committed). AA thresholds: 4.5:1 for normal text, 3:1 for large text (24 px, or 18.66 px bold) and for UI component boundaries and focus indicators (WCAG 1.4.11).

---

## 1. The current UI

### 1.1 What is there (verified from code)

| Area | Where | What it does |
|---|---|---|
| Tokens | `tailwind.config.ts` | `navy #00204E`, `navy-deep #001C43`, `navy-soft #E8EDF5`, `brand #D0141B` (site red `#ED1C24` darkened), `brand-hover #B3111A`, `brand-soft #FDECEC`, `surface #F1F3F7`, `track #EFF0F3`, `border #DDE2EA`, `ink #171B24`, `muted #5B6472`, `muted-light #5F6673`, `success #146C46/#E9F6EF`, `warn #8A5A12/#FBF2E1`, `info #2563AC/#EAF1FB`. Radii `xl` 10 px, `2xl` 14 px. |
| Type | `app/layout.tsx` | Montserrat 400/500/600/700 through `next/font/google`, served by the app (no CSP change). |
| Shell | `components/layout/AppShell.tsx`, `RoleShell.tsx` | White top bar (56 px phone, 92 px desktop) with the logo and the page title as `h1`; navy sidebar (72 px icon rail at `md`, 248 px grouped menu at `lg`), current item white with a red left marker; phone: navy bottom tab bar (4 tabs + More sheet with a focus trap). |
| Lead block | `components/practicum/StudentHome.tsx` (`NowBlock`), `StaffLead.tsx` | Navy two-column block: "what to do now" on the left, hours and people on `navy-deep` on the right. |
| Lists | `StudentHome.tsx` (`PracticumSteps`, `SchoolUpdates`) | One white sheet with dividers; status as coloured words, not pills. |
| Components | `components/ui/Card.tsx`, `Pill.tsx`, `Bar.tsx`, `button-styles.ts`, `Form.tsx` | Card (white, 1 px border, 10 px radius), StatCard (big navy number), Pill (6 tones), Bar (7 px), buttons (min 44 px tall, 6 px radius, 13 px semibold), fields (16 px text on phones, navy focus ring), Table that collapses into stacked cards below 640 px container width (`app/globals.css`, `.rtable`). |
| Validation | `components/ui/ErrorSummary.tsx`, `Form.tsx` | GOV.UK pattern: "There is a problem" box (2 px red border), focus moves there, title gets "Error:", links to fields; `FieldError` between label and input with a 2 px red border on the input, `aria-invalid` and `aria-describedby`. |
| Sign-in | `app/login/page.tsx`, `login.module.css` | Logo header, navy gradient band, two-part card (navy crest panel with skewed light stripes, white form), copyright bar. |

### 1.2 Strengths (keep these in every proposal)

1. **One clear brand.** Navy and red are used with discipline: navy carries structure (menu, lead block), red carries the main action and errors. This is the closest thing to the school site the app has, and the owner chose it on 2026-11-12.
2. **The "what do I do now" block.** `NowBlock` answers the student's first question before anything else (NN/g heuristic 1). It is the best single idea in the current UI.
3. **Validation done properly.** The GOV.UK error summary plus inline field error, focus management and `Error:` title is better than most production apps (`ErrorSummary.tsx`).
4. **Accessibility basics are real.** Visible focus (`globals.css`), 44 px targets, the More sheet traps focus and returns it, statuses always have a word, muted text was darkened to 5.4-6.0:1.
5. **Responsive tables** without a library (`.rtable` container query).

### 1.3 Concrete problems

| # | Problem | Evidence | Why it matters |
|---|---|---|---|
| C1 | **Input and card borders fail non-text contrast.** `border #DDE2EA` on white is **1.30:1**; WCAG 1.4.11 asks 3:1 for the boundary of a form field. | `Form.tsx` `FIELD` uses `border-border`; hover `#AEB8C7`. | Low-vision users cannot see where a field is until it is focused. Cards are decorative (no requirement), fields are not. |
| C2 | **The page `h1` is the menu label**, so the student Home page's top heading is "Home" and every staff page's is its menu name. The real message ("Re-upload your Medical certificate") is an `h2` inside the navy block. | `AppShell.tsx` (`<h1>{title}</h1>`), `RoleShell.tsx` (`current.label`), `StudentHome.tsx` (`<h2>{action.heading}</h2>`). | Two competing headlines; screen reader users hear "Home" first. On a phone, the 56 px bar plus the navy block puts the first list item below the fold. |
| C3 | **Staff dashboards do not follow the style guide's own rule 2.1** ("every main page starts with the navy block"). Coordinator and adviser dashboards start with four StatCards of equal weight. | `app/coordinator/page.tsx` (StatCard grid first), `app/faculty/page.tsx`; style guide section 2. | "Documents to review: 7" has the same weight as "Students this term: 42". The work waiting and the background numbers look alike. |
| C4 | **Small type for important text.** Field labels are 12 px (`text-xs`), hints 11 px, phase counts 11 px, sidebar group labels 12 px, the bottom tab labels 11 px. | `Form.tsx` `Field`, `StudentHome.tsx`, `AppShell.tsx`. | Passes contrast, but 11-12 px Montserrat is hard on a phone in sunlight (students log time on site). |
| C5 | **Status language has three visual forms**: coloured word (`StepStatus`), pill (`Pill`, reserved for "needs you"), and a coloured text span in tables (`app/hte/page.tsx` "Submitted"). The rule is in the style guide, but the forms are hand-written per page. | `StudentHome.tsx`, `Pill.tsx`, `app/hte/page.tsx`. | Hard to scan across roles; easy to drift. There is no single `<Status>` component. |
| C6 | **Two validation styles coexist.** GOV.UK pattern on 5 forms; the older `Flash` banner (`?error=`) and `KeepDraft` on the rest (the style guide says so). | `Form.tsx` `Flash`, `style-guide.md` section 5. | A user meets two different ways of being told something went wrong. |
| C7 | **Stray hex values** outside the tokens: `#6b7280` in `globals.css` (.rtable labels), `#8597BA` and `#C9D3E6` in `AppShell.tsx`, `#FAFBFD` in `Form.tsx`, `#AEB8C7` hover border. | Files named. | Each passes contrast today (`#8597BA` on navy 5.42:1, `#C9D3E6` 10.59:1, `#6B7280` on white 4.83:1), but a token change will not reach them. |
| C8 | **Desktop header is 92 px tall** with the logo and a 90 px left gap (`lg:ml-[90px]`). | `AppShell.tsx`. | On a 768 px-tall laptop (common at the defense and in faculty rooms) 12% of the height is a bar that repeats the logo. |
| C9 | **Hours bar on navy relies on white vs 15% white.** It passes (white on the blended `#26416A` is 10.26:1), but the bar is only 8 px and its value is in a separate line. | `StudentHome.tsx` `NowBlock`. | Fine for contrast; weak as the main progress signal on a phone. |
| C10 | **Density is the same for every role.** Students and coordinators get the same 16-24 px card padding and 14 px rows. | `Card.tsx`, `Table`. | The coordinator works through queues of 40+ rows at a desk; the student reads one thing on a phone. One density serves neither best. |
| C11 | **The phase tracker is 4 small dots with 11 px counts**; the current phase is shown by a filled navy dot and bold text, the completed phase by a navy ring. Completed vs current differ only in fill. | `StudentHome.tsx` `PracticumSteps`. | Passes 1.4.1 because of the sr-only text and bold label, but sighted users see little difference. |

What could **not** be verified tonight: how pages render with real data (port 3000 was in use by tests and the brief forbids starting a server), and the live school site (403).

---

## 2. MCL brand DNA (concrete)

Verified (recorded from mcl.edu.ph on 2026-11-12 and in the repo):
- **Colours:** navy `#00204E` (structural: header bands, footer/copyright bar) and red `#ED1C24` (the Mapúa red: accents, calls to action). In the app the red is `#D0141B` because `#ED1C24` with white text is only **4.38:1** (fails AA for normal text); `#D0141B` is **5.53:1**.
- **Typeface:** Montserrat, used in bold for headings and regular for body.
- **Logo:** `public/images/mcl-logo.png`, the crest with the wordmark, shown on white. The sign-in card crops the crest on navy.
- **Footer:** a navy copyright bar.

Inferred (not re-checked tonight, treat as assumption):
- A formal, institutional tone: short headings, sentence or title case, no slang.
- Photography of students and campus on the public site. The app cannot use school photos without permission and the CSP allows images only from the app (`docs/changes/2026-11-12-school-design.md`), so no proposal depends on photos.

Rules every proposal keeps:
1. Navy is the structural colour, red is the action/attention colour. Never red for decoration in more than one place per screen.
2. White text on red only at `#D0141B` or darker. Red text on white `#D0141B` (5.53:1).
3. Montserrat everywhere; no second family.
4. The logo appears once per screen, on white, unaltered.
5. No new colours outside navy, red and neutrals except the three status hues (green, amber, blue), which already exist.

---

## 3. The five proposals

Shared constraints: Tailwind 3 tokens in `tailwind.config.ts`, `lucide-react` icons, no new dependencies, no change to routes, permissions or data. Every proposal keeps the GOV.UK validation pattern (it is the strongest part) and extends it.

### Proposal 1: "Seal, Refined"

**Core idea.** Keep today's look and fix its faults. The same navy sidebar, red buttons and navy lead block, but one heading per page, one status component, field borders that can be seen, a lead block on every dashboard, and a slightly larger type floor. Evolution, not revolution.

**Serves best:** everyone a little; the owner most (lowest risk before the defense).

**Colour tokens**

| Token | Hex | Change | Text pair and ratio |
|---|---|---|---|
| navy | `#00204E` | same | white on navy 15.95:1 |
| navy-deep | `#001C43` | same | white/70 (`#B3BCCA`) on it 8.79:1 |
| brand | `#D0141B` | same | white on brand 5.53:1; brand on white 5.53:1; brand on brand-soft 4.84:1 |
| ink | `#171B24` | same | on surface 15.51:1 |
| muted | `#5B6472` | same, also replaces `#6B7280` in globals.css | on white 5.98:1, on surface 5.38:1 |
| **field-border** (new) | `#7A8598` | new, fields only | boundary on white 3.73:1 (1.4.11 pass; today 1.30:1) |
| border | `#DDE2EA` | kept for decorative dividers only | 1.30:1, decorative, no requirement |
| nav-label (new token for `#8597BA`) | `#8597BA` | token for the stray hex | on navy 5.42:1 |
| nav-text (token for `#C9D3E6`) | `#C9D3E6` | token | on navy 10.59:1 |
| success / warn / info | same | | 5.79 / 5.32 / 5.34:1 on their soft backgrounds |

**Type scale** (Montserrat): 12 caption (only for meta like dates) / 14 body and labels (labels up from 12) / 16 lead text / 20 section heading (up from 18) / 28 page heading / 32 lead block number. Line heights 1.5 body, 1.2 headings. Hints from 11 to 13 px.

**Layout and navigation.** Desktop header shrinks from 92 to 64 px (logo 40 px tall, title beside it). The page `h1` becomes the lead message where there is one (student Home: "Re-upload your Medical certificate"); the menu label moves into a breadcrumb line above it. Sidebar unchanged.

**Key components**
- *Dashboard:* the navy lead block on every role's home (coordinator: "Needs you now: 7 documents to review, 3 endorsement requests"); StatCards move below it and lose the navy number colour (ink), so the queue stands out.
- *Status:* one `<Status kind="done|you|others|returned|locked">` component that renders the style guide's five words with a 6 px dot plus the word; pill only for `you`.
- *Tables:* unchanged structure; header band uses a token instead of `#FAFBFD`.
- *Forms:* labels 14 px semibold, hints 13 px, field border `#7A8598`, error border stays 2 px brand. Move the remaining `Flash ?error=` forms to `ErrorSummary` when touched (already in the style guide).
- *Empty states:* one sentence plus the next action as a link ("No journal yet. Write this week's journal").
- *Notifications:* unchanged list; the unread dot gets an sr-only word (already there).

**Mobile.** Same tab bar; tab labels from 11 to 12 px; the navy block's padding drops to 20 px so the first list item is visible on a 667 px phone.

**Accessibility.** Fixes C1, C2, C4, C7. Focus ring unchanged (navy 2 px, 15.95:1 against white).

**Effort and risk.** Small. About 10 files: `tailwind.config.ts`, `globals.css`, `Form.tsx`, `AppShell.tsx`, `RoleShell.tsx`, one new `Status.tsx`, then the dashboards (`app/coordinator/page.tsx`, `app/faculty/page.tsx`, `app/hte/page.tsx`). Risk: Playwright tests that look up the `h1` text or "Home" heading would need updates (check `tests/e2e/*` before). 1-2 sessions.

**Reasoning.** The defense is five weeks out and the current look already passed the owner's review; the cheapest real gains are contrast (C1), hierarchy (C2, C3) and consistency (C5, C7). None of them changes how a user navigates, so nothing has to be re-learned and the walkthrough tests mostly stand.

---

### Proposal 2: "Campus Task List"

**Core idea.** Mobile-first and GOV.UK-like: a single column, one numbered task list per phase, and a sticky "Your next step" bar at the bottom of the phone screen. White page, navy only in the top bar. Each task row is the whole touch target. Built around the student who checks the app on a phone between shifts at the host company.

**Serves best:** the Student Intern on a phone; also the Company Supervisor (a visitor who uses the app rarely and needs no learning).

**Colour tokens**

| Token | Hex | Text pair and ratio |
|---|---|---|
| page | `#FFFFFF` | ink `#0B0C0C` 19.59:1 |
| band (top bar) | `#00204E` | white 15.95:1 |
| link | `#1D4F91` | on white 8.14:1 (blue links, as GOV.UK, distinct from red errors) |
| secondary text | `#505A5F` | on white 7.07:1 |
| panel | `#F3F2F1` | ink 17.52:1 |
| tag Completed | `#005A30` on `#CCE2D8` | 6.16:1 |
| tag To submit | `#00204E` on `#DDE6F3` | 12.67:1 |
| tag Waiting | `#383F43` on `#E5E7EA` | 8.65:1 |
| tag Returned | `#942514` on `#F4CDC6` | 5.68:1 |
| action / error | `#D0141B` | white on it 5.53:1 |
| focus | `#FFDD00` fill + `#0B0C0C` 4 px underline | ink on yellow 14.55:1; yellow on navy 11.84:1. On white the yellow alone is too faint, so the black underline carries the 3:1 (GOV.UK focus style). |

**Type scale.** 16 body (never smaller for content), 19 task titles and labels, 24 section headings, 32 page heading (phone 27). Bold 700 for headings, 400 body. This is GOV.UK's scale moved to Montserrat; Montserrat is wider, so line length is capped at 60 characters.

**Layout and navigation.** No sidebar at any width; a navy top bar with the logo on a white tab at the left, the role name, and a "Menu" button that opens a full-screen list grouped by phase. On desktop the content is one 720 px column with an optional right column for "Your placement" facts. The bottom tab bar is replaced by the sticky next-step bar (one red button) plus the Menu button.

**Key components**
- *Dashboard:* "Your practicum" `h1`, a sentence of status ("Deployment, 5 of 12 steps done"), an hours meter as a big number with a 12 px bar, then numbered task lists per phase with tags on the right. Notices as a short list under "From your school".
- *Status pills:* GOV.UK tags in sentence case, on every row, always the same five words.
- *Tables:* "summary list" rows (key, value, action) on phones instead of tables; real tables only on staff pages.
- *Forms:* one question per page for long flows (endorsement request), big 19 px labels, hint under the label, error summary with a 4 px red left bar (GOV.UK), field error with a red left rule spanning label and input.
- *Empty states:* plain sentence and a link.
- *Notifications:* a dated list; unread rows bold with the word "New".

**Mobile.** The design starts here; desktop is the phone layout centred with a second column. Every touch target at least 48 px.

**Accessibility.** Largest text of the five; one column (good for zoom to 400%, WCAG 1.4.10); yellow focus is the most visible indicator of all five. Risk: the sticky bar must not cover focused fields (scroll-padding-bottom).

**Effort and risk.** Medium-high. Rewrites `AppShell.tsx` (navigation model changes for all six roles), `StudentHome.tsx`, `Form.tsx`, `Pill.tsx`; new menu sheet. Staff roles lose the always-visible sidebar, which slows a coordinator with 15 pages. Many e2e tests click sidebar links and would break. 3-4 sessions. Blue links add a colour that the brand DNA does not have (justified as a usability convention; it could stay navy `#00204E`, 15.95:1, at the cost of links looking like headings).

**Reasoning.** The student is the largest user group and the one most likely on a phone; GOV.UK's task-list research is the best public evidence on making multi-step processes understandable to first-time users. The cost is that it fits staff work badly, so this proposal is strongest as the student and supervisor skin only, with Proposal 1 or 3 for staff.

---

### Proposal 3: "Coordinator Desk"

**Core idea.** A work-queue layout for the people who process many records at a desk. Compact density, a left menu, a queue list in the middle and the selected record's detail in a right panel (list-detail), so a coordinator can review document after document without page loads back and forth. Same brand colours, with red used only for the counts that need action and for errors.

**Serves best:** the Practicum Coordinator and Administrator at a desk; also the Adviser reviewing journals and OSPGE managing companies.

**Colour tokens**

| Token | Hex | Text pair and ratio |
|---|---|---|
| canvas | `#F5F6F8` | ink `#171B24` 15.94:1; muted `#525B69` 6.35:1 |
| panel | `#FFFFFF` | muted `#525B69` 6.86:1 |
| selected row | `#E6ECF5` | navy text 13.43:1, ink 14.51:1 |
| sidebar | `#00204E` | items `#C9D3E6` 10.59:1, current item white |
| count badge | `#D0141B` with white | 5.53:1 |
| field-border | `#7A8598` | 3.73:1 (1.4.11) |
| warn / success | as today | 5.32 / 5.79:1 |
| rejected idea | `#A3ADBD` as a light border | 2.27:1, fails 1.4.11 for fields, so not used |

**Type scale.** 13 table text and meta (tabular numbers), 14 body, 16 panel title, 20 page heading. Row height 40 px (36 px "compact" option). Montserrat at 13 px needs weight 500 to stay legible.

**Layout and navigation.** Header 56 px (logo, term switcher, search, bell). Sidebar 220 px with the existing groups, plus a count next to each queue ("Requirements 7"). The main area: a tab row of queues ("To review 7 / Endorsement requests 3 / Short on hours 5"), the list, and a detail panel that slides in from the right on wide screens (at least 1280 px) or opens as a page on smaller ones (current behaviour, so nothing breaks).

**Key components**
- *Dashboard:* "Today" queue strip at the top (counts are links), then a compact table of students needing action, then the existing charts collapsed.
- *Status:* small dot plus word in tables; amber pill only for "Needs your review".
- *Tables:* sticky header, sortable column headers (links, server-side, so no client library), row checkbox for bulk actions that exist today only (for example bulk adviser assignment, if built), right-aligned numbers.
- *Forms:* two-column at desktop for short fields; the error summary is pinned at the top of the detail panel; inline errors as today.
- *Empty states:* "Nothing to review. New uploads appear here."
- *Notifications:* a bell popover with the last 5 and a link to all.

**Mobile.** Lists become the stacked cards that exist today (`.rtable`); the detail panel is a full page. The coordinator is not expected to work mainly on a phone.

**Accessibility.** List-detail needs care: moving focus to the panel heading on select, `aria-live` for the panel title, Escape to close, and the URL must change (so Back works). Compact 13 px text passes contrast but is the smallest of the five.

**Effort and risk.** Medium. Shell changes are small (header height, badges); the work is the list-detail on 3-4 queue pages (`app/coordinator/requirements`, `endorsements`, `students`, `app/faculty`). Can be done with Next.js parallel routes or a `?selected=` search param and no new dependency. Risk: server-action redirects that today go back to a full page would have to return into the panel. 3 sessions.

**Reasoning.** The coordinator's real work is throughput (reviewing every student's documents in one program each term). Separating background numbers from queues (C3) and giving staff a denser view (C10) are the gains here; students keep today's comfortable layout.

---

### Proposal 4: "Cardinal Banner"

**Core idea.** The most visibly "MCL" option. A full-width red banner across the top of each home page carrying the person's next step in large display type, with the navy kept for the menu and the copyright bar. The angled light stripes from the sign-in card (`login.module.css`, `.brand::before`) become the recurring motif. It looks like a school product at a glance, which helps at the defense.

**Serves best:** the panel at the defense; first impressions for every role.

**Colour tokens**

| Token | Hex | Text pair and ratio |
|---|---|---|
| banner red | `#A50F17` (darker than brand so large and small text pass with room) | white 7.83:1; `#FFD9DB` secondary text 6.04:1 |
| banner red, deep | `#7E0B12` (banner's right half, hours) | white 10.80:1 |
| brand (buttons) | `#D0141B` | white 5.53:1 |
| navy | `#00204E` | white 15.95:1 |
| paper | `#FAF7F2` (warm off-white page) | ink 16.13:1; muted `#5B6472` 5.60:1; navy 14.93:1; banner red as text 7.33:1 |

Note: a white button on the red banner (white fill, red text `#A50F17`) is used for the main action inside the banner, because a red button on a red band disappears.

**Type scale.** 14 body, 16 lead, 20 section, 40 display (banner heading, Montserrat 800), 48 hours number. Needs Montserrat weight 800 added in `app/layout.tsx` (same package, more font bytes; not a new dependency).

**Layout and navigation.** Navy sidebar as today; header reduced to 64 px. The home page opens with the red banner (left: phase, heading, action; right on the deep red: hours and people). Section headings get a 4 px red underline 32 px wide (a common school-site device; inference, not checked tonight). Paper background instead of grey.

**Key components**
- *Dashboard:* banner, then "Your practicum" as a horizontal 4-step strip with large numerals, then lists on white cards with a 1 px border.
- *Status:* coloured word with a leading icon (check, clock, arrow, return), so status is never colour-only.
- *Tables:* navy header row with white text (15.95:1), zebra rows on paper.
- *Forms:* error summary with a red top bar 6 px and a warning icon; field error as today.
- *Empty states:* a large outline icon in navy and one sentence.
- *Notifications:* cards with a date tile in navy.

**Mobile.** The banner shrinks to heading plus one button (hours move below it). The diagonal stripe motif is hidden below 640 px (decoration only).

**Accessibility.** Red is the colour most associated with errors; making it the home banner risks reading as "something is wrong". Mitigation: the error summary and returned items use a white box with a red border and an icon, never a red fill, so they stay distinct. Large display text is strong for low vision. Motion: none.

**Effort and risk.** Medium. Tokens, `NowBlock`, `StaffLead`, `Card`, Table header, font weights. The risk is aesthetic, not technical: red fatigue for staff who see it all day. Suggest the banner on home pages only. 2 sessions.

**Reasoning.** The defense panel judges the system in minutes; an unmistakable school identity, larger type and a single bold message per home page help it present well. Kept separate from staff work pages so daily use stays calm.

---

### Proposal 5: "Journey Rail"

**Core idea.** Organise the app around the practicum's four phases as the project already models them (`PHASES` and `PHASE_LABEL` in `lib/constants.ts`: Pre-practicum, Deployment, Monitoring, Evaluation and completion). A horizontal phase rail sits under the header on every student page and on every staff page about one student. Each phase is a stop; selecting it shows that phase's pages and steps. The menu becomes shorter because the phase rail does the grouping that the sidebar's "Before placement / During practicum / After" headings do now (`RoleShell.tsx`).

The phases are the project's working model, not a confirmed institutional stage list (decision record, PENDING items), so the rail must read its phases from the data, never hard-code four.

**Serves best:** the Student Intern (where am I in the whole practicum), the Adviser and Coordinator looking at one student; the panel (the system's pre/during/post scope is visible on one line, which matches `docs/system-definition.md`'s goal).

**Colour tokens** (a navy scale plus red for "you are here")

| Token | Hex | Text pair and ratio |
|---|---|---|
| navy-900 | `#00204E` | white 15.95:1 |
| navy-700 (done phase fill) | `#1B3A6B` | white 11.27:1 |
| navy-500 (secondary text, upcoming phase label) | `#4A6391` | on white 6.03:1; on navy-50 5.51:1 |
| navy-200 (connector line, decorative) | `#C7D1E3` | 1.54:1, decorative only; upcoming dots use a `#7A8598` ring (3.73:1) so their boundary passes 1.4.11 |
| navy-50 (rail background) | `#F2F5FA` | navy 14.60:1, ink 15.77:1, muted 5.47:1 |
| red (current marker, actions) | `#D0141B` | on navy-50 5.06:1; on white 5.53:1 |

**Type scale.** 12 rail counts (bold, 600), 14 body, 16 rail labels, 20 section, 28 page heading.

**Layout and navigation.** Header 64 px. Under it, the rail: four stops with a number, the label, "5 of 12" and a state (done: navy-700 filled with a check; current: white with a 3 px red ring and "You are here"; upcoming: white with a grey ring, label navy-500). Below the rail, the current phase's pages as a sub-tab row (Deployment: Requirements, Time record, Journal). Sidebar keeps Home, Profile, FAQ and staff-wide pages. On staff pages about one student, the rail shows that student's phase, so everyone sees the same picture.

**Key components**
- *Dashboard:* rail, then a two-column body: left "Next in Deployment" (the first open step, large) and the phase's checklist; right hours and notices.
- *Status:* coloured word plus icon; the rail itself is the summary status.
- *Tables:* staff lists get a mini rail per student (4 small segments) as a "Phase" column, with text "Monitoring, 3 of 4" for screen readers.
- *Forms:* error summary as today; the form's phase is named in the breadcrumb ("Deployment / Time record").
- *Empty states:* "Nothing in Monitoring yet. It opens when your coordinator marks you deployed."
- *Notifications:* tagged by phase.

**Mobile.** The rail becomes a compact stepper: "Phase 2 of 4: Deployment" with a 4-segment bar, tap to expand the four stops. Sub-tabs scroll horizontally (with visible overflow fade and keyboard support).

**Accessibility.** Rail as an `<ol>` with `aria-current="step"`; each stop's state in text. Horizontal scroll of sub-tabs must be keyboard reachable.

**Effort and risk.** Medium-high. New rail component, changes to `RoleShell.tsx` grouping, `StudentHome.tsx`, `StaffLead.tsx`, and a phase column in staff tables. The risk is conceptual: some pages (Profile, Companies before placement, Rate your company) fit phases loosely, and programs may not share phases (CLAUDE.md section 6: no generalisation across programs). The rail must handle a program with fewer phases. 3 sessions.

**Reasoning.** The product definition is literally pre, during and post practicum. Making that the navigation spine explains the system to a first-time user and to the panel in one glance, and it gives students a stronger sense of progress than the current small dots (C11).

---

## 4. Comparison

Scores are my judgement, 1 (weak) to 5 (strong), not measured.

| | 1 Seal, Refined | 2 Campus Task List | 3 Coordinator Desk | 4 Cardinal Banner | 5 Journey Rail |
|---|---|---|---|---|---|
| Student on a phone | 4 | 5 | 3 | 4 | 4 |
| Coordinator at a desk | 3 | 2 | 5 | 3 | 3 |
| Panel at the defense | 3 | 3 | 3 | 5 | 4 |
| Brand fidelity (MCL) | 4 | 3 (blue links, white page) | 4 | 5 | 4 |
| Fixes C1 field contrast | yes | yes | yes | yes (adopts field-border) | yes |
| Fixes C2/C3 hierarchy | yes | yes | yes (staff) | yes (home pages) | yes |
| Fixes C10 density | no | partly | yes | no | no |
| Navigation change | none | large (all roles) | small | none | medium |
| Files touched (approx.) | 10 | 25+ | 15 | 12 | 20 |
| Sessions (estimate) | 1-2 | 3-4 | 3 | 2 | 3 |
| E2E test breakage risk | low | high | medium | low | medium |
| New dependencies | none | none | none | none (one more font weight) | none |

## 5. Recommendation

**Build Proposal 1 ("Seal, Refined") now, and take two pieces from the others.**

1. **Proposal 1 in full** before the defense: it fixes the measurable problems (field contrast 1.30:1 to 3.73:1, one heading per page, a lead block on staff dashboards, a single status component, the stray hex values) with low risk and almost no test breakage, in 1-2 sessions.
2. **The compact phone stepper from Proposal 5** in the student's navy block ("Phase 2 of 4: Deployment" with a 4-segment bar), replacing the small dots (C11). It is one component, reads phases from data, and shows the pre/during/post scope to the panel.
3. **The queue strip from Proposal 3** at the top of the coordinator and adviser dashboards (counts as links, red badge only when non-zero), which is how Proposal 1's staff lead block should look.

Keep Proposal 4 as an option for the sign-in page and the home banner only if aike wants a stronger school look for the defense; keep Proposals 2 and 3 (full list-detail) for after the defense, when there is time to rework navigation and the e2e suite.

Before any of this: aike picks a direction, a requirement ID is assigned, and a plan goes in `docs/superpowers/plans/` (CLAUDE.md section 1a). The mockups are illustrative and use synthetic names only.
