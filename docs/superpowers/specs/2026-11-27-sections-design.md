# Sections (DUR-2): design

Approved by aike 2026-11-27. Roadmap package 2 (`docs/superpowers/plans/2026-11-27-defense-roadmap.md`).

## Intent
DUR-2 (`docs/system-definition.md`): the coordinator creates the practicum sections of their program for a term and puts students in them. Sections only group students; every section follows the same process under the same coordinator (aike, 2026-11-27). E-Practicum had courses and sections, so this is part of the floor we must not fall below.

**Done means (from DUR-2):** admin sets the current term; coordinator creates a section, assigns students, and filters the students list and grade sheet by section.

## Today
- Section is free text on `student.section`, written by the account form and the CSV import, read by the student profile, the portal header, the SIP report and the monitoring/grade-sheet CSVs.
- `placement` is one row per student per term (`placement_student_term_key`); one current term (`term_one_current`).
- No section list, no section filter.

## Goals / non-goals
- Goals: sections per program per term; create, rename, delete (only when empty); assign students (bulk and per student); filter the students list and grade sheet by section; exports and the SIP report show the term's section.
- Non-goals: per-section coordinators or advisers, different processes per section, section-based permissions (no institutional source; sections only group students).
- Anti-goal: losing the section values already entered.

## Approaches
1. **Chosen:** `section` table (program, term, name) and `placement.section_id`. Keeps each term's section; old grade sheets stay correct.
2. Section table linked from `student`: simpler, but one section forever, no term history. Rejected.
3. Keep the free text and add a dropdown filter of distinct values: cheapest, but nobody "creates" a section, and typos split sections. Rejected.

## Design
- **Schema (migration):** `section(section_id uuid pk, program_id fk, term_id fk, name text, created_at)`, unique (program_id, term_id, lower(name)); `placement.section_id uuid null references section on delete restrict`. RLS on, no policies (house rule). Backfill: for each distinct (program, current term, trimmed `student.section`) create a section and link the current-term placement.
- **Who:** coordinator for their own program; admin for every program. OSPGE and others: no access.
- **Managing:** a Sections card for the current term (coordinator side): add, rename, delete when no placement uses it. Server actions with role and program checks and audit entries like the other actions.
- **Assigning:** on the Students list, tick students and choose a section (or "No section"); on a student's page, one section picker in the Placement area. A section must be in the same program and term as the placement.
- **Filters:** section filter on Students and Grade sheet (and their CSV downloads, which share the filter).
- **Readers:** CSVs, SIP report, profile and header take the section name from the current placement.
- **Account form and CSV import:** pick/name an existing section of the current term; an unknown section name in the import is refused for that line (Claude's call: avoids typo duplicates). Free text is no longer written.
- **`student.section`:** column kept, no longer edited (drop later with aike's OK).

## Left to the builder
Exact page placement of the Sections card, wording, and test split (unit tests for filters/validation, one e2e for create → assign → filter).
