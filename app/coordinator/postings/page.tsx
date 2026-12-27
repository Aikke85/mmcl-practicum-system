import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { Pill } from "@/components/ui/Pill";
import { Button, Empty, Field, Flash, Input, Select, Table, Td, Textarea } from "@/components/ui/Form";
import { KeepDraft } from "@/components/ui/KeepDraft";
import { SkillTags } from "@/components/practicum/CompanyTable";
import { listCompanies, listPostings, listPrograms } from "@/lib/db";
import { requireCompanyStaff } from "@/lib/auth";
import { CLUSTERS, MOA_LABEL, OJT_TYPE_LABEL, POSTING_STATUS } from "@/lib/constants";
import { formatDate, type PageProps } from "@/lib/flash";
import { savePosting } from "@/app/companies-actions";
import { closedByDate } from "@/lib/company-rules";
import { todayManila } from "@/lib/time";
import type { Company, Posting, Profile, Program } from "@/lib/types";

export const dynamic = "force-dynamic";

function PostingForm({ posting, companies, programs, me }: { posting?: Posting; companies: Company[]; programs: Program[]; me: Profile }) {
  const req = posting?.competency_requirements ?? {};
  return (
    <form action={savePosting} className="space-y-4">
      <KeepDraft id={posting ? `posting-${posting.id}` : "posting-new"} selects />
      {posting && <input type="hidden" name="id" value={posting.id} />}
      <div className="grid gap-3 md:grid-cols-3">
        <Field label="Company">
          <Select name="hte_id" required defaultValue={posting?.company_id ?? ""}>
            <option value="" disabled>
              Choose a company
            </option>
            {companies.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
                {c.moa_status !== "active" ? ` (${MOA_LABEL[c.moa_status]})` : ""}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Position / title">
          <Input name="title" required maxLength={150} defaultValue={posting?.title} placeholder="e.g. Web Development Intern" />
        </Field>
        {me.role !== "coordinator" ? (
          <Field label="Program">
            <Select name="program_id" defaultValue={posting?.program_id ?? ""}>
              <option value="">All programs</option>
              {programs.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.code}
                </option>
              ))}
            </Select>
          </Field>
        ) : (
          <Field label="Program" hint="Postings you create are shown to students of your program.">
            <Input disabled value={programs.find((p) => p.id === me.program_id)?.code ?? "Your program"} />
          </Field>
        )}
        <Field label="OJT type">
          <Select name="ojt_type" defaultValue={posting?.ojt_type ?? ""}>
            <option value="">Not specified</option>
            {Object.entries(OJT_TYPE_LABEL).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Slots">
          <Input type="number" name="slots" min={0} defaultValue={posting?.slots ?? ""} />
        </Field>
        <Field label="Allowance" hint={'Optional, as the company states it, e.g. "₱500 a day" or "None".'}>
          <Input name="allowance" defaultValue={posting?.allowance ?? ""} maxLength={200} />
        </Field>
        <div className="grid grid-cols-2 gap-2">
          <Field label="Status">
            <Select name="status" defaultValue={posting?.status ?? "open"}>
              <option value="open">Open</option>
              <option value="closed">Closed</option>
            </Select>
          </Field>
          <Field label="Closes on">
            <Input type="date" name="closes_on" defaultValue={posting?.closes_on ?? ""} />
          </Field>
        </div>
      </div>
      <Field label="Skill tags" hint="Comma-separated, e.g. React, SQL, Customer support">
        <Input name="skill_tags" defaultValue={posting?.skill_tags.join(", ") ?? ""} maxLength={600} />
      </Field>
      <Field label="Description">
        <Textarea name="description" defaultValue={posting?.description ?? ""} maxLength={3000} />
      </Field>
      <div>
        <p className="text-xs font-medium text-ink">Competency requirements for the skill match (minimum level 1 to 5; leave all blank to use the company&apos;s)</p>
        <div className="mt-1 grid grid-cols-2 gap-2 md:grid-cols-6">
          {CLUSTERS.map((c) => (
            <Field key={c.key} label={c.label}>
              <Input type="number" name={`req_${c.key}`} min={0} max={5} step={0.5} defaultValue={req[c.key] ?? ""} />
            </Field>
          ))}
        </div>
      </div>
      <Button>{posting ? "Save posting" : "Publish posting"}</Button>
    </form>
  );
}

export default async function CoordinatorPostingsPage(props: PageProps) {
  const searchParams = await props.searchParams;
  const me = await requireCompanyStaff();
  // Admins and OSPGE staff work across every program; coordinators only their own.
  const wide = me.role !== "coordinator";
  const [postings, companies, programs] = await Promise.all([listPostings(), listCompanies(), listPrograms()]);
  const visible = wide ? postings : postings.filter((p) => p.program_id === null || p.program_id === me.program_id);
  const companyName = new Map(companies.map((c) => [c.id, c.name]));
  const programCode = new Map(programs.map((p) => [p.id, p.code]));
  const today = todayManila();

  return (
    <>
      <Flash searchParams={searchParams} />
      <Card title="Internship postings">
        <p className="mb-4 text-xs text-muted-light">
          Students see open postings on their Companies page, but only for companies with an active Memorandum of Agreement. Postings for every program are managed by the
          OSPGE (the administrator can too).
        </p>
        {visible.length === 0 ? (
          <Empty>No postings yet.</Empty>
        ) : (
          <Table head={["Posting", "Company", "Program", "Slots", "Status", ""]}>
            {visible.map((p) => {
              // O5 (OSPGE walk 2026-12-10): past its closing date, students no longer see an open posting.
              const pastDate = p.status === "open" && closedByDate(p.closes_on, today);
              const [label, tone] = pastDate ? (["Closed: date passed", "neutral"] as const) : POSTING_STATUS[p.status];
              const editable = wide || p.program_id === me.program_id;
              return (
                <tr key={p.id}>
                  <Td>
                    <p className="font-medium text-ink">{p.title}</p>
                    <p className="text-[11px] text-muted-light">
                      {p.ojt_type ? OJT_TYPE_LABEL[p.ojt_type] : "OJT type not set"}
                      {p.closes_on ? ` · closes ${formatDate(p.closes_on)}` : ""}
                      {p.allowance ? ` · allowance: ${p.allowance}` : ""}
                    </p>
                    <SkillTags tags={p.skill_tags} />
                  </Td>
                  <Td>{companyName.get(p.company_id) ?? "—"}</Td>
                  <Td>{p.program_id ? programCode.get(p.program_id) ?? "—" : "All"}</Td>
                  <Td>{p.slots ?? "—"}</Td>
                  <Td>
                    <Pill tone={tone}>{label}</Pill>
                  </Td>
                  <Td>
                    {editable && (
                      <details>
                        <summary className="cursor-pointer text-xs font-semibold text-action">Edit</summary>
                        <div className="mt-3 w-full rounded-xl border border-border bg-white p-4 text-left sm:w-[min(80vw,900px)]">
                          <PostingForm posting={p} companies={companies} programs={programs} me={me} />
                        </div>
                      </details>
                    )}
                  </Td>
                </tr>
              );
            })}
          </Table>
        )}
      </Card>
      <Card title="New posting">
        {companies.length === 0 ? (
          <Empty>
            Add a company on <Link href="/coordinator/companies" className="font-medium text-action hover:underline">Companies</Link> first.
          </Empty>
        ) : (
          <PostingForm companies={companies} programs={programs} me={me} />
        )}
      </Card>
    </>
  );
}
