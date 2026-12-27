import { Pill } from "@/components/ui/Pill";
import { Empty, Table, Td } from "@/components/ui/Form";
import { CompanyEdit } from "@/components/practicum/CompanyEdit";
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
export function CompanyTable({ stats, back, empty = "No companies yet." }: { stats: CompanyStats[]; back: string; empty?: string }) {
  if (!stats.length) return <Empty>{empty}</Empty>;
  return (
    <Table head={["Company", "Memorandum of Agreement", "Trainees", "Host rating", "Supervisor rating", "Adviser endorsement", ""]}>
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
              <p className={`mt-1 text-[11px] ${s.company.moa_status === "active" && soon(s.company.moa_expires_on) ? "text-warn" : "text-muted-light"}`}>
                {s.company.moa_status === "expired" ? "Expired" : "Expires"} {formatDate(s.company.moa_expires_on)}
              </p>
            )}
            {!s.company.moa_expires_on && s.company.moa_status === "active" && <p className="mt-1 text-[11px] text-muted-light">Upon termination</p>}
          </Td>
          <Td>{s.trainees}</Td>
          <Td>{s.hostAverage === null ? "—" : `${s.hostAverage.toFixed(2)} (${s.hostCount})`}</Td>
          <Td>{s.performanceAverage === null ? "—" : s.performanceAverage.toFixed(2)}</Td>
          <Td>
            <span className="text-success">{s.endorseYes} yes</span> · <span className="text-brand">{s.endorseNo} no</span>
          </Td>
          <Td>
            <CompanyEdit company={s.company} comments={s.comments} back={back} />
          </Td>
        </tr>
      ))}
    </Table>
  );
}
