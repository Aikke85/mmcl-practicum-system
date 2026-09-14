# CCIS Practicum Information System — UI

A real Next.js (App Router, TypeScript, Tailwind) build of the practicum system UI,
converted from the React click-through prototype. No database or auth yet — every
screen renders from mock data in `lib/data.ts` so you can review layout and flow first.

## Run it

```bash
npm install
npm run dev
```

Then open http://localhost:3000 — it redirects to `/login`.

- `/login` — role-tabbed login (Student / Faculty Adviser / Coordinator). Submitting
  routes you to that role's dashboard (no real auth yet).
- `/student` — Skill Assessment, Company Discovery & Alignment, Application Tracker,
  Messages & Notifications.
- `/faculty` — Supervision Management, Embedded Company Location Map, Visit
  Observation Logs, Reports & Analytics.
- `/coordinator` — Student Monitoring, Embedded Company Location Map, Faculty
  Assignment Management, Export Eligibility Management, Notification Management.

## Responsive behavior

There is no mobile/desktop toggle. Layout switches automatically at Tailwind's `md`
breakpoint (768px):
- **Below 768px:** top header + bottom tab bar (`components/layout/AppShell.tsx`),
  single-column stacked content.
- **768px and up:** left sidebar + top bar, multi-column grids.

Resize your browser window (or open dev tools device mode) to see it switch live —
that's the actual deployed behavior, not a simulated preview.

## Project structure

```
app/
  login/page.tsx        role-tabbed login
  student/page.tsx       Student dashboard
  faculty/page.tsx       Faculty Adviser dashboard
  coordinator/page.tsx   Coordinator dashboard
components/
  ui/                    Logo, Pill, Bar, Card, StatCard, MapPanel
  layout/AppShell.tsx    responsive sidebar/topbar/bottom-nav shell
lib/
  data.ts                mock data — swap for real fetches when the backend is ready
```

## Next steps (not built yet)

- Firebase Auth (email/password + custom claims for role-based access)
- Firestore as the data source, replacing `lib/data.ts`
- The Encrypt-then-MAC (AES-256-CBC + HMAC-SHA256) module for sensitive fields
- The rule-based competency-to-company recommendation engine
- Real map integration (Leaflet/OSM or Google Maps) in `components/ui/MapPanel.tsx`
