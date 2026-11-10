import { Card } from "@/components/ui/Card";
import { Pill } from "@/components/ui/Pill";
import { Button, Empty, Field, Flash, Input, Select, Table, Td, Textarea } from "@/components/ui/Form";
import { listCompanies, listPrograms, listProfiles } from "@/lib/db";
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
  const [people, programs, companies] = await Promise.all([listProfiles(roleFilter ? { role: roleFilter } : {}), listPrograms(), listCompanies()]);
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
          <form action={createAccount} className="grid gap-3 sm:grid-cols-2">
            <Field label="Role">
              <Select name="role" defaultValue="student">
                {creatable.map((r) => (
                  <option key={r} value={r}>
                    {ROLE_LABEL[r]}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Full name">
              <Input name="full_name" required maxLength={150} />
            </Field>
            <Field label="Email (login)">
              <Input type="email" name="email" required maxLength={200} />
            </Field>
            <Field label="Temporary password" hint="At least 8 characters.">
              <Input name="password" required minLength={8} maxLength={72} />
            </Field>
            <Field label="Program" hint="Students, advisers and coordinators.">
              {programSelect}
            </Field>
            <Field label="Company" hint="Company supervisors only.">
              <Select name="company_id" defaultValue="">
                <option value="">None</option>
                {companies.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Student number" hint="Students only (required).">
              <Input name="student_no" maxLength={40} />
            </Field>
            <Field label="Section / year level">
              <div className="flex gap-2">
                <Input aria-label="Section" name="section" maxLength={40} placeholder="Section" />
                <Input aria-label="Year level" type="number" name="year_level" min={1} max={6} placeholder="Year" className="w-20" />
              </div>
            </Field>
            <Field label="Position" hint="Company supervisors only.">
              <Input name="position" maxLength={100} />
            </Field>
            <Field label="Maximum advisees" hint="Advisers only. Default 5 (2016 IRR, unconfirmed).">
              <Input type="number" name="max_load" min={1} max={50} placeholder="5" />
            </Field>
            <div>
              <Button>Create account</Button>
            </div>
          </form>
        </Card>

        <Card title="Import students">
          <form action={importStudents} className="space-y-3">
            <Field label="One student per line: full name, email, student number, section">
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
