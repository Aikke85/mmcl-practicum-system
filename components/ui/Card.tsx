import Link from "next/link";

export function Card({
  title,
  action,
  children,
  className = "",
  id,
}: {
  title?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  id?: string;
}) {
  return (
    <div
      id={id}
      className={`min-w-0 scroll-mt-20 bg-white border border-border rounded-xl p-4 sm:p-6 ${className}`}
    >
      {(title || action) && (
        <div className="flex items-center justify-between gap-3 mb-4 sm:mb-5">
          {title && (
            <h2 className="text-base font-bold text-ink">{title}</h2>
          )}
          {action}
        </div>
      )}
      {children}
    </div>
  );
}

export function StatCard({
  label,
  value,
  hint,
  href,
  subLink,
}: {
  label: string;
  value: string;
  hint?: string;
  /** When set, the whole card is a link to the list behind the number. */
  href?: string;
  /** Optional secondary link inside the card footer (kept outside the main link so anchors never nest). */
  subLink?: { label: string; href: string };
}) {
  const body = (
    <>
      <p className="text-xs font-semibold text-ink mb-1.5 sm:mb-2">{label}</p>
      <p className="text-xl sm:text-3xl font-bold tabular-nums text-navy mb-0.5 sm:mb-1">
        {value}
      </p>
      {hint && <p className="text-xs text-muted-light">{hint}</p>}
    </>
  );
  const box = "min-w-0 bg-white border border-border rounded-xl p-3.5 sm:p-5";
  if (href && subLink) {
    return (
      <div className={`${box} transition-colors hover:border-action`}>
        <Link
          href={href}
          className="block rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-navy"
        >
          {body}
        </Link>
        <Link
          href={subLink.href}
          className="mt-1 inline-block text-xs font-semibold text-action hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-navy"
        >
          {subLink.label}
        </Link>
      </div>
    );
  }
  if (!href) {
    return (
      <div className={box}>
        {body}
        {subLink && (
          <Link href={subLink.href} className="mt-1 inline-block text-xs font-semibold text-action hover:underline">
            {subLink.label}
          </Link>
        )}
      </div>
    );
  }
  return (
    <Link
      href={href}
      className={`${box} block transition-colors hover:border-action hover:bg-surface focus-visible:outline focus-visible:outline-2 focus-visible:outline-navy`}
    >
      {body}
    </Link>
  );
}
