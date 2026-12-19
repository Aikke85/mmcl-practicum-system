# 2026-11-27 · Company map (MAP-2 to MAP-7)

Roadmap package 1 of `docs/superpowers/plans/2026-11-27-defense-roadmap.md`. Spec: `docs/system-definition.md` section 4.4; design decisions by aike (2026-11-27). Plan: `docs/superpowers/plans/2026-11-27-company-map.md`.

## Why
The old map (`CompanyMap.tsx`) was an OpenStreetMap frame with no pins. aike called the map critical: the coordinator needs to see where the students are and assign advisers by area, the adviser needs a visit checklist, and the student needs to see the partner companies.

No new practicum rule is added. The map only shows placements, advisers, MOAs and visit logs that already exist. No database change.

## What changed
- **New dependency:** `leaflet@1.9.4`, `react-leaflet@5.0.0`, dev `@types/leaflet@1.9.12` (exact versions). Tiles from OpenStreetMap; `img-src` in the CSP now allows `https://*.tile.openstreetmap.org`.
- **`lib/map.ts`** (new): pure pin logic, unit tested in `tests/map.test.ts`. Withdrawn placements never count; companies without coordinates are listed by name under the map instead of vanishing.
- **`components/practicum/PracticumMap.tsx` + `LeafletMap.tsx`** (new): the map loads in the browser only. Round pins drawn in HTML: size grows with the number of students (hotspots, 24 to 44 px). Each pin is focusable with a title "Company, N students"; Enter opens the popup. A text list of the same companies stays under the map.
- **Coordinator** (`/coordinator/faculty`, now the first card "Where your students are"): pins only for companies with the coordinator's current-term students (admins: every program). Pin color = adviser color; gray = no adviser yet; mixed = split color. Legend "Advisers" with each adviser's student count. The popup lists the students and their advisers, and "Assign to all unassigned here" assigns every unassigned student at that company through the existing `assignAdviser` action. Toggle "Assignments" / "Plain map".
- **Adviser** (`/faculty/visits`): pins for their advisees' companies: green with ✓ = all visited, amber = some visited, gray = not yet visited (from the visit log). Toggle "My visits" / "Plain map". The "Not yet visited" list stays.
- **Student** (`/student/companies`): every active-MOA company with a location; the popup shows address, industry, MOA validity and open postings for the student's program.
- Plain-map pins are navy, so gray only ever means "no adviser yet".
- **After the whole-branch review (fresh reviewer, same day):**
  - The number on a pin is hidden from screen readers, so a pin is announced as "Company, N students" (was "1, button").
  - Each view has its own markers, so a pin's title follows the view after the toggle.
  - The popup offers only advisers of the unassigned students' program; if those students come from different programs (admin view), it says to use the form below instead of half-assigning.
  - A deactivated adviser who still has students keeps a color and a legend row, marked "(inactive)", instead of the students turning gray and vanishing from the legend.
  - The e2e assignment test restores every student it assigned and checks the pin's color.

## Files
- `lib/map.ts`, `tests/map.test.ts` (new)
- `components/practicum/PracticumMap.tsx`, `components/practicum/LeafletMap.tsx` (new)
- `app/coordinator/faculty/page.tsx`, `app/faculty/visits/page.tsx`, `app/student/companies/page.tsx`
- `package.json`, `package-lock.json`, `next.config.mjs`
- `tests/e2e/map.spec.ts` (new)

## Checks run (2026-11-27, on the PC, branch `feature/coordinator`)
- `npm test`: 45/45 (34 old + 11 map).
- `npm run build`: OK. `npm run lint`: 0 errors, 1 old warning.
- Production build (after the review fixes): `tests/e2e/map.spec.ts` 6/6 (pin counts against the database, assign from a pin, visit marks, student popup, plain map toggle, no CSP errors and no sideways scroll at 375 px); `tests/e2e/a11y.spec.ts` 54/54. Before the fixes, a one-off axe check of `/coordinator/faculty` with a popup open was clean (not rerun after them).

## Not verified / known limits
- The demo data has one company per coordinator and adviser, so split colors and hotspot sizes are proven by unit tests only, not seen on screen.
- The adviser's "Plain map" toggle is not covered by an e2e test (the coordinator's is).
- Vercel deployment not checked.
- Deferred review points (minor): plain map does not list active-MOA companies without coordinates; plain pins are 18 px (under the 24 px touch target); the map re-fits after an assignment; the legend's "No adviser yet" also counts students not on the map; colors repeat after 8 advisers (admin view); the adviser's "Not yet visited" list still includes withdrawn advisees (older code); e2e counts could pass with 0 pins.
- Follow-up (aike's OK, same day): the unused `components/practicum/CompanyMap.tsx` was deleted and `frame-src https://www.openstreetmap.org` removed from the CSP (no page embeds a frame now). Checked: build OK, lint 0 errors, `npm test` 45/45.
