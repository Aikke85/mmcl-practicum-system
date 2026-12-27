# "Memorandum of Agreement" in full, and pages for Students and Accounts (2026-12-19, PLT-4)

- **Wording:** menus, headings, buttons and sentences say "Memorandum of Agreement" instead of "MOA". The small status labels say "Agreement active", "Agreement expired" and so on, to stay short. The phone bottom bar says "Agreements". The FAQ keeps "(MOA)" once, so the acronym can still be looked up. Downloaded report columns are renamed too.
- **Students and Accounts:** 25 rows per page, with page numbers. Accounts also gets a search (name, email, student number, program or company). On Students, the count, filters and CSV download still cover every match; ticking boxes applies to the page shown.
- **After an action:** deactivate, add to or remove from the list, and reset password return to the same page, search and role.
- **Checked:** `list-paging.spec.ts`, `sections.spec.ts` 6/6, `students-monitoring.spec.ts` 6/6, partners, company upload, unit tests 215/215.
- **Not passing, demo data:** `company-feedback.spec.ts` "sees Gian's company evaluations" and `pre-practicum.spec.ts` PRE-3 stop because the demo student no longer has the evaluations or an unticked step they need.
