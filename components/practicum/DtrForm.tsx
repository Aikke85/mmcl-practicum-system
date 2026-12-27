"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { Button, Field, Input } from "@/components/ui/Form";
import { ErrorSummary, FieldError, fieldProps } from "@/components/ui/ErrorSummary";
import { EMPTY_FORM, type FormState } from "@/lib/form-state";
import { BUTTON, BUTTON_BASE } from "@/components/ui/button-styles";

const ID = "dtr";

/**
 * Log a day (student). Times are the normal way; "Enter hours instead" is the exception and is
 * hidden until asked for. The server (addTimeRecord) checks everything and answers with a message
 * next to each field that needs fixing, keeping what was typed (GOV.UK validation pattern).
 */
export function DtrForm({
  action,
  today,
  editing,
  disabled,
}: {
  action: (state: FormState, form: FormData) => Promise<FormState>;
  today: string;
  editing: { id: string; date: string; time_in: string | null; time_out: string | null; hours: number } | null;
  disabled: boolean;
}) {
  const [state, formAction] = useActionState(action, EMPTY_FORM);
  const v = state.values;
  const [hoursMode, setHoursMode] = useState(Boolean(v ? v.hours && !v.time_in : editing && !editing.time_in));
  const value = (name: "date" | "time_in" | "time_out" | "hours", fallback: string | number | undefined) => (v ? (v[name] ?? "") : (fallback ?? ""));
  return (
    <form id={ID} action={formAction} noValidate className="grid gap-3 sm:grid-cols-3" key={editing?.id ?? "new"}>
      <div className="sm:col-span-3">
        <ErrorSummary state={state} formId={ID} />
      </div>
      <Field label="Date" error={<FieldError formId={ID} name="date" state={state} />}>
        <Input type="date" max={today} disabled={disabled} defaultValue={value("date", editing?.date ?? today)} {...fieldProps(ID, "date", state)} />
      </Field>
      {hoursMode ? (
        <div className="sm:col-span-2">
          <Field label="Hours worked" hint="Already without the 1-hour lunch break." error={<FieldError formId={ID} name="hours" state={state} />}>
            <Input type="number" min={0.5} max={24} step={0.5} disabled={disabled} defaultValue={value("hours", editing && !editing.time_in ? editing.hours : undefined)} {...fieldProps(ID, "hours", state)} />
          </Field>
        </div>
      ) : (
        <>
          <Field label="Time in" hint="1-hour lunch is taken off every day." error={<FieldError formId={ID} name="time_in" state={state} />}>
            <Input type="time" disabled={disabled} defaultValue={value("time_in", editing?.time_in?.slice(0, 5))} {...fieldProps(ID, "time_in", state)} />
          </Field>
          <Field label="Time out" error={<FieldError formId={ID} name="time_out" state={state} />}>
            <Input type="time" disabled={disabled} defaultValue={value("time_out", editing?.time_out?.slice(0, 5))} {...fieldProps(ID, "time_out", state)} />
          </Field>
        </>
      )}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 sm:col-span-3">
        <Button disabled={disabled}>{editing ? "Save and send for review" : "Save day"}</Button>
        <button type="button" disabled={disabled} onClick={() => setHoursMode((m) => !m)} className="inline-flex min-h-6 items-center text-xs font-semibold text-navy underline-offset-2 hover:underline disabled:cursor-not-allowed disabled:opacity-50 disabled:no-underline">
          {hoursMode ? "Use time in and out" : "Enter hours instead"}
        </button>
        {editing && (
          // Cancel stops the change: red, like every Cancel (aike, 2026-12-13).
          <Link href="/student/reports" className={`${BUTTON_BASE} ${BUTTON.danger}`}>
            Cancel
          </Link>
        )}
      </div>
    </form>
  );
}
