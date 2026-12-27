"use client";

import { useActionState } from "react";
import { Button, Field, Input, Select, Table, Td } from "@/components/ui/Form";
import { Pill } from "@/components/ui/Pill";
import { previewStudentList, saveStudentList, type ListState } from "@/app/coordinator/actions";

type Term = { id: string; name: string; is_current: boolean };

const VERDICT: Record<string, { label: string; tone: "green" | "blue" | "amber" | "red" | undefined }> = {
  new: { label: "New", tone: "green" },
  updated: { label: "Updated", tone: "blue" },
  unchanged: { label: "No change", tone: undefined },
  duplicate: { label: "Duplicate", tone: "amber" },
  invalid: { label: "Error", tone: "red" },
};

/** Upload, preview (nothing saved), then save. Saving checks every row again on the server. */
export function StudentListUpload({ terms }: { terms: Term[] }) {
  const [preview, previewAction, previewing] = useActionState<ListState, FormData>(previewStudentList, {});
  const [saved, saveAction, saving] = useActionState<ListState, FormData>(saveStudentList, {});
  const current = terms.find((t) => t.is_current) ?? terms[0];
  const toSave = (preview.counts?.new ?? 0) + (preview.counts?.updated ?? 0);

  return (
    <div className="space-y-4">
      <form action={previewAction} className="grid gap-3 sm:grid-cols-[1fr_220px_auto] sm:items-end">
        <Field label="CSV file" hint="Use the template's columns. Up to 500 students, 1 MB.">
          <Input type="file" name="file" accept=".csv,text/csv" required />
        </Field>
        <Field label="Term">
          <Select name="term_id" defaultValue={current?.id}>
            {terms.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
                {t.is_current ? " (current)" : ""}
              </option>
            ))}
          </Select>
        </Field>
        <Button pendingText="Checking…">{previewing ? "Checking…" : "Preview"}</Button>
      </form>

      {preview.error && (
        <p role="alert" className="text-sm text-brand">
          {preview.error}
        </p>
      )}
      {saved.error && (
        <p role="alert" className="text-sm text-brand">
          {saved.error}
        </p>
      )}
      {saved.saved && (
        <p role="status" className="rounded-md border border-border bg-surface p-3 text-sm text-ink">
          {saved.saved}
        </p>
      )}

      {preview.rows && !saved.saved && (
        <>
          <p className="text-sm text-ink">
            Preview of {preview.fileName || "the file"}: <strong>{preview.counts?.new ?? 0} new</strong>, <strong>{preview.counts?.updated ?? 0} updated</strong>,{" "}
            {preview.counts?.unchanged ?? 0} no change, {preview.counts?.duplicate ?? 0} duplicate, {preview.counts?.invalid ?? 0} with errors. Nothing is saved yet, and saving never removes anyone.
          </p>
          <Table head={["Line", "Result", "Student number", "Name", "Email", "Reason"]} label="Preview">
            {preview.rows.map((r) => (
              <tr key={r.line}>
                <Td>{r.line}</Td>
                <Td>
                  <Pill tone={VERDICT[r.verdict].tone}>{VERDICT[r.verdict].label}</Pill>
                </Td>
                <Td>{r.row.student_number}</Td>
                <Td>{r.name}</Td>
                <Td>{r.row.school_email}</Td>
                <Td>{r.reason}</Td>
              </tr>
            ))}
          </Table>
          <form action={saveAction}>
            <input type="hidden" name="csv" value={preview.csv ?? ""} />
            <input type="hidden" name="term_id" value={preview.termId ?? ""} />
            <input type="hidden" name="file_name" value={preview.fileName ?? ""} />
            <Button pendingText="Saving…" disabled={!toSave || saving}>
              {toSave ? `Save ${toSave} student${toSave === 1 ? "" : "s"}` : "Nothing to save"}
            </Button>
          </form>
        </>
      )}
    </div>
  );
}
