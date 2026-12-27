/**
 * A same-site path from a form field or query value, or the fallback.
 * Blocks open redirects such as "//other-site.com", "/\other-site.com"
 * and paths with control characters that browsers strip ("/\t/other-site.com").
 */
export function safePath(value: string | null | undefined, fallback: string) {
  if (!value) return fallback;
  return /^\/(?![/\\])[^\x00-\x1f\\]*$/.test(value) ? value : fallback;
}
