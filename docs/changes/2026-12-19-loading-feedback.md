# A clicked link shows that the next page is loading (2026-12-19, PLT-4)

- **Why:** while the next page loaded nothing changed on screen, so people could not tell whether their click worked.
- **What:** the clicked link or Search button fades, a blue bar runs along the top, and after 1 second a "Loading…" label appears. The current page stays until the new one is ready. It stops after 20 seconds if no page arrives.
- **Where:** every page, the sign-in pages included (`components/layout/NavProgress.tsx`, once in `app/layout.tsx`). Not for downloads, links to other sites, new tabs or jumps on the same page. Buttons that save keep their own "Saving…".
- **Why not `loading.tsx`:** route loading screens froze the pages' Save buttons (lessons-learned 2026-12-09; CLAUDE.md section 16). This one does not touch how pages load.
- **Reduced motion:** the bar stays still for people who turned animations off.
- **Checked:** `nav-progress.test.ts` 2/2, `nav-progress.spec.ts` 3/3 (computer and phone, search, download), and pages that save: `profile.spec.ts` 7/7, `company-upload.spec.ts` 4/4, `list-paging.spec.ts` 5/5.
