"use client";

import { useState } from "react";

/**
 * A styled file chooser in place of the browser's raw "Choose File / No file chosen".
 * The real <input type="file"> stays in the form (visually hidden but focusable), so the
 * server action receives it exactly as before. The server checks that a file was chosen
 * (forms using this are novalidate), and an error marks the picker red.
 */
export function FilePick({
  name = "file",
  accept,
  id,
  invalid = false,
  describedBy,
}: {
  name?: string;
  accept?: string;
  id?: string;
  invalid?: boolean;
  describedBy?: string;
}) {
  const [file, setFile] = useState<string | null>(null);
  return (
    <label
      className={`flex min-h-11 min-w-0 cursor-pointer items-center gap-3 rounded-lg border bg-white px-3 py-2 text-sm focus-within:ring-2 focus-within:ring-info hover:border-navy ${invalid ? "border-2 border-brand" : "border-[#7A8598]"}`}
    >
      <input
        type="file"
        id={id}
        name={name}
        accept={accept}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        className="sr-only"
        onChange={(e) => setFile(e.target.files?.[0]?.name ?? null)}
      />
      <span className="shrink-0 rounded-md bg-navy px-3 py-1.5 text-xs font-semibold text-white">Choose file</span>
      <span className={`min-w-0 truncate ${file ? "text-ink" : "text-muted"}`}>{file ?? "PDF, image or Word, up to 4 MB"}</span>
    </label>
  );
}
