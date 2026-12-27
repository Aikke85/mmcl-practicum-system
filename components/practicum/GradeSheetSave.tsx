"use client";

import { Button } from "@/components/ui/Form";

/** "Save grades" for the grade sheet: counts the grades that changed and asks before saving. */
export function GradeSheetSave() {
  return (
    <Button
      onClick={(event) => {
        const form = event.currentTarget.form;
        const changed = form
          ? Array.from(form.querySelectorAll<HTMLInputElement>("input[data-initial]")).filter((i) => !i.disabled && i.value.trim() !== i.dataset.initial).length
          : 0;
        if (!changed) return; // nothing to confirm; the server answers "No grades changed."
        const n = `${changed} student${changed === 1 ? "" : "s"}`;
        if (!window.confirm(`Save grades for ${n}? Each student is told right away when their grade is set, changed or removed.`)) event.preventDefault();
      }}
    >
      Save grades
    </Button>
  );
}
