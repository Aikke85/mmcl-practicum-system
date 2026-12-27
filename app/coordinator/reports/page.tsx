import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { BUTTON, BUTTON_BASE } from "@/components/ui/button-styles";
import { Button, Empty, Select } from "@/components/ui/Form";
import { PrintButton } from "@/components/practicum/PrintButton";
import { requireStaff } from "@/lib/auth";
import { staffStudentFilter } from "@/lib/access";
import { listTerms } from "@/lib/practicum";
import { buildReport, isReportKey, REPORTS, type ReportKey } from "@/lib/reports";
import type { PageProps } from "@/lib/flash";

export const dynamic = "force-dynamic";

const NOTES: Record<ReportKey, string> = {
  feedback: "One row per company with trainees this term: student host evaluations and what advisers recorded at their visits.",
  summary: "One row per student. Hours approved, late and absent come from the company supervisor's review of the time records.",
  visits: "One row per adviser and student, with the visits logged this term.",
  honoraria:
    "The companies and students each adviser must visit, with visit status. Amounts and the honoraria request itself are not included until that procedure is confirmed.",
};

export default async function CoordinatorReportsPage(props: PageProps) {
  const searchParams = await props.searchParams;
  const me = await requireStaff();
  const requested = searchParams?.r;
  const key: ReportKey = isReportKey(requested) ? requested : "feedback";
  const moa = searchParams?.moa === "with" || searchParams?.moa === "without" ? searchParams.moa : "";
  const terms = await listTerms();
  const term = terms.find((t) => t.id === searchParams?.term) ?? terms.find((t) => t.is_current) ?? terms[0];
  if (!term) return <Empty>No terms yet.</Empty>;
  const rows = await buildReport(key, term.id, await staffStudentFilter(me), moa);
  const head = rows.length ? Object.keys(rows[0]) : [];
  const query = new URLSearchParams({ r: key, term: term.id, ...(moa ? { moa } : {}) }).toString();

  return (
    <>
      {/* Report tables have up to 11 columns: print them on landscape paper so no column is cut off. */}
      <style>{"@page { size: A4 landscape; }"}</style>
      <div className="flex flex-wrap gap-2 text-xs print:hidden">
        {(Object.keys(REPORTS) as ReportKey[]).map((k) => (
          <Link
            key={k}
            href={`/coordinator/reports?r=${k}&term=${term.id}`}
            aria-current={k === key ? "page" : undefined}
            className={`inline-flex min-h-10 items-center rounded-full px-3 py-1.5 font-semibold ${k === key ? "bg-navy text-white" : "border border-border bg-white text-ink hover:bg-surface"}`}
          >
            {REPORTS[k]}
          </Link>
        ))}
      </div>
      <Card
        title={REPORTS[key]}
        action={
          <div className="flex gap-2 print:hidden">
            <a href={`/api/export/report?${query}`} className={`${BUTTON_BASE} ${BUTTON.secondary}`}>
              Download CSV
            </a>
            <PrintButton />
          </div>
        }
      >
        <form method="get" action="/coordinator/reports" className="mb-4 flex flex-wrap items-end gap-2 print:hidden">
          <input type="hidden" name="r" value={key} />
          <Select aria-label="Term" name="term" defaultValue={term.id} className="max-w-xs">
            {terms.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </Select>
          {key === "feedback" && (
            <Select aria-label="Memorandum of Agreement filter" name="moa" defaultValue={moa} className="max-w-xs">
              <option value="">With or without an agreement</option>
              <option value="with">With an active agreement</option>
              <option value="without">Without an active agreement</option>
            </Select>
          )}
          <Button variant="secondary">Show</Button>
        </form>
        <p className="mb-3 text-xs text-muted">
          {NOTES[key]} {rows.length} row{rows.length === 1 ? "" : "s"}.
        </p>
        {rows.length === 0 ? (
          <Empty>Nothing to report for this term.</Empty>
        ) : (
          <div className="overflow-x-auto focus-visible:outline focus-visible:outline-2 focus-visible:outline-navy print:overflow-visible" tabIndex={0} role="region" aria-label="Report table">
            <table className="w-full min-w-[1000px] text-left text-xs print:min-w-0">
              <thead>
                <tr className="border-b border-border text-muted">
                  {head.map((h) => (
                    <th key={h} className="px-2 py-2 font-medium print:px-1">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {rows.map((r, i) => (
                  <tr key={i}>
                    {head.map((h) => (
                      <td key={h} className="px-2 py-2 align-top print:px-1">
                        {r[h]}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  );
}
