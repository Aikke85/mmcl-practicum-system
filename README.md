# Practicum Management System

A Next.js (App Router, TypeScript, Tailwind) web app for managing student practicum
placements, built on Supabase (Auth, Postgres, Storage). Roles: Student, Faculty
Adviser, Practicum Coordinator, Administrator and HTE Supervisor.

- **Setup, demo accounts and what each role can do:** see [`SETUP.md`](SETUP.md).
- **Database:** every change is a migration in `supabase/migrations/`.
- **Decisions and what is still pending from the school:** `docs/architecture/decision-record-a1-a5.md`.
- **Working rules for this repository:** `CLAUDE.md`.

## Run it

```bash
npm ci
npm run dev
```

Open http://localhost:3000. It sends you to `/login`.

## Checks before delivery

```bash
npx tsc --noEmit
npm run lint
npm run build
npm audit --omit=dev
```

There is no automated test suite yet.
