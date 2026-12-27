"use client";

import { useState, type ReactNode } from "react";

/**
 * A <details> whose content is built the first time it is opened. Long lists (about 200 partner companies)
 * carried one hidden form per row, which made the page several megabytes.
 */
export function LazyDetails({ summary, panelClass, children }: { summary: string; panelClass: string; children: () => ReactNode }) {
  const [opened, setOpened] = useState(false);
  return (
    <details onToggle={(e) => e.currentTarget.open && setOpened(true)}>
      <summary className="cursor-pointer text-xs font-semibold text-action">{summary}</summary>
      {opened && <div className={`mt-3 w-full rounded-xl border border-border bg-white p-4 text-left ${panelClass}`}>{children()}</div>}
    </details>
  );
}
