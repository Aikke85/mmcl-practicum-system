"use client";

import { useActionState, useState } from "react";
import { Button, Field, Input, Select } from "@/components/ui/Form";
import { ErrorSummary, FieldError, fieldProps } from "@/components/ui/ErrorSummary";
import { EMPTY_FORM, type FormState } from "@/lib/form-state";

const OTHER = "__other";
const ID = "endorsement-form";

/**
 * Student endorsement request. "Company name" and "address" only appear for a company that is
 * not on the partner list, so the form never asks for something it doesn't need.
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
  companies: { id: string; name: string }[];
  preselect: string;
  source: string;
  disabled: boolean;
}) {
  const [state, formAction] = useActionState(action, EMPTY_FORM);
  const v = state.values;
  const [choice, setChoice] = useState(v?.choice ?? (companies.some((c) => c.id === preselect) ? preselect : ""));
  const other = choice === OTHER;
  return (
    <form id={ID} action={formAction} noValidate className="grid gap-4 md:grid-cols-2">
      <div className="md:col-span-2">
        <ErrorSummary state={state} formId={ID} />
      </div>
      <input type="hidden" name="source" value={source} />
      <input type="hidden" name="company_id" value={other ? "" : choice} />
      <div className="md:col-span-2">
        <Field label="Company" error={<FieldError formId={ID} name="choice" state={state} />}>
          {/* React resets a form after its action returns. A controlled select then shows its first option
              while `choice` (and the hidden company_id) keep the old company, so a refused request looked
              like "Choose a company" but sent the earlier one. As defaultValue, keyed on what came back,
              the select resets to the student's choice instead (student walkthrough finding 2). */}
          <Select
            key={v?.choice ?? ""}
            {...fieldProps(ID, "choice", state)}
            defaultValue={choice}
            onChange={(e) => setChoice(e.target.value)}
          >
            <option value="" disabled>
              Choose a company
            </option>
            {companies.map((c) => (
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
          <Field label="Company address" error={<FieldError formId={ID} name="company_address" state={state} />}>
            <Input maxLength={300} defaultValue={v?.company_address} {...fieldProps(ID, "company_address", state)} />
          </Field>
        </>
      )}
      <Field label="Address the letter to" error={<FieldError formId={ID} name="recipient_name" state={state} />}>
        <Input maxLength={150} placeholder="Full name" defaultValue={v?.recipient_name} {...fieldProps(ID, "recipient_name", state)} />
      </Field>
      <Field label="Their position">
        <Input name="recipient_position" maxLength={150} placeholder="e.g. HR Manager" defaultValue={v?.recipient_position} />
      </Field>
      <div>
        <Button disabled={disabled}>Send request</Button>
      </div>
    </form>
  );
}
