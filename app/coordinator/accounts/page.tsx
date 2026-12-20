import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { ActivationCodeButton } from "@/components/practicum/ActivationCodeButton";
import { AccountForm } from "@/components/practicum/AccountForm";
import { Pill } from "@/components/ui/Pill";
import { KeepDraft } from "@/components/ui/KeepDraft";
import { Button, Empty, Field, Flash, Input, Select, Table, Td, Textarea } from "@/components/ui/Form";
import { Pagination } from "@/components/ui/Pagination";
import { listHref, paginate, textMatches } from "@/lib/paging";
import { db, listCompanies, listPrograms, listProfiles, listSections } from "@/lib/db";
import { getCurrentTerm } from "@/lib/practicum";
import { requireStaff } from "@/lib/auth";
import { loginMode } from "@/lib/login-config";
import { ROLE_LABEL } from "@/lib/constants";
import type { PageProps } from "@/lib/flash";
import { changeProgram, createAccount, importStudents, resetPassword, setAccountActive, setEligibility } from "@/app/coordinator/actions";
import type { Role } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function AccountsPage(props: PageProps) {
  const searchParams = await props.searchParams;
  const me = await requireStaff();
  const isAdmin = me.role === "admin";
  const passwords = loginMode() !== "microsoft"; // test and demo accounts only
  const roleFilter = (searchParams?.role ?? "") as Role | "";
  const q = (searchParams?.q ?? "").trim();
  const [people, programs, companies, term] = await Promise.all([listProfiles(roleFilter ? { role: roleFilter } : {}), listPrograms(), listCompanies(), getCurrentTerm()]);
  const sections = term?.is_current ? await listSections({ termId: term.id, programIds: isAdmin ? null : [me.program_id ?? ""] }) : [];
  const programCode = new Map(programs.map((p) => [p.id, p.code]));
  const companyName = new Map(companies.map((c) => [c.id, c.name]));
  const creatable: Role[] = isAdmin ? ["student", "faculty", "coordinator", "hte", "ospge", "admin"] : ["student", "faculty", "hte"];
  const visible = people.filter((p) => isAdmin || p.role === "hte" || p.role === "admin" || p.role === "ospge" || p.role === "coordinator" || p.program_id === me.program_id);
  const where = (p: (typeof people)[number]) => (p.role === "hte" ? companyName.get(p.company_id ?? "") : programCode.get(p.program_id ?? "")) ?? null;
  const paged = paginate(visible.filter((p) => textMatches(q, [p.full_name, p.email, p.student_no, where(p)])), searchParams?.page);
  // Saving a row comes back to the same page, search and role.
  const back = listHref("/coordinator/accounts", { role: roleFilter, q, page: paged.page });
  // Who has signed in at least once (Microsoft linked or supervisor activated), and this term's practicum list.
  const ids = paged.rows.map((p) => p.id);
  const studentIds = paged.rows.map((p) => p.student_id).filter((x): x is string => Boolean(x));
  const [{ data: logins }, { data: listed }] = await Promise.all([
    ids.length ? db().from("users").select("user_id, auth_user_id").in("user_id", ids) : Promise.resolve({ data: [] as { user_id: string; auth_user_id: string | null }[] }),
    term?.is_current && studentIds.length ? db().from("student_term").select("student_id, removed_at").eq("term_id", term.id).in("student_id", studentIds) : Promise.resolve({ data: [] as { student_id: string; removed_at: string | null }[] }),
  ]);
  const signedIn = new Set((logins ?? []).filter((l) => l.auth_user_id).map((l) => l.user_id));
  const onList = new Set((listed ?? []).filter((l) => !l.removed_at).map((l) => l.student_id));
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
            passwords={passwords}
            roles={creatable}
            programs={programs.map((p) => ({ id: p.id, label: `${p.code} · ${p.name}` }))}
            companies={companies.map((c) => ({ id: c.id, label: c.name }))}
            sections={sections.map((s) => ({ id: s.id, label: isAdmin ? `${programCode.get(s.program_id) ?? "?"} · ${s.name}` : s.name }))}
            fixedProgram={isAdmin ? null : (programCode.get(me.program_id ?? "") ?? "Your program")}
          />
        </Card>

        <Card title="Practicum list and requests">
          <div className="mb-4 flex flex-wrap gap-2 text-sm">
            <Link href="/coordinator/accounts/upload" className="rounded-md bg-action px-3 py-2 font-semibold text-white hover:bg-action-hover">
              Upload the practicum list (CSV)
            </Link>
            <Link href="/coordinator/access" className="rounded-md border border-border px-3 py-2 font-semibold text-action hover:bg-surface">
              Access requests and corrections
            </Link>
          </div>
          <p className="mb-3 text-xs text-muted">Quick import (older): pasted lines, no preview.</p>
          <form action={importStudents} className="space-y-3">
            <KeepDraft id="import" />
            <Field label="One student per line: full name, email, student number, section" hint="The section is optional and must already exist on the Sections page for this term.">
              <Textarea name="rows" rows={6} required placeholder={"Juan Dela Cruz, juan@example.com, 2022-100001, BSIT-4A"} />
            </Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Program">{programSelect}</Field>
              {passwords && (
                <Field label="Temporary password for all (optional)" hint="Leave empty: students sign in with Microsoft.">
                  <Input name="password" minLength={8} maxLength={72} />
                </Field>
              )}
            </div>
            <Button>Import</Button>
          </form>
        </Card>
      </div>

      <Card title={`Accounts (${paged.total})`}>
        <form method="get" role="search" className="mb-3 flex flex-wrap gap-2">
          <Input type="search" aria-label="Search accounts" name="q" defaultValue={q} placeholder="Search name, email, student number, program or company" maxLength={200} className="max-w-sm" />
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
        {paged.total === 0 ? (
          <Empty>{q ? `No account matches "${q}".` : "No accounts match this filter."}</Empty>
        ) : (
        <Table head={["Name", "Role", "Email", "Program / company", "Status", "Signed in", "Actions"]}>
          {paged.rows.map((p) => (
            <tr key={p.id}>
              <Td className="font-medium text-ink">
                {p.full_name}
                {p.student_no && <span className="block text-[11px] font-normal text-muted-light">{p.student_no}</span>}
              </Td>
              <Td>{ROLE_LABEL[p.role] ?? p.role}</Td>
              <Td>{p.email}</Td>
              <Td>{where(p) ?? "—"}</Td>
              <Td>
                {p.active ? <Pill tone="green">Active</Pill> : <Pill>Inactive</Pill>}
                {p.role === "student" && term?.is_current && p.student_id && !onList.has(p.student_id) && (
                  <span className="mt-1 block">
                    <Pill tone="amber">Not on list</Pill>
                  </span>
                )}
              </Td>
              <Td>{signedIn.has(p.id) ? "Yes" : <span className="text-muted">Not yet</span>}</Td>
              <Td>
                {p.id !== me.id && manageable(p.role, p.program_id) && (
                  <div className="flex flex-wrap items-center gap-2">
                    <form action={setAccountActive}>
                      <input type="hidden" name="id" value={p.id} />
                      <input type="hidden" name="back" value={back} />
                      <input type="hidden" name="active" value={p.active ? "0" : "1"} />
                      <Button
                        variant={p.active ? "danger" : "secondary"}
                        pendingText={p.active ? "Deactivating…" : "Reactivating…"}
                        confirm={p.active ? `Deactivate ${p.full_name}? They will not be able to sign in until the account is reactivated.` : undefined}
                      >
                        {p.active ? "Deactivate" : "Reactivate"}
                      </Button>
                    </form>
                    {p.role === "hte" && p.active && <ActivationCodeButton id={p.id} name={p.full_name} />}
                    {p.role === "student" && p.student_id && term?.is_current && (
                      <form action={setEligibility}>
                        <input type="hidden" name="id" value={p.id} />
                        <input type="hidden" name="back" value={back} />
                        <input type="hidden" name="on" value={onList.has(p.student_id) ? "0" : "1"} />
                        <Button
                          variant="secondary"
                          pendingText="Saving…"
                          confirm={onList.has(p.student_id) ? `Remove ${p.full_name} from the ${term.name} practicum list? They can't open the practicum pages until you add them back. Their records are kept.` : undefined}
                        >
                          {onList.has(p.student_id) ? "Remove from list" : "Add to list"}
                        </Button>
                      </form>
                    )}
                    {isAdmin && (p.role === "student" || p.role === "faculty" || p.role === "coordinator") && (
                      <details>
                        <summary className="cursor-pointer text-xs font-semibold text-info">Change program</summary>
                        <form action={changeProgram} className="mt-2 flex flex-wrap gap-2">
                          <input type="hidden" name="id" value={p.id} />
                          <input type="hidden" name="back" value={back} />
                          <Select aria-label={`New program for ${p.full_name}`} name="program_id" required defaultValue="" className="w-40">
                            <option value="">Choose a program</option>
                            {programs
                              .filter((x) => x.id !== p.program_id)
                              .map((x) => (
                                <option key={x.id} value={x.id}>
                                  {x.code}
                                </option>
                              ))}
                          </Select>
                          <Button
                            variant="secondary"
                            pendingText="Moving…"
                            confirm={
                              p.role === "student"
                                ? `Move ${p.full_name} to another program? They get its checklist and required hours, and their section and adviser are cleared.`
                                : `Move ${p.full_name} to another program? They will see the new program's students and no longer the ${programCode.get(p.program_id ?? "") ?? "old"} ones.`
                            }
                          >
                            Move
                          </Button>
                        </form>
                      </details>
                    )}
                    {passwords && signedIn.has(p.id) && p.role !== "hte" && (
                    <details>
                      <summary className="cursor-pointer text-xs font-semibold text-info">Reset password (test accounts)</summary>
                      <form action={resetPassword} className="mt-2 flex gap-2">
                        <input type="hidden" name="id" value={p.id} />
                        <input type="hidden" name="back" value={back} />
                        <Input aria-label="New password" name="password" placeholder="New password" minLength={8} maxLength={72} required className="w-40" />
                        <Button variant="secondary">Set</Button>
                      </form>
                    </details>
                    )}
                  </div>
                )}
              </Td>
            </tr>
          ))}
        </Table>
        )}
        <Pagination paged={paged} path="/coordinator/accounts" params={{ role: roleFilter, q }} label="Account pages" noun={paged.total === 1 ? "account" : "accounts"} />
      </Card>
    </>
  );
}
