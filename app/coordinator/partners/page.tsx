import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { Pill } from "@/components/ui/Pill";
import { Empty, Table, Td } from "@/components/ui/Form";
import { ListSearch, Pagination } from "@/components/ui/Pagination";
import { SkillTags } from "@/components/practicum/CompanyTable";
import { requireStaff } from "@/lib/auth";
import { listCompanies } from "@/lib/db";
import { MOA_LABEL, MOA_TONE } from "@/lib/constants";
import { formatDate, type PageProps } from "@/lib/flash";
import { agreementEnd } from "@/lib/time";
import { listHref, paginate, textMatches } from "@/lib/paging";
import type { MoaStatus } from "@/lib/types";

export const dynamic = "force-dynamic";

// Read-only partner company list for coordinators (2026-11-21). The OSPGE owns companies and
// MOAs (owner decision 2026-11-10); this page only shows them, so coordinators can see which
// companies have an active MOA. The paper has the coordinator provide "the list of companies with
// active MOAs" in pre-practicum. Nothing on this page writes to the database.
const FILTERS: [MoaStatus | "all", string][] = [
  ["active", "Active agreement"],
  ["pending", "Agreement pending"],
  ["expired", "Agreement expired"],
  ["none", "No agreement"],
  ["all", "All"],
];

export default async function CoordinatorPartnersPage(props: PageProps) {
  const searchParams = await props.searchParams;
  await requireStaff();
  const show = FILTERS.some(([k]) => k === searchParams?.show) ? (searchParams!.show as MoaStatus | "all") : "active";
  const path = "/coordinator/partners";
  const q = (searchParams?.q ?? "").trim();
  // The counts on the filters follow the search.
  const companies = (await listCompanies()).filter((c) => textMatches(q, [c.name, c.industry, c.city, c.address, ...c.skill_tags]));
  const count = (k: MoaStatus | "all") => (k === "all" ? companies.length : companies.filter((c) => c.moa_status === k).length);
  const paged = paginate(show === "all" ? companies : companies.filter((c) => c.moa_status === show), searchParams?.page);

  return (
    <Card title="Partner companies">
      <p className="mb-4 text-xs text-muted-light">
        The OSPGE keeps this list and the Memoranda of Agreement. You can view it here; ask the OSPGE to add a company or update an agreement. Students only see companies with an active agreement.
      </p>
      <ListSearch path={path} q={q} label="Search partner companies" placeholder="Search by company, industry, city or skill" keep={{ show }} />
      <div className="mb-4 flex flex-wrap gap-2 text-xs">
        {FILTERS.map(([key, label]) => (
          <Link
            key={key}
            href={listHref(path, { show: key, q })}
            aria-current={show === key ? "page" : undefined}
            className={`inline-flex min-h-10 items-center rounded-full px-3 py-1.5 font-semibold ${show === key ? "bg-navy text-white" : "border border-border bg-white text-ink hover:bg-surface"}`}
          >
            {label} ({count(key)})
          </Link>
        ))}
      </div>
      {paged.total === 0 ? (
        <Empty>{q ? `No company matches "${q}" in this filter.` : "No companies match this filter."}</Empty>
      ) : (
        <Table label="Partner companies" head={["Company", "Industry", "City", "Memorandum of Agreement", "Signed", "Expires"]}>
          {paged.rows.map((c) => (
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
              <Td>{c.moa_signed_on ? formatDate(c.moa_signed_on) : c.moa_status === "none" ? "—" : "Not recorded"}</Td>
              <Td>{agreementEnd(c.moa_expires_on, c.moa_status)}</Td>
            </tr>
          ))}
        </Table>
      )}
      <Pagination paged={paged} path={path} params={{ show, q }} label="Partner company pages" noun={paged.total === 1 ? "company" : "companies"} />
    </Card>
  );
}
