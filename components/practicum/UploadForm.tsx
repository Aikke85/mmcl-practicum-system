"use client";

import { useActionState } from "react";
import { Button, Input } from "@/components/ui/Form";
import { ErrorSummary, FieldError } from "@/components/ui/ErrorSummary";
import { FilePick } from "@/components/practicum/FilePick";
import { EMPTY_FORM, type FormState } from "@/lib/form-state";

/**
 * Upload (or re-upload) one document. The server checks the file's real type and size; a problem
 * shows next to the file picker and the note is kept. A browser never keeps a chosen file after
 * a page round trip, so the message asks to choose it again.
 */
export function UploadForm({ action, requirementId, again }: { action: (state: FormState, form: FormData) => Promise<FormState>; requirementId: string; again: boolean }) {
  const [state, formAction] = useActionState(action, EMPTY_FORM);
  const id = `upload-${requirementId}`;
  return (
    <form id={id} action={formAction} noValidate className="mt-3">
      <ErrorSummary state={state} formId={id} />
      <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,14rem)_auto] sm:items-center">
        <input type="hidden" name="requirement_id" value={requirementId} />
        <div>
          <FieldError formId={id} name="file" state={state} />
          <FilePick id={`${id}-file`} accept=".pdf,.jpg,.jpeg,.png,.doc,.docx" invalid={Boolean(state.errors?.file)} describedBy={state.errors?.file ? `${id}-file-error` : undefined} />
        </div>
        <Input aria-label="Note for the reviewer (optional)" name="note" placeholder="Note (optional)" maxLength={300} defaultValue={state.values?.note} />
        <Button pendingText="Uploading…">{again ? "Re-upload" : "Upload"}</Button>
      </div>
    </form>
  );
}
