import { Card } from "@/components/ui/Card";
import { AccountForm } from "@/components/practicum/AccountForm";
import { Pill } from "@/components/ui/Pill";
import { KeepDraft } from "@/components/ui/KeepDraft";
import { Button, Empty, Field, Flash, Input, Select, Table, Td, Textarea } from "@/components/ui/Form";
import { listCompanies, listPrograms, listProfiles, listSections } from "@/lib/db";
import { getCurrentTerm } from "@/lib/practicum";
import { requireStaff } from "@/lib/auth";
import { ROLE_LABEL } from "@/lib/constants";
import type { PageProps } from "@/lib/flash";
import { createAccount, importStudents, resetPassword, setAccountActive } from "@/app/coordinator/actions";
import type { Role } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function AccountsPage(props: PageProps) {
  const searchParams = await props.searchParams;
  const me = await requireStaff();
  const isAdmin = me.role === "admin";
  const roleFilter = (searchParams?.role ?? "") as Role | "";
  const [people, programs, companies, term] = await Promise.all([listProfiles(roleFilter ? { role: roleFilter } : {}), listPrograms(), listCompanies(), getCurrentTerm()]);
  const sections = term?.is_current ? await listSections({ termId: term.id, programIds: isAdmin ? null : [me.program_id ?? ""] }) : [];
  const programCode = new Map(programs.map((p) => [p.id, p.code]));
  const companyName = new Map(companies.map((c) => [c.id, c.name]));
  const creatable: Role[] = isAdmin ? ["student", "faculty", "coordinator", "hte", "ospge", "admin"] : ["student", "faculty", "hte"];
  const visible = people.filter((p) => isAdmin || p.role === "hte" || p.role === "admin" || p.role === "ospge" || p.role === "coordinator" || p.program_id === me.program_id);
  const manageable = (role: Role, programId: string | null) => isAdmin || role === "hte" || ((role === "student" || role === "faculty") && programId === me.program_id);

  const programSelect = isAdmin ? (
    <Select name="program_id" defaultValue="">
      <option value="">Choose a program</option>
      {programs.map((p) => (
        <option key={p.id} value={p.id}>
          {p.code} · {p.name}
        </option>
      ))}
    </Select>
  ) : (
    <Input value={programCode.get(me.program_id ?? "") ?? "Your program"} disabled />
  );

  return (
    <>
      <Flash searchParams={searchParams} />
      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="Create an account">
          <AccountForm
            action={createAccount}
            roles={creatable}
            programs={programs.map((p) => ({ id: p.id, label: `${p.code} · ${p.name}` }))}
            companies={companies.map((c) => ({ id: c.id, label: c.name }))}
            sections={sections.map((s) => ({ id: s.id, label: isAdmin ? `${programCode.get(s.program_id) ?? "?"} · ${s.name}` : s.name }))}
            fixedProgram={isAdmin ? null : (programCode.get(me.program_id ?? "") ?? "Your program")}
          />
        </Card>

        <Card title="Import students">
          <form action={importStudents} className="space-y-3">
            <KeepDraft id="import" />
            <Field label="One student per line: full name, email, student number, section" hint="The section is optional and must already exist on the Sections page for this term.">
              <Textarea name="rows" rows={6} required placeholder={"Juan Dela Cruz, juan@example.com, 2022-100001, BSIT-4A"} />
            </Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Program">{programSelect}</Field>
              <Field label="Temporary password for all">
                <Input name="password" required minLength={8} maxLength={72} />
              </Field>
            </div>
            <Button>Import</Button>
          </form>
        </Card>
      </div>

      <Card title={`Accounts (${visible.length})`}>
        <form method="get" className="mb-3 flex gap-2">
          <Select aria-label="Role filter" name="role" defaultValue={roleFilter} className="max-w-xs">
            <option value="">All roles</option>
            {(Object.keys(ROLE_LABEL) as Role[]).map((r) => (
              <option key={r} value={r}>
                {ROLE_LABEL[r]}
              </option>
            ))}
          </Select>
          <Button variant="secondary">Filter</Button>
        </form>
        {visible.length === 0 ? (
          <Empty>No accounts match this filter.</Empty>
        ) : (
        <Table head={["Name", "Role", "Email", "Program / company", "Status", "Actions"]}>
          {visible.map((p) => (
            <tr key={p.id}>
              <Td className="font-medium text-ink">
                {p.full_name}
                {p.student_no && <span className="block text-[11px] font-normal text-muted-light">{p.student_no}</span>}
              </Td>
              <Td>{ROLE_LABEL[p.role] ?? p.role}</Td>
              <Td>{p.email}</Td>
              <Td>{p.role === "hte" ? companyName.get(p.company_id ?? "") ?? "—" : programCode.get(p.program_id ?? "") ?? "—"}</Td>
              <Td>{p.active ? <Pill tone="green">Active</Pill> : <Pill>Inactive</Pill>}</Td>
              <Td>
                {p.id !== me.id && manageable(p.role, p.program_id) && (
                  <div className="flex flex-wrap items-center gap-2">
                    <form action={setAccountActive}>
                      <input type="hidden" name="id" value={p.id} />
                      <input type="hidden" name="active" value={p.active ? "0" : "1"} />
                      <Button
                        variant={p.active ? "danger" : "secondary"}
                        pendingText={p.active ? "Deactivating…" : "Reactivating…"}
                        confirm={p.active ? `Deactivate ${p.full_name}? They will not be able to sign in until the account is reactivated.` : undefined}
                      >
                        {p.active ? "Deactivate" : "Reactivate"}
                      </Button>
                    </form>
                    <details>
                      <summary className="cursor-pointer text-xs font-semibold text-info">Reset password</summary>
                      <form action={resetPassword} className="mt-2 flex gap-2">
                        <input type="hidden" name="id" value={p.id} />
                        <Input aria-label="New password" name="password" placeholder="New password" minLength={8} maxLength={72} required className="w-40" />
                        <Button variant="secondary">Set</Button>
                      </form>
                    </details>
                  </div>
                )}
              </Td>
            </tr>
          ))}
        </Table>
        )}
      </Card>
    </>
  );
}
