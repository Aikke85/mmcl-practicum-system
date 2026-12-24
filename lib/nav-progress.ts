// When a clicked link changes the page (components/layout/NavProgress.tsx). No imports, so tests/nav-progress.test.ts can load it.

/** True when following `href` from `current` loads another page of this site: not a file, an outside site or a jump on the same page. */
export function changesPage(href: string, current: string): boolean {
  let to: URL;
  const from = new URL(current);
  try {
    to = new URL(href, from);
  } catch {
    return false;
  }
  if (to.origin !== from.origin) return false; // also mailto: and tel:
  if (to.pathname.startsWith("/api/")) return false; // file downloads
  return to.pathname !== from.pathname || to.search !== from.search;
}
