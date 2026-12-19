"use client";

import { useEffect, useState } from "react";

/**
 * "14 of 22 answered" for a rating form: counts the statements (radio groups named c_<id>) with a choice.
 * It reads the form by id, so the form itself stays as it is. With 22 statements on 030K, it shows a
 * student which one they skipped before sending (function 11 review, aike 2026-12-13).
 */
export function AnsweredCount({ formId, total }: { formId: string; total: number }) {
  const [answered, setAnswered] = useState(0);
  useEffect(() => {
    const form = document.getElementById(formId);
    if (!form) return;
    const count = () => setAnswered(new Set(Array.from(form.querySelectorAll<HTMLInputElement>('input[type="radio"][name^="c_"]:checked')).map((r) => r.name)).size);
    count();
    // A saved draft is put back just after the page loads, so count again a moment later.
    const later = window.setTimeout(count, 300);
    form.addEventListener("change", count);
    return () => {
      window.clearTimeout(later);
      form.removeEventListener("change", count);
    };
  }, [formId]);
  const pct = total ? Math.round((answered / total) * 100) : 0;
  return (
    <div>
      <p className="text-sm text-ink" aria-live="polite">
        <strong className="text-2xl font-bold text-navy">{answered}</strong>
        <span className="text-muted"> of {total} answered</span>
      </p>
      <div className="mt-2 h-2 overflow-hidden rounded bg-track" role="img" aria-label={`${answered} of ${total} statements answered`}>
        <div className="h-full bg-action" style={{ width: `${pct}%` }} />
      </div>
      {answered < total && <p className="mt-2 text-xs text-muted">Answer every statement, 5 to 1 or NA, before you send.</p>}
    </div>
  );
}
