"use client";

import { CompanyForm } from "@/components/practicum/CompanyForm";
import { LazyDetails } from "@/components/ui/LazyDetails";
import type { Company } from "@/lib/types";

/** One company's comments and edit form, opened from its row in the company list. */
export function CompanyEdit({ company, comments, back }: { company: Company; comments: string[]; back: string }) {
  return (
    <LazyDetails summary="Details / edit" panelClass="sm:w-[min(80vw,900px)]">
      {() => (
        <>
          {comments.length > 0 && (
            <div className="mb-4">
              <p className="text-xs font-medium text-ink">Comments from students and advisers</p>
              <ul className="mt-1 list-disc space-y-1 pl-4 text-xs text-muted">
                {comments.map((c, i) => (
                  <li key={i}>{c}</li>
                ))}
              </ul>
            </div>
          )}
          <CompanyForm company={company} back={back} />
        </>
      )}
    </LazyDetails>
  );
}
