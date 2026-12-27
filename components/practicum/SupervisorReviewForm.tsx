"use client";

import { useActionState } from "react";
import { Button, Input, Select } from "@/components/ui/Form";
import { ErrorSummary, FieldError, fieldProps } from "@/components/ui/ErrorSummary";
import { EMPTY_FORM, type FormState } from "@/lib/form-state";

/**
 * The company supervisor's Approve / Reject for one day or one journal. A rejection needs a
 * reason (C1); the server checks it and answers next to the reason field, keeping what was typed.
 */
export function SupervisorReviewForm({
  action,
  kind,
  placementId,
  recordId,
  attendance,
}: {
  action: (state: FormState, form: FormData) => Promise<FormState>;
  kind: "dtr" | "journal";
  placementId: string;
  recordId: string;
  /** Days only: the current attendance mark. */
  attendance?: string | null;
}) {
  const [state, formAction] = useActionState(action, EMPTY_FORM);
  const id = `${kind}-review-${recordId}`;
  return (
    <form id={id} action={formAction} noValidate className="mt-2">
      <ErrorSummary state={state} formId={id} />
      <input type="hidden" name="placement_id" value={placementId} />
      <input type="hidden" name={kind === "dtr" ? "dtr_id" : "journal_id"} value={recordId} />
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
        {kind === "dtr" && (
          <Select aria-label="Attendance" name="attendance" defaultValue={state.values?.attendance ?? attendance ?? "present"} className="sm:max-w-[130px]">
            <option value="present">Present</option>
            <option value="late">Late</option>
          </Select>
        )}
        <div className="min-w-0 flex-1">
          <FieldError formId={id} name="reason" state={state} />
          <Input
            aria-label="Reason (needed to reject)"
            placeholder="Reason (needed to reject)"
            maxLength={kind === "dtr" ? 300 : 500}
            defaultValue={state.values?.reason}
            {...fieldProps(id, "reason", state)}
          />
        </div>
        <div className="flex gap-2">
          <Button name="decision" value="approved" variant="success">
            Approve
          </Button>
          <Button name="decision" value="rejected" variant="danger">
            Reject
          </Button>
        </div>
      </div>
    </form>
  );
}
