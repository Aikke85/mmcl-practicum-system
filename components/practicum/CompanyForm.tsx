import { Button, Field, Input, Select, Textarea } from "@/components/ui/Form";
import { CLUSTERS } from "@/lib/constants";
import { saveCompany } from "@/app/companies-actions";
import type { Company } from "@/lib/types";

export function CompanyForm({ company, back }: { company?: Company; back: string }) {
  const req = company?.competency_requirements ?? {};
  return (
    <form action={saveCompany} className="space-y-4">
      <input type="hidden" name="back" value={back} />
      {company && <input type="hidden" name="id" value={company.id} />}
      {company?.moa_id && <input type="hidden" name="moa_id" value={company.moa_id} />}
      <div className="grid gap-3 md:grid-cols-3">
        <Field label="Company name">
          <Input name="name" required defaultValue={company?.name} maxLength={200} />
        </Field>
        <Field label="Industry">
          <Input name="industry" defaultValue={company?.industry ?? ""} maxLength={120} />
        </Field>
        <Field label="Slots">
          <Input type="number" name="slots" min={0} defaultValue={company?.slots ?? ""} />
        </Field>
        <Field label="Address">
          <Input name="address" defaultValue={company?.address ?? ""} maxLength={300} />
        </Field>
        <Field label="City">
          <Input name="city" defaultValue={company?.city ?? ""} maxLength={120} />
        </Field>
        <div className="grid grid-cols-2 gap-2">
          <Field label="Latitude">
            <Input type="number" step="any" name="lat" defaultValue={company?.lat ?? ""} />
          </Field>
          <Field label="Longitude">
            <Input type="number" step="any" name="lng" defaultValue={company?.lng ?? ""} />
          </Field>
        </div>
        <Field label="Contact person">
          <Input name="contact_person" defaultValue={company?.contact_person ?? ""} maxLength={150} />
        </Field>
        <Field label="Contact position">
          <Input name="contact_position" defaultValue={company?.contact_position ?? ""} maxLength={150} />
        </Field>
        <Field label="Contact email">
          <Input type="email" name="contact_email" defaultValue={company?.contact_email ?? ""} maxLength={200} />
        </Field>
        <Field label="Contact number">
          <Input name="contact_number" defaultValue={company?.contact_number ?? ""} maxLength={40} />
        </Field>
        <Field label="MOA status">
          <Select name="moa_status" defaultValue={company?.moa_status ?? "none"}>
            <option value="active">Active</option>
            <option value="pending">Pending</option>
            <option value="expired">Expired</option>
            <option value="none">None</option>
          </Select>
        </Field>
        <Field label="MOA signed on">
          <Input type="date" name="moa_signed_on" defaultValue={company?.moa_signed_on ?? ""} />
        </Field>
        <Field label="MOA expires on">
          <Input type="date" name="moa_expires_on" defaultValue={company?.moa_expires_on ?? ""} />
        </Field>
      </div>
      <Field label="Required skills" hint="Comma-separated tags shown to students, e.g. Java, SQL, Networking">
        <Input name="skill_tags" defaultValue={company?.skill_tags.join(", ") ?? ""} maxLength={600} />
      </Field>
      <Field label="Description and training areas">
        <Textarea name="description" defaultValue={company?.description ?? ""} maxLength={2000} />
      </Field>
      <div>
        <p className="text-xs font-medium text-ink">Documented competency requirements (minimum level 1 to 5; blank = not required)</p>
        <div className="mt-1 grid grid-cols-2 gap-2 md:grid-cols-6">
          {CLUSTERS.map((c) => (
            <Field key={c.key} label={c.label}>
              <Input type="number" name={`req_${c.key}`} min={0} max={5} step={0.5} defaultValue={req[c.key] ?? ""} />
            </Field>
          ))}
        </div>
      </div>
      <Button>{company ? "Save changes" : "Add company"}</Button>
    </form>
  );
}
