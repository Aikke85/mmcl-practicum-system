"use client";

import { useEffect, useRef } from "react";
import { usePathname, useSearchParams } from "next/navigation";

const SKIP = new Set(["hidden", "file", "password", "submit", "button", "radio", "checkbox", "select-one", "select-multiple"]);

type TextField = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;

/**
 * Keeps what someone typed in a form when the server sends them back with an error
 * (every action reports errors by redirecting with ?error=, which re-renders the form empty).
 *
 * Put <KeepDraft id="..." /> anywhere inside a <form>. When the form is sent, its text fields are
 * saved for this browser tab only (sessionStorage). If the page comes back with ?error=, they are
 * put back; after ?ok= they are forgotten. Hidden, file, password, radio, checkbox and select
 * fields are never stored, so no IDs, files or passwords are kept.
 * With `selects`, single-choice dropdowns are kept too (for forms whose choices are ordinary
 * records such as a company or an adviser); a saved choice comes back only if it is still listed.
 */
export function KeepDraft({ id, selects = false }: { id: string; selects?: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  const pathname = usePathname();
  const params = useSearchParams();
  const error = params.get("error");
  const ok = params.get("ok");
  const key = `draft:${pathname}:${id}`;

  useEffect(() => {
    const form = ref.current?.closest("form");
    if (!form) return;
    const fields = () =>
      Array.from(form.elements).filter(
        (e): e is TextField =>
          (e instanceof HTMLInputElement || e instanceof HTMLTextAreaElement || (selects && e instanceof HTMLSelectElement)) &&
          Boolean(e.name) &&
          (!SKIP.has(e.type) || (selects && e.type === "select-one")),
      );

    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      if (ok) sessionStorage.removeItem(key);
      const saved = error ? sessionStorage.getItem(key) : null;
      if (saved) {
        const values = JSON.parse(saved) as Record<string, string>;
        // After React finishes resetting the form that was just sent, put the text back.
        timer = setTimeout(() => {
          // What they typed wins over the page's default, e.g. the old text of a journal being fixed.
          for (const field of fields()) {
            if (!(field.name in values)) continue;
            const value = values[field.name];
            // A dropdown whose saved choice is no longer listed keeps the page's choice instead of going blank.
            if (field instanceof HTMLSelectElement && !Array.from(field.options).some((o) => o.value === value)) continue;
            field.value = value;
          }
        }, 60);
      }
    } catch {
      // Storage can be blocked (private mode); the form still works, it just won't remember.
    }

    const save = () => {
      try {
        const values = Object.fromEntries(fields().filter((f) => f.value.trim()).map((f) => [f.name, f.value]));
        if (Object.keys(values).length) sessionStorage.setItem(key, JSON.stringify(values));
      } catch {
        // See above.
      }
    };
    form.addEventListener("submit", save);
    return () => {
      form.removeEventListener("submit", save);
      if (timer) clearTimeout(timer);
    };
  }, [key, error, ok, selects]);

  return <span ref={ref} hidden />;
}
