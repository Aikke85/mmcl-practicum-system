"use client";

export function PrintButton({ label = "Print" }: { label?: string }) {
  return (
    <button type="button" onClick={() => window.print()} className="rounded-full bg-brand px-4 py-2 text-xs font-semibold text-white hover:opacity-90 print:hidden">
      {label}
    </button>
  );
}
