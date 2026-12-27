"use client";

import { useActionState, useState } from "react";
import { Button, Field, Input, Table, Td } from "@/components/ui/Form";
import { Pill } from "@/components/ui/Pill";
import { previewCompanyList, saveCompanyList, type CompanyListState } from "@/app/companies-actions";

const VERDICT: Record<string, { label: string; tone: "green" | "blue" | "amber" | "red" | undefined }> = {
  new: { label: "New", tone: "green" },
  updated: { label: "Updated", tone: "blue" },
  unchanged: { label: "No change", tone: undefined },
  not_internship: { label: "Not for internships", tone: undefined },
  duplicate: { label: "Duplicate", tone: "amber" },
  invalid: { label: "Error", tone: "red" },
};

/** Upload, preview (nothing saved), then save. Saving checks every row again on the server. */
export function CompanyListUpload() {
  const [preview, previewAction, previewing] = useActionState<CompanyListState, FormData>(previewCompanyList, {});
  const [saved, saveAction, saving] = useActionState<CompanyListState, FormData>(saveCompanyList, {});
  const [dismissedSave, setDismissedSave] = useState(false);
  const showSaved = !dismissedSave;
  const counts = preview.counts;
  const toSave = (counts?.new ?? 0) + (counts?.updated ?? 0);

  return (
    <div className="space-y-4">
      <form action={previewAction} onSubmit={() => setDismissedSave(true)} className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
        <Field label="CSV file" hint="Use the template's columns. Up to 500 companies, 1 MB.">
          <Input type="file" name="file" accept=".csv,text/csv" required />
        </Field>
        <Button pendingText="Checking…">{previewing ? "Checking…" : "Preview"}</Button>
      </form>

      {(preview.error || (showSaved && saved.error)) && (
        <p role="alert" className="text-sm text-brand">
          {preview.error ?? (showSaved ? saved.error : null)}
        </p>
      )}
      {showSaved && saved.saved && (
        <p role="status" className="rounded-md border border-border bg-surface p-3 text-sm text-ink">
          {saved.saved}
        </p>
      )}

      {preview.rows && counts && !(showSaved && saved.saved) && (
        <>
          <p className="text-sm text-ink">
            Preview of {preview.fileName || "the file"}: <strong>{counts.new} new</strong>, <strong>{counts.updated} updated</strong>, {counts.unchanged} no change, {counts.not_internship} not for
            internships, {counts.duplicate} duplicate, {counts.invalid} with errors. Nothing is saved yet, and saving never removes a company.
          </p>
          <form action={saveAction} onSubmit={() => setDismissedSave(false)}>
            <input type="hidden" name="csv" value={preview.csv ?? ""} />
            <input type="hidden" name="file_name" value={preview.fileName ?? ""} />
            <Button pendingText="Saving…" disabled={!toSave || saving}>
              {toSave ? `Save ${toSave} ${toSave === 1 ? "company" : "companies"}` : "Nothing to save"}
            </Button>
          </form>
          <Table head={["Line", "Result", "Company", "Engagement", "Agreement expiry", "Reason"]} label="Preview">
            {preview.rows.map((r) => (
              <tr key={r.line}>
                <Td>{r.line}</Td>
                <Td>
                  <Pill tone={VERDICT[r.verdict].tone}>{VERDICT[r.verdict].label}</Pill>
                </Td>
                <Td className="font-medium text-ink">{r.name}</Td>
                <Td>{r.nature}</Td>
                <Td>{r.expiry}</Td>
                <Td>{r.reason}</Td>
              </tr>
            ))}
          </Table>
        </>
      )}
    </div>
  );
}
