import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { Pill } from "@/components/ui/Pill";
import { Empty, Table, Td } from "@/components/ui/Form";
import { SkillTags } from "@/components/practicum/CompanyTable";
import { requireStaff } from "@/lib/auth";
import { listCompanies } from "@/lib/db";
import { MOA_LABEL, MOA_TONE } from "@/lib/constants";
import { formatDate, type PageProps } from "@/lib/flash";
import type { MoaStatus } from "@/lib/types";

export const dynamic = "force-dynamic";

// Read-only partner company list for coordinators (2026-11-21). The OSPGE owns companies and
// MOAs (owner decision 2026-11-10); this page only shows them, so coordinators can see which
// companies have an active MOA. The paper has the coordinator provide "the list of companies with
// active MOAs" in pre-practicum. Nothing on this page writes to the database.
const FILTERS: [MoaStatus | "all", string][] = [
  ["active", "Active MOA"],
  ["pending", "MOA pending"],
  ["expired", "MOA expired"],
  ["none", "No MOA"],
  ["all", "All"],
];

export default async function CoordinatorPartnersPage(props: PageProps) {
  const searchParams = await props.searchParams;
  await requireStaff();
  const show = FILTERS.some(([k]) => k === searchParams?.show) ? (searchParams!.show as MoaStatus | "all") : "active";
  const companies = await listCompanies();
  const count = (k: MoaStatus | "all") => (k === "all" ? companies.length : companies.filter((c) => c.moa_status === k).length);
  const rows = show === "all" ? companies : companies.filter((c) => c.moa_status === show);

  return (
    <Card title="Partner companies">
      <p className="mb-4 text-xs text-muted-light">
        The OSPGE keeps this list and the MOAs. You can view it here; ask the OSPGE to add a company or update an MOA. Students only see companies with an active MOA.
      </p>
      <div className="mb-4 flex flex-wrap gap-2 text-xs">
        {FILTERS.map(([key, label]) => (
          <Link
            key={key}
            href={`/coordinator/partners?show=${key}`}
            aria-current={show === key ? "page" : undefined}
            className={`inline-flex min-h-10 items-center rounded-full px-3 py-1.5 font-semibold ${show === key ? "bg-navy text-white" : "border border-border bg-white text-ink hover:bg-surface"}`}
          >
            {label} ({count(key)})
          </Link>
        ))}
      </div>
      {rows.length === 0 ? (
        <Empty>No companies match this filter.</Empty>
      ) : (
        <Table label="Partner companies" head={["Company", "Industry", "City", "MOA", "Signed", "Expires"]}>
          {rows.map((c) => (
            <tr key={c.id}>
              <Td>
                <p className="font-medium text-ink">{c.name}</p>
                <SkillTags tags={c.skill_tags} />
              </Td>
              <Td>{c.industry ?? "—"}</Td>
              <Td>{c.city ?? "—"}</Td>
              <Td>
                <Pill tone={MOA_TONE[c.moa_status]}>{MOA_LABEL[c.moa_status]}</Pill>
              </Td>
              <Td>{formatDate(c.moa_signed_on)}</Td>
              <Td>{formatDate(c.moa_expires_on)}</Td>
            </tr>
          ))}
        </Table>
      )}
    </Card>
  );
}
