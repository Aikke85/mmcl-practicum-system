# Company lists in pages, with search (2026-12-19, PLT-4)

- **Why:** about 200 real partner companies made each list one very long page.
- **What:** Companies and MOA (OSPGE), Partner companies (coordinator): 25 per page. The student's Companies page: 10 per page, beside the map. Each list shows "Showing 26-50 of 211", Previous, page numbers and Next; phones show "2 of 9".
- **Search:** the three staff lists have a search box; students already had one. Search and filters stay on while changing pages, and saving a company or MOA returns to the same page and search.
- **Map:** it still shows every company with a location, not only the current page. Choosing a company on the map opens the list page it is on.
- **Code:** `lib/paging.ts`, `components/ui/Pagination.tsx`. The audit log keeps its own older pager.
- **Map click fixed:** the first click on a map pin did nothing when the map was partly below the screen. Leaflet focused the map, the page scrolled to it, and the pin moved from under the mouse. The map now takes focus without scrolling (`FocusInPlace` in `LeafletMap.tsx`). Present before this change: commit `f6ceded` did the same.
- **Checked:** `paging.test.ts` 5/5, `list-paging.spec.ts` 5/5, `partners.spec.ts` 8/8 (every company appears exactly once across the pages), `company-upload.spec.ts` 4/4, accessibility checks on the student and OSPGE pages.
