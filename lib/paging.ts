// Pages for long lists (PLT-4). No imports, so tests/paging.test.ts can load it.

export const LIST_PAGE_SIZE = 25;

export type Paged<T> = { rows: T[]; page: number; pages: number; total: number; from: number; to: number };

/** One page of a list. A page number that is missing, not a number or out of range becomes the nearest real page. */
export function paginate<T>(list: T[], page: string | number | undefined, size = LIST_PAGE_SIZE): Paged<T> {
  const pages = Math.max(1, Math.ceil(list.length / size));
  const asked = Math.trunc(Number(page ?? 1)) || 1;
  const at = Math.min(Math.max(1, asked), pages);
  const start = (at - 1) * size;
  const rows = list.slice(start, start + size);
  return { rows, page: at, pages, total: list.length, from: rows.length ? start + 1 : 0, to: start + rows.length };
}

/** The page numbers to show: first, last and those around the current one; null marks a gap. */
export function pageNumbers(page: number, pages: number): (number | null)[] {
  const out: (number | null)[] = [];
  for (let n = 1; n <= pages; n++) {
    if (n === 1 || n === pages || Math.abs(n - page) <= 1) out.push(n);
    else if (out[out.length - 1] !== null) out.push(null);
  }
  return out;
}

/** A path with its filled query values; empty ones are left out, and so is page 1. */
export function listHref(path: string, params: Record<string, string | number | undefined>) {
  const kept = Object.entries(params).filter(([k, v]) => v !== undefined && v !== "" && !(k === "page" && Number(v) === 1));
  const query = new URLSearchParams(kept.map(([k, v]) => [k, String(v)])).toString();
  return query ? `${path}?${query}` : path;
}

/** True when any of the values contains the words typed, ignoring case. An empty search matches everything. */
export function textMatches(query: string, values: (string | null | undefined)[]) {
  const q = query.trim().toLowerCase();
  return !q || values.some((v) => (v ?? "").toLowerCase().includes(q));
}
