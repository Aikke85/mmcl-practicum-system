# Phone pages scroll again (2026-12-19)

- **Problem:** on phones no signed-in page scrolled; everything below the first screen was cut off.
- **Cause (verified):** the page area in `components/layout/AppShell.tsx` grew to the height of its content inside a screen-high frame that hides the overflow, so there was nothing to scroll.
- **Fix:** `min-h-0` on that area. Tablet and computer layouts are unchanged.
- **Checked:** touch swipes at 390 x 664 in Edge, before (stuck) and after (scrolls). New test `tests/e2e/phone-scroll.spec.ts`: 5 pass, 1 skipped because the supervisor's page fits the screen. Not checked on a real iPhone or in Safari.
