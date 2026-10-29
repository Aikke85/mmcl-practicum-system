import { useId, type ReactNode } from "react";

const FIELD = "w-full rounded-lg border border-border bg-white px-3 py-2 text-sm text-ink outline-none focus:border-brand";

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="text-xs font-medium text-ink">{label}</span>
      <div className="mt-1">{children}</div>
      {hint && <span className="mt-1 block text-[11px] text-muted-light">{hint}</span>}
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

const BUTTON = {
  primary: "bg-brand text-white hover:opacity-90",
  secondary: "border border-border bg-white text-ink hover:bg-surface",
  danger: "border border-brand/30 bg-brand-soft text-brand hover:opacity-90",
  success: "bg-success text-white hover:opacity-90",
};

export function Button({
  variant = "primary",
  className = "",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof BUTTON }) {
  return (
    <button
      type="submit"
      {...props}
      className={`inline-flex items-center justify-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition-opacity disabled:opacity-50 ${BUTTON[variant]} ${className}`}
    />
  );
}

export function Flash({ searchParams }: { searchParams?: { ok?: string; error?: string } }) {
  if (searchParams?.error) {
    return (
      <p role="alert" className="rounded-lg border border-brand/20 bg-brand-soft px-4 py-2.5 text-sm text-brand">
        {searchParams.error}
      </p>
    );
  }
  if (searchParams?.ok) {
    return <p className="rounded-lg border border-success/20 bg-success-soft px-4 py-2.5 text-sm text-success">{searchParams.ok}</p>;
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
export function Table({ head, children }: { head: string[]; children: ReactNode }) {
  const id = useId();
  const labels = `@container (max-width: 639px){${head
    .map((h, i) => (h ? `[data-t="${id}"] td:nth-child(${i + 1})::before{content:${JSON.stringify(h)}}` : ""))
    .join("")}}`;
  return (
    <div className="rtable overflow-x-auto" data-t={id}>
      <style dangerouslySetInnerHTML={{ __html: labels }} />
      <table className="w-full min-w-[640px] text-left text-sm">
        <thead>
          <tr className="border-b border-border text-xs text-muted">
            {head.map((h) => (
              <th key={h} className="px-3 py-2.5 font-medium">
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
