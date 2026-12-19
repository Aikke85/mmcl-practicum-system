import { Pill } from "@/components/ui/Pill";
import { Empty, Table, Td } from "@/components/ui/Form";
import { CompanyForm } from "@/components/practicum/CompanyForm";
import { MOA_LABEL, MOA_TONE } from "@/lib/constants";
import { formatDate } from "@/lib/flash";
import type { CompanyStats } from "@/lib/reports";

export function SkillTags({ tags }: { tags: string[] }) {
  if (!tags.length) return null;
  return (
    <div className="mt-1 flex flex-wrap gap-1">
      {tags.map((t) => (
        <span key={t} className="rounded-full bg-info-soft px-2 py-0.5 text-[11px] text-info">
          {t}
        </span>
      ))}
    </div>
  );
}

function soon(date: string | null) {
  if (!date) return false;
  const days = (new Date(date).getTime() - Date.now()) / 86_400_000;
  return days <= 60;
}

/** Company master list with consolidated ratings; each row expands into an edit form. */
export function CompanyTable({ stats, back }: { stats: CompanyStats[]; back: string }) {
  if (!stats.length) return <Empty>No companies yet.</Empty>;
  return (
    <Table head={["Company", "MOA", "Trainees", "Host rating", "Supervisor rating", "Adviser endorsement", ""]}>
      {stats.map((s) => (
        <tr key={s.company.id}>
          <Td>
            <p className="font-medium text-ink">{s.company.name}</p>
            <p className="text-[11px] text-muted-light">
              {[s.company.industry, s.company.city].filter(Boolean).join(" · ")}
            </p>
            <SkillTags tags={s.company.skill_tags} />
          </Td>
          <Td>
            <Pill tone={MOA_TONE[s.company.moa_status]}>{MOA_LABEL[s.company.moa_status]}</Pill>
            {s.company.moa_expires_on && (
              <p className={`mt-1 text-[11px] ${soon(s.company.moa_expires_on) ? "text-warn" : "text-muted-light"}`}>
                {s.company.moa_status === "expired" ? "Expired" : "Expires"} {formatDate(s.company.moa_expires_on)}
              </p>
            )}
          </Td>
          <Td>{s.trainees}</Td>
          <Td>{s.hostAverage === null ? "—" : `${s.hostAverage.toFixed(2)} (${s.hostCount})`}</Td>
          <Td>{s.performanceAverage === null ? "—" : s.performanceAverage.toFixed(2)}</Td>
          <Td>
            <span className="text-success">{s.endorseYes} yes</span> · <span className="text-brand">{s.endorseNo} no</span>
          </Td>
          <Td>
            <details>
              <summary className="cursor-pointer text-xs font-semibold text-action">Details / edit</summary>
              <div className="mt-3 w-full rounded-xl border border-border bg-white p-4 text-left sm:w-[min(80vw,900px)]">
                {s.comments.length > 0 && (
                  <div className="mb-4">
                    <p className="text-xs font-medium text-ink">Comments from students and advisers</p>
                    <ul className="mt-1 list-disc space-y-1 pl-4 text-xs text-muted">
                      {s.comments.map((c, i) => (
                        <li key={i}>{c}</li>
                      ))}
                    </ul>
                  </div>
                )}
                <CompanyForm company={s.company} back={back} />
              </div>
            </details>
          </Td>
        </tr>
      ))}
    </Table>
  );
}
