import type { ReactNode } from "react";

/*
 * Small building blocks for the student pages (UX pass 2026-11-16), matching the dashboard:
 * a plain heading, one white sheet with thin dividers, and statuses as coloured text, not pills.
 * Since the system review (2026-11-16) the staff pages about one student use them too.
 */

export type Tone = "neutral" | "red" | "green" | "amber" | "blue" | "navy";

const TEXT: Record<Tone, string> = {
  neutral: "text-muted",
  red: "font-semibold text-brand",
  green: "font-semibold text-success",
  amber: "font-semibold text-warn",
  blue: "font-semibold text-action",
  navy: "font-semibold text-navy",
};

export function StatusText({ tone = "neutral", children }: { tone?: Tone; children: ReactNode }) {
  return <span className={`text-xs ${TEXT[tone]}`}>{children}</span>;
}

export function PageSection({ id, title, help, action, children, className = "" }: { id: string; title: string; help?: ReactNode; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section aria-labelledby={id} className={className}>
      <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
        <div className="min-w-0">
          <h2 id={id} className="text-lg font-bold text-ink">
            {title}
          </h2>
          {help && <p className="mt-0.5 text-sm text-muted">{help}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

/** One white sheet; children are <li> rows separated by thin lines. */
export function Sheet({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <ul className={`divide-y divide-border rounded-[8px] border border-border bg-white ${className}`}>{children}</ul>;
}

/** A white panel for a form. */
export function FormSheet({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-[8px] border border-border bg-white p-4 sm:p-5 ${className}`}>{children}</div>;
}

/** A one-line note in place of an empty list. */
export function EmptyLine({ children }: { children: ReactNode }) {
  return <p className="rounded-[8px] border border-border bg-white px-4 py-5 text-sm text-muted">{children}</p>;
}
