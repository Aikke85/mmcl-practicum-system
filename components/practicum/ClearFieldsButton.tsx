"use client";

import { BUTTON, BUTTON_BASE } from "@/components/ui/button-styles";

/**
 * Empties every box and dropdown in its own form without sending it (student Companies, walkthrough
 * function 6). The student then types a new search or presses Filter; "Show all companies" is the link
 * that drops every filter at once.
 */
export function ClearFieldsButton({ children = "Clear all" }: { children?: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={(e) => {
        const form = e.currentTarget.form;
        if (!form) return;
        form.querySelectorAll<HTMLInputElement | HTMLSelectElement>("input:not([type=hidden]), select").forEach((el) => {
          el.value = "";
        });
        form.querySelector<HTMLInputElement>("input:not([type=hidden])")?.focus();
      }}
      className={`${BUTTON_BASE} ${BUTTON.secondary}`}
    >
      {children}
    </button>
  );
}
