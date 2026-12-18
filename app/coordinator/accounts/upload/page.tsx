import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { Empty, Table, Td } from "@/components/ui/Form";
import { StudentListUpload } from "@/components/practicum/StudentListUpload";
import { requireStaff } from "@/lib/auth";
import { db, getProfilesByUserIds, listPrograms } from "@/lib/db";
import { listTerms } from "@/lib/practicum";
import { formatDateTime } from "@/lib/time";

export const dynamic = "force-dynamic";

/** Coordinator: the practicum list for a term, from a CSV file, with a preview before saving. */
export default async function StudentListPage() {
  const me = await requireStaff();
  let uploadsQuery = db().from("csv_upload").select("*").order("created_at", { ascending: false }).limit(10);
  if (me.role !== "admin") uploadsQuery = uploadsQuery.eq("program_id", me.program_id ?? "");
  const [terms, programs, { data: uploads }] = await Promise.all([listTerms(), listPrograms(), uploadsQuery]);
  const people = new Map((await getProfilesByUserIds((uploads ?? []).map((u) => u.uploaded_by))).map((p) => [p.id, p.full_name]));
  const termName = new Map(terms.map((t) => [t.id, t.name]));
  const programCode = new Map(programs.map((p) => [p.id, p.code]));

  return (
    <>
      <p className="mb-3 text-sm">
        <Link href="/coordinator/accounts" className="font-semibold text-action underline">
          ← Accounts
        </Link>
      </p>
      <Card title="Upload the practicum list">
        <p className="mb-3 text-sm text-muted">
          Students on the list sign in with their MCL Microsoft account and see the practicum pages for that term. Uploading the same list again never makes duplicates and never removes
          anyone; to take a student off the list, use &quot;Remove from list&quot; on the Accounts page.{" "}
          <a href="/coordinator/accounts/template" className="font-semibold text-action underline" download>
            Download the template
          </a>
          .
        </p>
        <StudentListUpload terms={terms.map((t) => ({ id: t.id, name: t.name, is_current: t.is_current }))} />
      </Card>
      <Card title="Recent uploads">
        {!uploads?.length ? (
          <Empty>No lists uploaded yet.</Empty>
        ) : (
          <Table head={["When", "By", "Program", "Term", "File", "Result"]}>
            {uploads.map((u) => (
              <tr key={u.upload_id}>
                <Td>{formatDateTime(u.created_at)}</Td>
                <Td>{people.get(u.uploaded_by) ?? "—"}</Td>
                <Td>{programCode.get(u.program_id) ?? "—"}</Td>
                <Td>{termName.get(u.term_id) ?? "—"}</Td>
                <Td>{u.file_name ?? "—"}</Td>
                <Td>
                  {u.counts?.added ?? 0} new, {u.counts?.updated_saved ?? 0} updated, {u.counts?.unchanged ?? 0} no change, {(u.counts?.duplicate ?? 0) + (u.counts?.invalid ?? 0)} skipped
                </Td>
              </tr>
            ))}
          </Table>
        )}
      </Card>
    </>
  );
}
