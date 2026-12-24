"use client";

import { createContext, useContext, type ReactNode } from "react";
import { saveMoa } from "@/app/companies-actions";
import { Button, Field, Input, Select, Textarea } from "@/components/ui/Form";
import { KeepDraft } from "@/components/ui/KeepDraft";
import { LazyDetails } from "@/components/ui/LazyDetails";
import type { Moa } from "@/lib/types";

type Option = { id: string; name: string };
const Companies = createContext<Option[]>([]);

/** The company choices, sent to the page once and shared by every MOA form on it. */
export function MoaCompanies({ companies, children }: { companies: Option[]; children: ReactNode }) {
  return <Companies.Provider value={companies}>{children}</Companies.Provider>;
}

export function MoaForm({ moa, back }: { moa?: Moa; back?: string }) {
  const companies = useContext(Companies);
  return (
    <form action={saveMoa} className="grid gap-3 md:grid-cols-3">
      <KeepDraft id={moa ? `moa-${moa.id}` : "moa-new"} selects />
      {moa && <input type="hidden" name="id" value={moa.id} />}
      {back && <input type="hidden" name="back" value={back} />}
      <Field label="Company">
        <Select name="hte_id" required defaultValue={moa?.company_id ?? ""}>
          <option value="" disabled>
            Choose a company
          </option>
          {companies.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Status">
        <Select name="status" defaultValue={moa?.status ?? "pending"}>
          <option value="pending">Pending</option>
          <option value="active">Active</option>
          <option value="expired">Expired</option>
        </Select>
      </Field>
      <Field label="Document reference or link" hint="Reference number or a link to the signed copy">
        <Input name="document_url" defaultValue={moa?.document_url ?? ""} maxLength={500} />
      </Field>
      <Field label="Date signed">
        <Input type="date" name="date_signed" defaultValue={moa?.date_signed ?? ""} />
      </Field>
      <Field label="Expiry date" hint="Leave empty if the agreement lasts until it is terminated.">
        <Input type="date" name="expiry_date" defaultValue={moa?.expiry_date ?? ""} />
      </Field>
      <Field label="Notes">
        <Textarea name="notes" rows={1} defaultValue={moa?.notes ?? ""} maxLength={1000} />
      </Field>
      <div>
        <Button>{moa ? "Save Memorandum of Agreement" : "Add Memorandum of Agreement"}</Button>
      </div>
    </form>
  );
}

/** One MOA's notes and edit form, opened from its row in the list. */
export function MoaEdit({ moa, back }: { moa: Moa; back: string }) {
  return (
    <LazyDetails summary="Edit / renew" panelClass="sm:w-[min(80vw,820px)]">
      {() => (
        <>
          {moa.notes && <p className="mb-3 text-xs text-muted">Notes: {moa.notes}</p>}
          <MoaForm moa={moa} back={back} />
        </>
      )}
    </LazyDetails>
  );
}
