"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Button, Field, Input, Textarea } from "@/components/ui/Form";
import { ErrorSummary, FieldError, fieldProps } from "@/components/ui/ErrorSummary";
import { EMPTY_FORM, type FormState } from "@/lib/form-state";
import { BUTTON, BUTTON_BASE } from "@/components/ui/button-styles";

const ID = "journal-form";

/** Student's weekly journal. Server-checked; problems show next to the field, the text is kept. */
export function JournalForm({
  action,
  today,
  weekDefault,
  fixing,
  placed,
}: {
  action: (state: FormState, form: FormData) => Promise<FormState>;
  today: string;
  weekDefault: string;
  fixing: { id: string; week_date: string; content: string } | null;
  placed: boolean;
}) {
  const [state, formAction] = useActionState(action, EMPTY_FORM);
  const v = state.values;
  return (
    <form id={ID} action={formAction} noValidate className="space-y-3" key={fixing?.id ?? "new"}>
      <ErrorSummary state={state} formId={ID} />
      <Field label="Week starting (Monday)" error={<FieldError formId={ID} name="week_date" state={state} />}>
        <Input type="date" max={today} defaultValue={v?.week_date ?? fixing?.week_date ?? weekDefault} {...fieldProps(ID, "week_date", state)} />
      </Field>
      <Field label="What you did" hint="Day by day, at least a few sentences." error={<FieldError formId={ID} name="content" state={state} />}>
        <Textarea rows={5} maxLength={8000} placeholder={"Mon: ...\nTue: ..."} defaultValue={v?.content ?? fixing?.content} {...fieldProps(ID, "content", state)} />
      </Field>
      <div className="flex flex-wrap items-center gap-4">
        <Button disabled={!placed}>{fixing ? "Send again" : "Submit journal"}</Button>
        {fixing && (
          // Cancel stops the change: red, like every Cancel (aike, 2026-12-13).
          <Link href="/student/reports" className={`${BUTTON_BASE} ${BUTTON.danger}`}>
            Cancel
          </Link>
        )}
      </div>
      {!placed && <p className="text-xs text-muted">You can submit journals once you are placed with a company.</p>}
    </form>
  );
}
