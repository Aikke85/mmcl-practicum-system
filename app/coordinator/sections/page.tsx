import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { Button, Empty, Field, Flash, Input, Select, Table, Td } from "@/components/ui/Form";
import { createSection, deleteSection, renameSection } from "@/app/coordinator/actions";
import { requireStaff } from "@/lib/auth";
import { db, listPrograms, listSections } from "@/lib/db";
import { getCurrentTerm } from "@/lib/practicum";
import { SECTION_NAME_MAX } from "@/lib/sections";
import type { PageProps } from "@/lib/flash";

export const dynamic = "force-dynamic";

// Practicum sections (DUR-2): the coordinator creates the sections of their program for the
// current term and puts students in them from the Students page. Sections only group students;
// every section follows the same process under the same coordinator (aike, 2026-11-27).
export default async function CoordinatorSectionsPage(props: PageProps) {
  const searchParams = await props.searchParams;
  const me = await requireStaff();
  const isAdmin = me.role === "admin";
  const [term, allPrograms] = await Promise.all([getCurrentTerm(), listPrograms()]);
  const programs = isAdmin ? allPrograms : allPrograms.filter((p) => p.id === me.program_id);

  if (!term || !term.is_current) {
    return (
      <Card title="Sections">
        <Flash searchParams={searchParams} />
        <Empty>
          No current term yet.{" "}
          {isAdmin ? (
            <Link href="/coordinator/settings" className="font-medium text-action hover:underline">
              Set one in Settings
            </Link>
          ) : (
            "The administrator sets one in Settings"
          )}
          ; sections belong to a term.
        </Empty>
      </Card>
    );
  }

  const sections = await listSections({ termId: term.id, programIds: programs.map((p) => p.id) });
  const { data: used } = sections.length
    ? await db().from("placement").select("section_id").in("section_id", sections.map((s) => s.id))
    : { data: [] };
  const count = new Map<string, number>();
  for (const r of (used ?? []) as { section_id: string }[]) count.set(r.section_id, (count.get(r.section_id) ?? 0) + 1);

  return (
    <div className="space-y-6">
      <Card title={`Sections, ${term.name}`}>
        <Flash searchParams={searchParams} />
        <p className="mb-4 text-sm text-muted">
          Sections group students for this term. Put students in a section from the{" "}
          <Link href="/coordinator/students" className="font-medium text-action underline">
            Students
          </Link>{" "}
          page: tick them, then choose &ldquo;Move selected&rdquo;. A section with students can&apos;t be deleted.
        </p>
        <form action={createSection} className={`grid gap-2 ${isAdmin ? "sm:grid-cols-[1fr_220px_auto]" : "sm:grid-cols-[1fr_auto]"}`}>
          <Field label="New section">
            <Input name="name" required maxLength={SECTION_NAME_MAX} placeholder="For example BSIT-4A" />
          </Field>
          {isAdmin && (
            <Field label="Program">
              <Select name="program_id" required defaultValue="">
                <option value="" disabled>
                  Choose a program
                </option>
                {programs.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.code}
                  </option>
                ))}
              </Select>
            </Field>
          )}
          <div className="flex items-end">
            <Button>Add section</Button>
          </div>
        </form>
      </Card>

      {programs.map((p) => {
        const mine = sections.filter((s) => s.program_id === p.id);
        if (isAdmin && !mine.length) return null;
        return (
          <Card key={p.id} title={isAdmin ? `${p.code} sections (${mine.length})` : `Sections (${mine.length})`}>
            {mine.length === 0 ? (
              <Empty>No sections this term yet.</Empty>
            ) : (
              <Table label={`${p.code} sections`} head={["Section", "Students", "Rename", ""]}>
                {mine.map((s) => {
                  const n = count.get(s.id) ?? 0;
                  return (
                    <tr key={s.id}>
                      <Td className="font-medium text-ink">{s.name}</Td>
                      <Td>
                        <Link href={`/coordinator/students?section=${s.id}`} className="text-action hover:underline">
                          {n} student{n === 1 ? "" : "s"}
                        </Link>
                      </Td>
                      <Td>
                        <form action={renameSection} className="flex gap-2">
                          <input type="hidden" name="section_id" value={s.id} />
                          <Input name="name" aria-label={`New name for ${s.name}`} defaultValue={s.name} required maxLength={SECTION_NAME_MAX} />
                          <Button variant="secondary">Rename</Button>
                        </form>
                      </Td>
                      <Td>
                        {n === 0 ? (
                          <form action={deleteSection}>
                            <input type="hidden" name="section_id" value={s.id} />
                            <Button variant="danger" confirm={`Delete section ${s.name}?`} aria-label={`Delete ${s.name}`}>
                              Delete
                            </Button>
                          </form>
                        ) : (
                          <span className="text-xs text-muted-light">Has students</span>
                        )}
                      </Td>
                    </tr>
                  );
                })}
              </Table>
            )}
          </Card>
        );
      })}
    </div>
  );
}
