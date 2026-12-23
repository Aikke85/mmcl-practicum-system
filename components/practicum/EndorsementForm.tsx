"use client";

import { useActionState, useState } from "react";
import { Button, Field, Input, Select } from "@/components/ui/Form";
import { ErrorSummary, FieldError, fieldProps } from "@/components/ui/ErrorSummary";
import { EMPTY_FORM, type FormState } from "@/lib/form-state";

const OTHER = "__other";
const ID = "endorsement-form";

/**
 * Student endorsement request. "Company name" only appears for a company that is not on the partner
 * list. The company's location is always asked (aike, 2026-12-13: coordinators ask for it), filled in
 * from a partner company's address and still editable.
 * The server (requestEndorsement) checks everything; problems show next to the field and what was
 * typed is kept (GOV.UK validation pattern).
 */
export function EndorsementForm({
  action,
  companies,
  preselect,
  source,
  disabled,
}: {
  action: (state: FormState, form: FormData) => Promise<FormState>;
  companies: { id: string; name: string; location: string; contact_person: string | null; contact_position: string | null }[];
  preselect: string;
  source: string;
  disabled: boolean;
}) {
  const [state, formAction] = useActionState(action, EMPTY_FORM);
  const v = state.values;
  const [choice, setChoice] = useState(v?.choice ?? (companies.some((c) => c.id === preselect) ? preselect : ""));
  const [query, setQuery] = useState("");
  const other = choice === OTHER;
  const q = query.trim().toLowerCase();
  const visibleCompanies = q
    ? companies.filter((c) => c.id === choice || c.name.toLowerCase().includes(q) || c.location.toLowerCase().includes(q))
    : companies;
  const contactOf = (id: string) => companies.find((c) => c.id === id);
  // Student review F6 (2026-12-13): a partner company's contact person (shown on Companies) fills
  // "Address the letter to" and "Their position". A field the student typed into is left alone.
  function fillAddressee(select: HTMLSelectElement, next: string) {
    const prev = contactOf(choice);
    const now = contactOf(next);
    for (const [name, key] of [["recipient_name", "contact_person"], ["recipient_position", "contact_position"], ["company_address", "location"]] as const) {
      const input = select.form?.elements.namedItem(name);
      if (!(input instanceof HTMLInputElement)) continue;
      if (!input.value || input.value === (prev?.[key] ?? "")) input.value = now?.[key] ?? "";
    }
  }
  return (
    <form id={ID} action={formAction} noValidate className="grid gap-4 md:grid-cols-2">
      <div className="md:col-span-2">
        <ErrorSummary state={state} formId={ID} />
      </div>
      {/* PRE-14: a disabled fieldset greys out every field, not only the button. display: contents keeps the grid. */}
      <fieldset disabled={disabled} className="contents">
        <input type="hidden" name="source" value={source} />
        <input type="hidden" name="company_id" value={other ? "" : choice} />
        <div className="md:col-span-2">
          <Field label="Company" error={<FieldError formId={ID} name="choice" state={state} />}>
            {companies.length > 15 && (
              <div className="mb-2">
                <Input
                  type="search"
                  aria-label="Filter partner companies"
                  placeholder="Filter partner companies by name or city..."
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
                {q && (
                  <p className="mt-1 text-xs text-muted">
                    {visibleCompanies.length === 0
                      ? `No partner companies match "${query.trim()}". Choose "Other company" below.`
                      : `Showing ${visibleCompanies.length} of ${companies.length} partner companies.`}
                  </p>
                )}
              </div>
            )}
            {/* React resets a form after its action returns. A controlled select then shows its first option
                while `choice` (and the hidden company_id) keep the old company, so a refused request looked
                like "Choose a company" but sent the earlier one. As defaultValue, keyed on what came back,
                the select resets to the student's choice instead (student walkthrough finding 2). */}
            <Select
              key={v?.choice ?? ""}
              {...fieldProps(ID, "choice", state)}
              defaultValue={choice}
              onChange={(e) => {
                fillAddressee(e.target, e.target.value);
                setChoice(e.target.value);
              }}
            >
              <option value="" disabled>
                Choose a company
              </option>
              {visibleCompanies.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
              <option value={OTHER}>Other company (not on this list)</option>
            </Select>
          </Field>
        </div>
        {other && (
          <>
            <Field label="Company name" error={<FieldError formId={ID} name="company_name" state={state} />}>
              <Input maxLength={200} defaultValue={v?.company_name} {...fieldProps(ID, "company_name", state)} />
            </Field>
          </>
        )}
        <div className={other ? "" : "md:col-span-2"}>
          <Field label="Company location" error={<FieldError formId={ID} name="company_address" state={state} />}>
            <Input maxLength={300} placeholder="Street, city" defaultValue={v?.company_address ?? (contactOf(choice)?.location || undefined)} {...fieldProps(ID, "company_address", state)} />
          </Field>
        </div>
        <Field label="Address the letter to" error={<FieldError formId={ID} name="recipient_name" state={state} />}>
          <Input maxLength={150} placeholder="Full name" defaultValue={v?.recipient_name ?? contactOf(choice)?.contact_person ?? undefined} {...fieldProps(ID, "recipient_name", state)} />
        </Field>
        <Field label="Their position">
          <Input name="recipient_position" maxLength={150} placeholder="e.g. HR Manager" defaultValue={v?.recipient_position ?? contactOf(choice)?.contact_position ?? undefined} />
        </Field>
        <div>
          <Button disabled={disabled}>Send request</Button>
        </div>
      </fieldset>
    </form>
  );
}
