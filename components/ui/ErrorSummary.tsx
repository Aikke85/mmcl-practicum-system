"use client";

import { useEffect, useRef } from "react";
import type { FormState } from "@/lib/form-state";

/**
 * GOV.UK error summary (https://design-system.service.gov.uk/components/error-summary/):
 * shown at the top of a form when it couldn't be saved, listing every problem with a link to its
 * field. Keyboard focus moves here and the page title starts with "Error:", so screen reader
 * users hear it at once.
 *
 * `labels` maps field names to the visible label, used to say which field each link goes to.
 */
export function ErrorSummary({ state, formId }: { state: FormState; formId: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const entries = Object.entries(state.errors ?? {});
  const show = Boolean(state.message || entries.length);

  useEffect(() => {
    if (!show) return;
    ref.current?.focus();
    const base = document.title.replace(/^Error: /, "");
    document.title = `Error: ${base}`;
    return () => {
      document.title = document.title.replace(/^Error: /, "");
    };
  }, [show, state]);

  if (!show) return null;
  return (
    <div ref={ref} tabIndex={-1} role="alert" aria-labelledby={`${formId}-error-title`} className="mb-4 rounded-[8px] border-2 border-brand bg-white p-4 outline-none focus:ring-4 focus:ring-brand/20">
      <h3 id={`${formId}-error-title`} className="text-sm font-bold text-ink">
        There is a problem
      </h3>
      <ul className="mt-2 space-y-1 text-sm">
        {state.message && <li className="text-brand">{state.message}</li>}
        {entries.map(([field, message]) => (
          <li key={field}>
            <a href={`#${formId}-${field}`} className="font-semibold text-brand underline underline-offset-2">
              {message}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Props for an input that may have an error: id (for the summary link), aria-invalid, aria-describedby. */
export function fieldProps(formId: string, name: string, state: FormState) {
  const error = state.errors?.[name];
  return {
    id: `${formId}-${name}`,
    name,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": error ? `${formId}-${name}-error` : undefined,
    className: error ? "!border-brand !border-2" : undefined,
  } as const;
}

/** The message shown next to a field, between its label and the input (GOV.UK error message). */
export function FieldError({ formId, name, state }: { formId: string; name: string; state: FormState }) {
  const error = state.errors?.[name];
  if (!error) return null;
  return (
    <span id={`${formId}-${name}-error`} className="mt-1 block text-sm font-semibold text-brand">
      <span className="sr-only">Error: </span>
      {error}
    </span>
  );
}
