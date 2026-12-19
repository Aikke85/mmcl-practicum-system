# School look: new sign-in page and Seal-style portals, 2026-11-12

Branch: `feature/coordinator` (deployed to the Vercel test site at the owner's request, 2026-11-12). The crest on the sign-in card is the left part of the existing logo file, cropped with CSS, so no new image was added. Follows `docs/changes/2026-11-11-messages-removed.md`. Design source: the mockups in the project files, `design/mcl-mockups/login-7-polished.html` (sign-in) and `coordinator-1-seal.html` (portal pages), both picked by the owner on 2026-11-12.

## What changed and why

The owner asked for the chosen sign-in design and the Practicum Coordinator page style to be used on every page. The style follows the school website, mcl.edu.ph: the Montserrat typeface, the school's navy and red, and a navy copyright bar.

Only the look changed. No page, menu item, permission, query or database table changed.

| Where | Change |
|---|---|
| `tailwind.config.ts` | Navy is now `#00204E` (from the website, was `#16233B`). Brand red is `#D0141B`: the website's `#ED1C24` darkened one step so white text on it (5.5:1) and red text on the pale red tag colour (4.7:1) pass WCAG AA. Adds `navy-deep`, `brand-hover` and the Montserrat font. Corners are slightly squarer: `rounded-xl` is 10px, `rounded-2xl` 14px. |
| `app/layout.tsx` | Loads Montserrat with `next/font/google`. The font files are served by this app, so the Content Security Policy did not change. |
| `components/layout/AppShell.tsx` (all 6 roles) | Seal sidebar: the current page is a white item with navy bold text and a red marker on the left; section names are lighter; the account initials sit on red. The phone tab bar is navy, and the current tab has a red line on top. |
| `components/ui/*` (all pages) | Buttons have 6px corners instead of pill shapes; the secondary button has navy text. Card titles are bold. Summary numbers are larger, bold and navy. Form fields get a navy focus ring. Table headers get a light band. |
| `app/login/*` | The sign-in page is rebuilt as the chosen design: logo header, navy band, and a two-part card (crest, "CCIS Practicum" and the college on navy; the form on white) with field icons, a show-password eye button, a spinner while signing in, and the copyright bar. Headings use one colour, at the owner's request. |
| `app/global-error.tsx`, `app/globals.css` | Old hex colours replaced with the new ones. |

## Kept out on purpose

- **Links to mcl.edu.ph and Blackboard.** The first version had them in a thin bar above the logo. Removed the same day at the owner's request: they have nothing to do with the practicum system.
- **Campus photo behind the sign-in card.** The mockup loaded it from mcl.edu.ph. The CSP only allows images from this app, and a school photo needs permission, so the band is plain navy. A photo of our own can go in `public/images/` later.
- **"Forgot password?" and "Keep me signed in".** Password reset is not built (CLAUDE.md, section 4), so a link would lead nowhere. The sign-in page keeps "Can't sign in? Contact your practicum coordinator." instead.
- The sign-in page logic is unchanged: the same Supabase sign-in, the same error messages, `recordLogin`, the "no access to that page" notice and the safe `next` redirect.

## How it was tested

- `npx tsc --noEmit` and `eslint` on the changed files: no errors.
- `npm test`: 11 of 11 pass.
- `next build`: passes.
- Screenshots of `/login` and of the shell with real components (StatCard, Card, Bar, Pill, Field, Table, buttons), at 1440, 1024 and 390 px wide, from a temporary page that was deleted afterwards. No sideways scrolling, and Montserrat loads.
- On `/login`: an empty submit shows "Enter your email and password.", the eye button switches the password field to plain text, and the browser console shows no errors.
- Not tested here: signed-in pages with real data. The cloud container cannot reach Supabase, so check those on the test site or a local run.
