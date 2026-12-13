import { useId, type ReactNode } from "react";

// 16px text on phones: iPhone browsers zoom in on any field smaller than 16px and stay zoomed.
const FIELD = "w-full rounded-md border border-[#7A8598] bg-white px-3 py-2 text-base text-ink sm:text-sm hover:border-[#5C677A] focus:border-navy focus:outline-none focus:ring-4 focus:ring-navy/10 disabled:cursor-not-allowed disabled:bg-surface disabled:text-muted";

/** A labelled field. `error` (a <FieldError />) sits between the label and the input, as GOV.UK places it. */
export function Field({ label, hint, error, children }: { label: string; hint?: string; error?: ReactNode; children: ReactNode }) {
  return (
    <label className="block">
      <span className="text-sm font-semibold text-ink">{label}</span>
      {error}
      <div className="mt-1">{children}</div>
      {hint && <span className="mt-1 block text-[13px] text-muted">{hint}</span>}
    </label>
  );
}

export function Input(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={`${FIELD} ${props.className ?? ""}`} />;
}

export function Textarea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea rows={3} {...props} className={`${FIELD} ${props.className ?? ""}`} />;
}

export function Select(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={`${FIELD} ${props.className ?? ""}`} />;
}

// Client component: shows "Saving…" and blocks double submits (see SubmitButton.tsx).
export { Button } from "@/components/ui/SubmitButton";

export function Flash({ searchParams }: { searchParams?: { ok?: string; error?: string } }) {
  if (searchParams?.error) {
    return (
      <p role="alert" className="rounded-lg border border-l-4 border-brand/20 border-l-brand bg-brand-soft px-4 py-2.5 text-sm font-medium text-brand">
        {searchParams.error}
      </p>
    );
  }
  if (searchParams?.ok) {
    return <p role="status" className="rounded-lg border border-l-4 border-success/20 border-l-success bg-success-soft px-4 py-2.5 text-sm font-medium text-success">{searchParams.ok}</p>;
  }
  return null;
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="rounded-lg bg-surface px-4 py-6 text-center text-sm text-muted">{children}</p>;
}

export function SourceNote({ source, verification }: { source?: string | null; verification?: string | null }) {
  if (!source && !verification) return null;
  return (
    <span className="text-[11px] text-muted-light">
      Source: {source ?? "not recorded"}
      {verification ? ` · ${verification}` : ""}
    </span>
  );
}

// Below 640px of available width (phone, or a narrow column) each row turns
// into a stacked card; the column names come from `head` via CSS (globals.css).
export function Table({ head, children, label }: { head: string[]; children: ReactNode; label?: string }) {
  const id = useId();
  const labels = `@container (max-width: 639px){${head
    .map((h, i) => (h ? `[data-t="${id}"] td:nth-child(${i + 1})::before{content:${JSON.stringify(h)}}` : ""))
    .join("")}}`;
  // Wide tables scroll sideways; tabIndex lets keyboard users focus the box and scroll it (WCAG 2.1.1).
  return (
    <div className="rtable overflow-x-auto focus-visible:outline focus-visible:outline-2 focus-visible:outline-navy" data-t={id} tabIndex={0} role="region" aria-label={label ?? "Table"}>
      <style dangerouslySetInnerHTML={{ __html: labels }} />
      <table className="w-full min-w-[640px] text-left text-sm">
        <thead>
          <tr className="border-b border-border bg-[#FAFBFD] text-xs text-muted">
            {head.map((h) => (
              <th key={h} className="px-3 py-2.5 font-semibold">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">{children}</tbody>
      </table>
    </div>
  );
}

export function Td({ children, className = "" }: { children?: ReactNode; className?: string }) {
  return <td className={`px-3 py-2.5 align-top ${className}`}>{children}</td>;
}
