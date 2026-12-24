import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { ActivationCodeButton } from "@/components/practicum/ActivationCodeButton";
import { AccountForm } from "@/components/practicum/AccountForm";
import { Pill } from "@/components/ui/Pill";
import { Button, Empty, Flash, Input, Select, Table, Td } from "@/components/ui/Form";
import { Pagination } from "@/components/ui/Pagination";
import { listHref, paginate, textMatches } from "@/lib/paging";
import { db, listCompanies, listPrograms, listProfiles, listSections } from "@/lib/db";
import { getCurrentTerm } from "@/lib/practicum";
import { requireStaff } from "@/lib/auth";
import { visibleAccountIds } from "@/lib/access";
import { loginMode } from "@/lib/login-config";
import { ROLE_LABEL } from "@/lib/constants";
import type { PageProps } from "@/lib/flash";
import { changeProgram, createAccount, updateAccount, resetPassword, setAccountActive, setEligibility } from "@/app/coordinator/actions";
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
  // Coordinators see only their own program's people and its supervisors (lib/access.ts).
  const allowed = await visibleAccountIds(me, people);
  const visible = people.filter((p) => !allowed || allowed.has(p.id));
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

  return (
    <>
      <Flash searchParams={searchParams} />
      <Card title="Create an account">
        <div className="mb-4 flex flex-wrap gap-2 text-sm">
          <Link href="/coordinator/accounts/upload" className="rounded-md bg-action px-3 py-2 font-semibold text-white hover:bg-action-hover">
            Upload the practicum list (CSV)
          </Link>
          <Link href="/coordinator/access" className="rounded-md border border-border px-3 py-2 font-semibold text-action hover:bg-surface">
            Access requests and corrections
          </Link>
        </div>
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

      <Card title={`Accounts (${paged.total})`}>
        <form method="get" role="search" className="mb-3 flex flex-wrap gap-2">
          <Input type="search" aria-label="Search accounts" name="q" defaultValue={q} placeholder="Search name, email, student number, program or company" maxLength={200} className="max-w-sm" />
          <Select aria-label="Role filter" name="role" defaultValue={roleFilter} className="max-w-xs">
            <option value="">All roles</option>
            {/* Coordinators can only filter by the roles they can see (lib/access.ts visibleAccountIds). */}
            {(isAdmin ? (Object.keys(ROLE_LABEL) as Role[]) : (["student", "faculty", "coordinator", "hte"] as Role[])).map((r) => (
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
              <Td className="whitespace-nowrap font-medium text-ink">
                {p.full_name}
                {p.student_no && <span className="block text-[11px] font-normal text-muted-light">{p.student_no}</span>}
              </Td>
              <Td className="whitespace-nowrap">{ROLE_LABEL[p.role] ?? p.role}</Td>
              <Td className="whitespace-nowrap">{p.email}</Td>
              <Td className="whitespace-nowrap">{where(p) ?? "—"}</Td>
              <Td className="whitespace-nowrap">
                {p.active ? <Pill tone="green">Active</Pill> : <Pill>Inactive</Pill>}
                {p.role === "student" && term?.is_current && p.student_id && !onList.has(p.student_id) && (
                  <span className="ml-1">
                    <Pill tone="amber">Not on list</Pill>
                  </span>
                )}
              </Td>
              <Td className="whitespace-nowrap">{signedIn.has(p.id) ? "Yes" : <span className="text-muted">Not yet</span>}</Td>
              <Td>
                {p.id !== me.id && manageable(p.role, p.program_id) && (
                  <div className="space-y-2">
                    {/* Row 1: the buttons, side by side. Row 2: the drop-down links. */}
                    <div className="flex items-start gap-2">
                    <form action={setAccountActive}>
                      <input type="hidden" name="id" value={p.id} />
                      <input type="hidden" name="back" value={back} />
                      <input type="hidden" name="active" value={p.active ? "0" : "1"} />
                      <Button
                        variant={p.active ? "danger" : "secondary"}
                        className="whitespace-nowrap min-h-11 sm:!min-h-7 !px-2 !py-0.5 !text-xs"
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
                          className="whitespace-nowrap min-h-11 sm:!min-h-7 !px-2 !py-0.5 !text-xs"
                          confirm={onList.has(p.student_id) ? `Remove ${p.full_name} from the ${term.name} practicum list? They can't open the practicum pages until you add them back. Their records are kept.` : undefined}
                        >
                          {onList.has(p.student_id) ? "Remove from list" : "Add to list"}
                        </Button>
                      </form>
                    )}
                    </div>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 empty:hidden">
                    <details>
                      <summary className="cursor-pointer text-xs font-semibold text-action">Edit details</summary>
                      <form action={updateAccount} className="mt-2 grid w-full max-w-72 gap-2">
                        <input type="hidden" name="id" value={p.id} />
                        <input type="hidden" name="back" value={back} />
                        <Input aria-label={`Full name of ${p.full_name}`} name="full_name" defaultValue={p.full_name} required maxLength={150} />
                        <Input aria-label={`Email of ${p.full_name}`} type="email" name="email" defaultValue={p.email} required maxLength={200} />
                        {p.role === "student" && <Input aria-label={`Student number of ${p.full_name}`} name="student_no" defaultValue={p.student_no ?? ""} required maxLength={40} />}
                        {signedIn.has(p.id) && p.role !== "hte" && <p className="text-[11px] text-muted">A new email takes effect at their next Microsoft sign-in.</p>}
                        <Button variant="secondary" pendingText="Saving…" className="!min-h-8 !py-1 !text-xs">Save</Button>
                      </form>
                    </details>
                    {isAdmin && (p.role === "student" || p.role === "faculty" || p.role === "coordinator") && (
                      <details>
                        <summary className="cursor-pointer text-xs font-semibold text-action">Change program</summary>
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
                      <summary className="cursor-pointer text-xs font-semibold text-action">Reset password (test accounts)</summary>
                      <form action={resetPassword} className="mt-2 flex gap-2">
                        <input type="hidden" name="id" value={p.id} />
                        <input type="hidden" name="back" value={back} />
                        <Input aria-label="New password" name="password" placeholder="New password" minLength={8} maxLength={72} required className="w-40" />
                        <Button variant="secondary">Set</Button>
                      </form>
                    </details>
                    )}
                    </div>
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
