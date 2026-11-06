import { Empty } from "@/components/ui/Form";
import { SipReport } from "@/components/practicum/SipReport";
import { requireStaff } from "@/lib/auth";
import { staffStudentFilter } from "@/lib/access";
import { listTerms } from "@/lib/practicum";
import { sipForTerm } from "@/lib/reports";
import type { PageProps } from "@/lib/flash";

export const dynamic = "force-dynamic";

export default async function CoordinatorExportPage(props: PageProps) {
  const searchParams = await props.searchParams;
  const me = await requireStaff();
  const terms = await listTerms();
  const term = terms.find((t) => t.id === searchParams?.term) ?? terms.find((t) => t.is_current) ?? terms[0];
  if (!term) return <Empty>No terms yet.</Empty>;
  const rows = await sipForTerm(term.id, await staffStudentFilter(me));
  return <SipReport rows={rows} terms={terms} termId={term.id} path="/coordinator/export" />;
}
