# Company Map Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the pin-less map frame with an interactive map that has a different job for each role: coordinator (hotspots, assign advisers, adviser colors), adviser (visit checklist), student (MOA companies), with a "plain map" switch for staff.

**Architecture:** Pure pin-building logic in `lib/map.ts` (unit tested with Node's test runner). One client component `PracticumMap` renders pins with Leaflet, loaded only in the browser (`next/dynamic`, `ssr: false`). Server pages build the pins and pass plain data. The coordinator assigns advisers from a pin through the existing `assignAdviser` server action; no new database tables or migrations.

**Tech Stack:** Next.js 15 App Router, React 19, TypeScript, Tailwind 3, Leaflet 1.9.4 + react-leaflet 5.0.0 (new), OpenStreetMap tiles.

**Spec:** `docs/system-definition.md` section 4.4 (MAP-1 to MAP-7) and section 7 (map calls). Roadmap package 1 of `docs/superpowers/plans/2026-11-27-defense-roadmap.md`.

## Global Constraints

- New dependencies, exactly: `leaflet@1.9.4`, `react-leaflet@5.0.0`, dev `@types/leaflet@1.9.12`. Nothing else. Pin exact versions (no `^`).
- Tiles: `https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png` with the attribution `© OpenStreetMap contributors` linked to `https://www.openstreetmap.org/copyright`.
- CSP in `next.config.mjs`: add `https://*.tile.openstreetmap.org` to `img-src`. No other CSP change.
- Coordinator view covers the **current term** only and only the coordinator's own program (admins: every program), using `coordinatorRows()`.
- Withdrawn placements never appear on any map or in any count.
- Unassigned color: `#9CA3AF` (gray). Adviser palette, in order: `#1D4ED8`, `#B91C1C`, `#047857`, `#B45309`, `#7C3AED`, `#0E7490`, `#BE185D`, `#4D7C0F` (wraps after 8).
- Copy (exact): toggle buttons "Assignments" / "Plain map" (coordinator), "My visits" / "Plain map" (adviser); popup button "Assign to all unassigned here"; legend header "Advisers"; gray legend row "No adviser yet".
- Synthetic data only (CLAUDE.md §7). Column names come from `mapX` in `lib/db.ts`, not from types (lessons-learned 2026-11-24).
- Do not delete `components/practicum/CompanyMap.tsx` without aike's OK (CLAUDE.md §9); Task 6 asks.

## Review Focus

1. **Companies with no coordinates:** never crash and never silently vanish: below the map, "N companies have no location yet: A, B" (Task 1 test `pinsSkipUnlocated`, Task 3 render).
2. **No pins at all** (new term, no placements): show the empty message, not a blank world map (Task 3).
3. **Withdrawn or deactivated students:** never counted on a pin or in the legend (Task 1 test `withdrawnLeftOut`; deactivated ones are already dropped by `queryPlacements`).
4. **Tiles blocked by the CSP:** the map shows gray squares in production only. The e2e test fails on any CSP console error (Task 5).
5. **Keyboard and screen readers:** each marker is focusable with a `title` of "Company name, N students"; the text lists under each map stay (Task 3, checked by the existing a11y suite in Task 5).

---

### Task 1: Pin logic (`lib/map.ts`)

**Files:**
- Create: `lib/map.ts`
- Test: `tests/map.test.ts`

**Interfaces:**
- Produces:
  ```ts
  export type MapRow = { id: string; status: PlacementStatus; adviser_id: string | null; student: { full_name: string }; company: Company | null };
  export type MapStudent = { placementId: string; name: string; adviserId: string | null; visited: boolean };
  export type MapPin = {
    companyId: string; name: string; lat: number; lng: number;
    city: string | null; address: string | null; industry: string | null;
    moaStatus: MoaStatus; moaExpiresOn: string | null;
    postings: string[];          // open posting titles (plain view)
    students: MapStudent[];      // [] in the plain view
    colors: string[];            // [] = gray; 2+ = split
    visit: "visited" | "partly" | "not_visited" | null;  // adviser view only
  };
  export type LegendRow = { adviserId: string | null; name: string; color: string; count: number };
  export const UNASSIGNED_COLOR: string;
  export const ADVISER_PALETTE: readonly string[];
  export function adviserColors(adviserIds: string[]): Map<string, string>;
  export function plainPins(companies: Company[], postings: { company_id: string; title: string }[]): MapPin[];
  export function coordinatorPins(rows: MapRow[], colors: Map<string, string>): MapPin[];
  export function adviserPins(rows: MapRow[], visitedPlacementIds: Set<string>): MapPin[];
  export function unlocatedCompanies(rows: MapRow[]): string[];   // names, sorted, unique
  export function legend(rows: MapRow[], advisers: { adviserId: string; name: string }[], colors: Map<string, string>): LegendRow[];
  ```
  `PlacementRow` from `lib/lists.ts` satisfies `MapRow`. Use only `import type` from `@/lib/types` so Node's test runner can load the file (pattern: `lib/steps.ts`).

- [ ] **Step 1: Write the failing tests** in `tests/map.test.ts` (style of `tests/steps.test.ts`; build fixtures with a small `company(id, lat, lng, moa)` and `row(id, companyId, adviserId, status)` helper):
  - `adviserColors`: ids `["b","a"]` → `a` gets `ADVISER_PALETTE[0]`, `b` gets `[1]` (sorted, stable); 9 ids → the 9th wraps to `[0]`.
  - `plainPins`: only `moa_status === "active"` companies with both `lat` and `lng`; postings grouped by company (`["Web intern"]`); `students` is `[]`, `visit` is `null`.
  - `coordinatorPins`: two students at company X (one adviser `a`, one unassigned) → one pin, `students.length === 2`, `colors` = `[color(a), UNASSIGNED_COLOR]` (split, not finished); all unassigned → `colors` `[]`; one adviser for all → one color.
  - `withdrawnLeftOut`: a `withdrawn` row at company X adds no student and no pin.
  - `pinsSkipUnlocated`: a row whose company has `lat: null` makes no pin; `unlocatedCompanies` returns its name once even with two students.
  - `adviserPins`: both students visited → `"visited"`; one of two → `"partly"`; none → `"not_visited"`.
  - `legend`: one row per adviser in palette order with student counts, plus a final `{ adviserId: null, name: "No adviser yet", color: UNASSIGNED_COLOR }` row only when count > 0.

- [ ] **Step 2: Run to see them fail.** Run: `npm test` → FAIL (`lib/map.ts` not found).

- [ ] **Step 3: Implement `lib/map.ts`** with the signatures above. Pins are sorted by company name; `colors` keeps palette order, with gray last.

- [ ] **Step 4: Run the tests.** Run: `npm test` → all pass (34 existing + the new ones).

- [ ] **Step 5: Commit** (only after `git branch --show-current` prints `feature/coordinator`, and on aike's OK):
  ```bash
  git add lib/map.ts tests/map.test.ts
  git commit -m "Map: pin logic for coordinator, adviser and plain views"
  ```

### Task 2: Leaflet dependency and CSP

**Files:**
- Modify: `package.json`, `package-lock.json` (via npm)
- Modify: `next.config.mjs` (the `img-src` line)

- [ ] **Step 1: Install exact versions.** Run: `npm install --save-exact leaflet@1.9.4 react-leaflet@5.0.0` and `npm install --save-exact --save-dev @types/leaflet@1.9.12`. Expected: no peer-dependency errors with React 19.
- [ ] **Step 2: CSP.** `img-src 'self' data: blob: https://*.tile.openstreetmap.org`. Update the comment above `csp` ("The company map loads OpenStreetMap tiles").
- [ ] **Step 3: Check.** Run: `npm run build` → succeeds.
- [ ] **Step 4: Commit** `package.json package-lock.json next.config.mjs`: "Map: add Leaflet, allow OpenStreetMap tiles".

### Task 3: `PracticumMap` component

**Files:**
- Create: `components/practicum/PracticumMap.tsx` (`"use client"`; the toggle, legend and lists; loads the map with `next/dynamic(() => import("./LeafletMap"), { ssr: false })`)
- Create: `components/practicum/LeafletMap.tsx` (`"use client"`; react-leaflet `MapContainer`, `TileLayer`, `Marker`, `Popup`; imports `leaflet/dist/leaflet.css`)

**Interfaces:**
- Consumes: `MapPin`, `LegendRow`, `UNASSIGNED_COLOR` from Task 1.
- Produces:
  ```ts
  type View = { key: string; label: string; pins: MapPin[] };
  export function PracticumMap(props: {
    views: View[];                       // 1 view = no toggle; 2 = toggle buttons in this order
    legend?: LegendRow[];                // shown only on the first view
    unlocated?: string[];                // "N companies have no location yet: ..."
    assign?: { advisers: { adviserId: string; label: string }[] };  // coordinator popups only
    emptyText: string;
    height?: number;                     // default 360
  }): React.ReactElement;
  ```

- [ ] **Step 1: Markers.** `L.divIcon` (no image files): a round badge filled with `colors[0]`, or a `conic-gradient` of all `colors` when there are 2 or more, or gray when `[]`. Shows the student count when `students.length > 0`; diameter 24 px + 2 px per student, capped at 44 px (hotspots). Adviser view: `data-visit` attribute and a check mark when `"visited"`. Each marker: `keyboard: true`, `title` "<name>, <n> students" (or just the name in the plain view), `className` `practicum-pin`.
- [ ] **Step 2: Fit bounds** to all pins with 40 px padding; one pin → zoom 15. No pins → render `<Empty>{emptyText}</Empty>` instead of the map.
- [ ] **Step 3: Popup content.** Name, address and city, industry, MOA status and expiry (`MOA_LABEL`, `formatDate`), open postings (plain view). When `students` is non-empty, list each student with their adviser's name or "No adviser yet". When `assign` is set and some students are unassigned: a `<form action={assignAdviser}>` (imported from `@/app/coordinator/actions`) with one hidden `placement_id` per **unassigned** student, a `Select name="adviser_id"` of `assign.advisers`, and the button "Assign to all unassigned here".
- [ ] **Step 4: Toggle and legend.** Two views → a two-button group (`aria-pressed`) above the map. The legend (header "Advisers": color dot, name, count) shows under the map on the first view only. `unlocated` lists under the map when non-empty.
- [ ] **Step 5: Check.** Run: `npx tsc --noEmit` and `npm run lint` → no new errors.
- [ ] **Step 6: Commit** both files: "Map: PracticumMap component with Leaflet pins".

### Task 4: Use the map on the three pages

**Files:**
- Modify: `app/coordinator/faculty/page.tsx` (replace the "Where students are placed" card; move it to the top of the page as "Where your students are")
- Modify: `app/faculty/visits/page.tsx` ("Companies to visit" card)
- Modify: `app/student/companies/page.tsx` (replace `CompanyMap`)

**Interfaces:**
- Consumes: Task 1 functions, Task 3 `PracticumMap`. Data already loaded on each page: `rows` and `advisers` (coordinator), `rows` and `visits` (adviser), `companies` and `open` postings (student). The coordinator's and adviser's plain view also needs `listCompanies()` and `listPostings({ openOnly: true })` from `@/lib/db`.

- [ ] **Step 1: Coordinator.** `colors = adviserColors(advisers.map(a => a.adviser_id!))`. Views: `Assignments` = `coordinatorPins(rows, colors)`, `Plain map` = `plainPins(companies, openPostings)`. `legend(rows, advisers → {adviserId, name: full_name}, colors)`, `unlocated = unlocatedCompanies(rows)`, `assign.advisers` = the existing filtered `advisers` with the label "<name> (<load> of max <max>)" as in the current select. `emptyText` "None of your students has a company with a location yet."
- [ ] **Step 2: Adviser.** `visited = new Set(visits.map(v => v.placement_id))`. Views: `My visits` = `adviserPins(rows, visited)`, `Plain map` = `plainPins(...)`. Keep the "Not yet visited" list. `emptyText` "None of your advisees has a company with a location yet."
- [ ] **Step 3: Student.** One view: `plainPins(companies, open)` (`open` is already filtered to the student's program and active MOAs). `emptyText` "No partner company has a location yet."
- [ ] **Step 4: Check by hand** on `npm run dev` as the demo coordinator, adviser and student: pins appear, tapping one opens its popup, the toggle switches views, and at 375 px width there is no sideways scroll. Assign an adviser from a pin on a synthetic placement and see its pin take the adviser's color after the redirect.
- [ ] **Step 5: Commit** the three pages: "Map: coordinator, adviser and student views".

### Task 5: End-to-end tests

**Files:**
- Create: `tests/e2e/map.spec.ts` (style of `tests/e2e/partners.spec.ts`; uses `signIn`, `db`, `DEMO` from `./helpers`)

- [ ] **Step 1: Write the tests.**
  - `coordinator sees one pin per company with their students`: count `.practicum-pin` equals the number of distinct companies with coordinates among the coordinator's program's current-term, non-withdrawn placements that have a company (query `placement` joined to `student` by `program_id` and `hte_company` with non-null `lat`/`lng`, current term from `term.is_current`).
  - `assigning from a pin colors it`: set `DEMO.gian`'s placement `adviser_id` to null via `db`, reload, open Gian's company pin, choose the demo adviser, click "Assign to all unassigned here"; expect `placement.adviser_id` to equal the demo adviser's id, and the legend row for that adviser to count 1 more. **Restore** the original `adviser_id` in `finally`.
  - `adviser sees only their advisees' companies, with visit marks`: pin count equals the distinct located companies of the demo adviser's current-term placements; a company whose students all have a `progress_report` row has `data-visit="visited"`.
  - `student sees active-MOA companies and a popup on tap`: pin count equals active-MOA companies with coordinates; clicking the first pin shows a popup containing its name.
  - `plain map toggle`: as the coordinator, click "Plain map"; the pin count equals the student's count; "Advisers" legend is hidden.
  - `no CSP errors`: collect `page.on("console")` errors on all three pages; none contains "Content Security Policy".
- [ ] **Step 2: Run** against a production build: `npm run build && npm start`, then `E2E_PASSWORD=<demo password> npx playwright test tests/e2e/map.spec.ts` → 6 passed. Then the a11y suite: `npx playwright test tests/e2e/a11y.spec.ts` → still 0 violations.
- [ ] **Step 3: Commit** `tests/e2e/map.spec.ts`: "Map: end-to-end tests".

### Task 6: Close out

**Files:**
- Modify: `docs/system-definition.md` (MAP-2 to MAP-7 → ✅ with the date; scoreboard)
- Modify: `docs/status/features-by-role.md` (map rows), add `docs/changes/2026-MM-DD-company-map.md`
- Delete (only with aike's OK): `components/practicum/CompanyMap.tsx`, and `frame-src https://www.openstreetmap.org` in `next.config.mjs` once nothing embeds it

- [ ] **Step 1:** Ask aike before deleting `CompanyMap.tsx`; `grep -r CompanyMap app components` must return nothing first.
- [ ] **Step 2: Full checks.** `npm run build`, `npm run lint`, `npm test`: all pass.
- [ ] **Step 3:** Update the docs above (status, date, proof: the test names).
- [ ] **Step 4: Commit** on aike's OK: "Map: docs and scoreboard (MAP-2 to MAP-7 done)".
