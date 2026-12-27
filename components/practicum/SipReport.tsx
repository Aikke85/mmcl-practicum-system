import { Card } from "@/components/ui/Card";
import { BUTTON, BUTTON_BASE } from "@/components/ui/button-styles";
import { Empty, Select, Button } from "@/components/ui/Form";
import { PrintButton } from "@/components/practicum/PrintButton";
import type { Term } from "@/lib/types";

/** SIP report table with a term picker, CSV download and print. */
export function SipReport({ rows, terms, termId, path }: { rows: Record<string, string>[]; terms: Term[]; termId: string; path: string }) {
  const head = rows.length ? Object.keys(rows[0]) : [];
  const placed = rows.filter((r) => r.Company).length;
  return (
    <Card
      title="Student Internship Program (SIP) report"
      action={
        <div className="flex gap-2 print:hidden">
          <a href={`/api/export/sip?term=${termId}`} className={`${BUTTON_BASE} ${BUTTON.secondary}`}>
            Download CSV
          </a>
          <PrintButton />
        </div>
      }
    >
      {/* 17 columns: print on landscape paper, and let the table shrink to the page so no column is cut off. */}
      <style>{"@page { size: A4 landscape; }"}</style>
      <form method="get" action={path} className="mb-4 flex items-end gap-2 print:hidden">
        <Select aria-label="Term" name="term" defaultValue={termId} className="max-w-xs">
          {terms.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </Select>
        <Button variant="secondary">Show</Button>
      </form>
      <p className="mb-3 text-xs text-muted">
        {rows.length} students · {placed} with a company · {rows.length - placed} without a company. The column list is a project default until the official
        SIP template is collected.
      </p>
      {rows.length === 0 ? (
        <Empty>No students for this term.</Empty>
      ) : (
        <div className="overflow-x-auto focus-visible:outline focus-visible:outline-2 focus-visible:outline-navy print:overflow-visible" tabIndex={0} role="region" aria-label="SIP report table">
          <table className="w-full min-w-[1200px] text-left text-xs print:min-w-0 print:text-[10px] print:[overflow-wrap:break-word]">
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
                    <td key={h} className="px-2 py-2 print:px-1">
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
  );
}
