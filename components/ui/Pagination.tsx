import Link from "next/link";
import { Button, Input } from "@/components/ui/Form";
import { listHref, pageNumbers, type Paged } from "@/lib/paging";

const BOX = "inline-flex min-h-10 min-w-10 items-center justify-center rounded-md border px-3 font-semibold";
const LINK = `${BOX} border-border bg-white text-ink hover:bg-surface`;

/** "Showing 26-50 of 208" with Previous, page numbers and Next. Links keep the search and filters in `params`. */
export function Pagination({ paged, path, params = {}, label, noun }: { paged: Paged<unknown>; path: string; params?: Record<string, string | undefined>; label: string; noun: string }) {
  const { page, pages, total, from, to } = paged;
  if (!total) return null;
  const href = (n: number) => listHref(path, { ...params, page: n });
  return (
    <nav aria-label={label} className="mt-4 flex flex-wrap items-center justify-between gap-2 text-sm">
      <span className="text-muted">
        {pages === 1 ? `${total} ${noun}` : `Showing ${from}–${to} of ${total} ${noun}`}
      </span>
      {pages > 1 && (
        <span className="flex flex-wrap items-center gap-1">
          {page > 1 && (
            <Link href={href(page - 1)} className={LINK}>
              Previous
            </Link>
          )}
          {/* Phones show "2 of 9" between the two buttons; wider screens list the numbers. */}
          <span className="px-2 text-muted sm:hidden">
            {page} of {pages}
          </span>
          <span className="hidden items-center gap-1 sm:flex">
            {pageNumbers(page, pages).map((n, i) =>
              n === null ? (
                <span key={`gap-${i}`} className="px-1 text-muted">
                  …
                </span>
              ) : n === page ? (
                <span key={n} aria-current="page" className={`${BOX} border-action bg-action text-white`}>
                  {n}
                </span>
              ) : (
                <Link key={n} href={href(n)} aria-label={`Page ${n}`} className={LINK}>
                  {n}
                </Link>
              ),
            )}
          </span>
          {page < pages && (
            <Link href={href(page + 1)} className={LINK}>
              Next
            </Link>
          )}
        </span>
      )}
    </nav>
  );
}

/** The search box above a list. `keep` carries the list's current filter along. */
export function ListSearch({ path, q, label, placeholder, keep = {} }: { path: string; q: string; label: string; placeholder: string; keep?: Record<string, string | undefined> }) {
  return (
    <form method="get" action={path} role="search" className="mb-4 flex flex-wrap items-center gap-2">
      {Object.entries(keep).map(([k, v]) => v && <input key={k} type="hidden" name={k} value={v} />)}
      <Input type="search" aria-label={label} name="q" defaultValue={q} placeholder={placeholder} maxLength={200} className="max-w-sm" />
      <Button variant="secondary">Search</Button>
      {q && (
        <Link href={listHref(path, keep)} className="px-2 text-sm font-semibold text-action hover:underline">
          Clear
        </Link>
      )}
    </form>
  );
}
