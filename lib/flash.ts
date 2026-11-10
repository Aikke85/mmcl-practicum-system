import { redirect } from "next/navigation";
import { safePath } from "@/lib/paths";
import { TIME_ZONE } from "@/lib/time";

export type SearchParams = { ok?: string; error?: string; [key: string]: string | undefined };

// Next.js 15 passes searchParams (and params) as promises.
export type PageProps = { searchParams: Promise<SearchParams> };

function withParam(path: string, key: "ok" | "error", message: string) {
  // Keep other query parameters (for example ?tab=) and any #anchor, replace any earlier message.
  const [beforeHash, hash] = path.split("#");
  const [base, query = ""] = beforeHash.split("?");
  const params = new URLSearchParams(query);
  params.delete("ok");
  params.delete("error");
  params.set(key, message);
  return `${base}?${params.toString()}${hash ? `#${hash}` : ""}`;
}

/** Redirects back with a success message. */
export function done(path: string, message: string): never {
  redirect(withParam(path, "ok", message));
}

/** Redirects back with an error message. */
export function fail(path: string, message: string): never {
  redirect(withParam(path, "error", message));
}

/** The form's "back" field when it is a same-site path, else the fallback. */
export function back(form: FormData, fallback: string) {
  return safePath(str(form, "back"), fallback);
}

type WriteResult = { error: { message: string; code?: string } | null };

/**
 * Stops with a message when a database write failed, so the page never says
 * "saved" for something that wasn't. A unique-constraint clash (23505) gets
 * the friendlier `clash` text.
 */
export function check(result: WriteResult, path: string, clash = "That was already saved. Refresh the page to see it.") {
  if (result.error) fail(path, result.error.code === "23505" ? clash : `Could not save: ${result.error.message}`);
}

export function str(form: FormData, key: string) {
  const value = form.get(key);
  return typeof value === "string" ? value.trim() : "";
}

export function optional(form: FormData, key: string) {
  return str(form, key) || null;
}

export function num(form: FormData, key: string) {
  const value = str(form, key);
  if (value === "") return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

export function formatDate(value: string | null | undefined) {
  if (!value) return "—";
  // A plain YYYY-MM-DD is a calendar date; show it as is, whatever the server's time zone.
  const date = /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T00:00:00+08:00`) : new Date(value);
  return date.toLocaleDateString("en-PH", { year: "numeric", month: "short", day: "numeric", timeZone: TIME_ZONE });
}

export function formatDateTime(value: string | null | undefined) {
  if (!value) return "—";
  return new Date(value).toLocaleString("en-PH", { dateStyle: "medium", timeStyle: "short", timeZone: TIME_ZONE });
}

/** Comma-separated tags from a text field: trimmed, de-duplicated, max 20. */
export function tags(form: FormData, key: string) {
  const seen = new Map<string, string>();
  for (const t of str(form, key).split(",")) {
    const tag = t.trim().slice(0, 40);
    if (tag && !seen.has(tag.toLowerCase())) seen.set(tag.toLowerCase(), tag);
  }
  return Array.from(seen.values()).slice(0, 20);
}
