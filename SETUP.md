# Practicum Management System: setup and run

This build replaces the click-through prototype with a working system on Supabase, built on the team's existing schema. The README is older and still describes Firebase; follow this file.

## Database: main project vs. dev project

The team's main Supabase project is left untouched. Development runs on a **separate free Supabase project** (the "dev branch" database). All database changes live in `supabase/migrations/`, named with a timestamp so the Supabase CLI runs them in order:

| File | What it is |
|---|---|
| `20261005000001_team_base_schema.sql` | The team's existing schema, copied as-is (main already has it) |
| `20261005000002_practicum_system_additions.sql` | Everything this system adds (new tables, new nullable columns, row-level security) |
| `20261028094343_eprac_parity_additions.sql` | E-Practicum parity: postings, announcements, DTR review |
| `20261029152122_phase_lock_setting.sql` | Per-program phase locking |
| `20261106000005_integrity_constraints.sql` | Allowed values, "one per" rules, ranges, one current term, storage limits |
| `20261106000006_counters_and_views.sql` | Endorsement numbers from the database, the current-term switch, approved hours view, attendance note |
| `20261106000007_revoke_public_grants.sql` | Removes table privileges from the public API roles |
| `20261106000008_housekeeping.sql` | Drops the unused `users.password_hash`, keeps `updated_at` current, indexes foreign keys, keeps RLS on everywhere |

**The app code from 2026-11-06 on needs 005 to 008.** It saves time records and journals with an upsert that relies on 005's unique indexes, and it calls the functions from 006. Apply them before deploying that code.

### Applying migrations

On a new project, `supabase link` then `supabase db push` runs every file in order.

On practicum-dev, 001 and 002 were run by hand before the CLI was used, so the migration history only lists 003 and 004. Mark the first two as applied once, then push the rest:

```
supabase link --project-ref <practicum-dev ref>
supabase migration repair --status applied 20261005000001 20261005000002
supabase db push
```

Don't run SQL by hand in the SQL Editor; add a new migration file instead.

`002` only adds tables and columns, except for two marked changes: `placement.hte_id`, `adviser_id` and `coordinator_id` may now be blank (so a student has a record before being placed), and row-level security is turned on for every table.

## 1. One-time setup (dev project)

1. Create a new free project in Supabase (for example `practicum-dev`).
2. Run all migrations: `supabase link --project-ref <ref>` then `supabase db push` (see above).
3. In `.env.local`, comment out the main project's lines with `#` and add the dev project's values (**Project Settings → API Keys**):
   ```
   NEXT_PUBLIC_SUPABASE_URL=https://<dev-project>.supabase.co
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
   SUPABASE_SECRET_KEY=sb_secret_...
   ```
   Never commit the secret key or put it in a `NEXT_PUBLIC_` variable.
4. Create the encryption keys (AES-256 and HMAC-SHA256): `npm run setup:keys`. This appends `ENCRYPTION_KEY` and `HMAC_KEY` to `.env.local` only if they are missing. Back them up: without them, encrypted personal data, assessment results and uploaded files can't be opened.
5. Load data:
   ```
   npm run seed:demo   # reference data plus fake demo accounts and records
   ```
   For a clean start without demo data, set `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` in `.env.local` and run `npm run seed` instead; that creates your admin account.

## 2. Run

```
npm install
npm run dev
```

Open http://localhost:3000 and log in.

### Demo accounts (after `npm run seed:demo`)

All demo accounts use the password in `.env.local`, `DEMO_PASSWORD`. Every person and company is invented.

| Role | Email |
|---|---|
| Administrator (all programs, accounts and settings) | 2099aadmin@live.mcl.edu.ph |
| Practicum Coordinator / Program Chair (BSIT) | 2099mcoordinator@live.mcl.edu.ph |
| Faculty Adviser | 2099radviser@live.mcl.edu.ph (BSIT), 2099ladviser@live.mcl.edu.ph (BSCS) |
| HTE Supervisor | northpeak@example.com (NorthPeak), cabuyaoits@example.com (Cabuyao IT) |
| Student | 2099gstudent, 2099bstudent, 2099cstudent, 2099dstudent, 2099estudent (all @live.mcl.edu.ph) |

## 3. What each role can do

- **Student:** progress tracker, skill assessment (programs with it enabled), company recommendations and map, endorsement requests with a printable letter, document uploads with resubmission, daily time record, weekly journal, host evaluation, messages, profile.
- **Faculty Adviser:** assigned students, journal review, time records, visit logs (on-site, online or phone) with proof upload and next-batch endorsement, P/F/C evaluation, messages.
- **Practicum Coordinator / Program Chair:** for their own program: dashboard (placed and unplaced, short on hours, OJT type, host ratings), student management, endorsement approval, document review, adviser assignment, companies and MOAs, student/adviser/HTE accounts, announcements, SIP report (CSV and print), checklist and assessment settings, final grade encoding, audit log, messages.
- **Administrator:** everything the coordinator can do, for every program, plus departments, programs, terms, evaluation criteria, and coordinator/admin accounts. Only the program's coordinator encodes final grades (the team schema ties each grade to a coordinator).
- **HTE Supervisor:** confirm acceptance, verify daily time records and journals, performance evaluation, messages.

## 4. How the rules are handled

The institution has not confirmed which practicum rules are current (see `docs/architecture/decision-record-a1-a5.md`, A3 and A4). So nothing is hard-coded:

- Checklist items (`pre_deployment_stage`, extended to all phases), required hours, the endorsement-request limit, adviser maximum loads, evaluation criteria and assessment items are **settings**, each with a source and evidence status.
- They are pre-filled from the references: the 2016 IRR (forms OVPAA-030A to 030K, 5 advisees per adviser, max 3 preferred HTEs, P/F/C), the BSIT interview (CGC and clinic clearance, plan of study, Dean approval, certificate of completion, web portfolio; BSIT only), and the BMMA and ME interviews (480 hours; medical and psychological exams and a signed MOA before starting; those two programs only). BSIT and BSCS hours start blank.
- The student status (Pre-practicum, Endorsed, Deployed, Completed, Not completed, Withdrawn) is a project default set by hand. Adviser loads warn but don't block.
- Evaluation criteria and assessment items are placeholders until the current forms and the validated (TOPCIT-based) instrument are collected. The assessment covers CCIS programs first, as the manuscript scopes it.

## 5. Security

- Sign-in uses Supabase Auth (bcrypt-hashed passwords, JWT sessions with refresh-token rotation). `users.user_id` is the Supabase Auth user id; `users.password_hash` is not used. Accounts are created by the coordinator or admin; there is no self sign-up.
- Every page checks the user's role on the server. The database is reached only from the server with the secret key; row-level security blocks the public key.
- Student mobile number, address and guardian details, and skill assessment results, are stored with Encrypt-then-MAC (AES-256-CBC, then HMAC-SHA256). Uploaded documents and visit proofs are encrypted the same way before they reach storage, and their HMAC is checked before a file is opened.
- Key actions (logins, uploads, reviews, status changes, account changes, file views, report downloads) go to an append-only audit log.

## 6. Not included

Self-service password reset by email, email/SMS delivery of notifications (they are in-app), LMS integration, honorarium requests, the `training_plan` and `student_status_log` tables (kept, not yet used by the app), and the exact institutional letter and report templates. These depend on decisions or documents the project does not have yet.
