import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { BUTTON, BUTTON_BASE } from "@/components/ui/button-styles";
import { Flash } from "@/components/ui/Form";
import { ListSearch, Pagination } from "@/components/ui/Pagination";
import { CompanyTable } from "@/components/practicum/CompanyTable";
import { CompanyForm } from "@/components/practicum/CompanyForm";
import { requireCompanyStaff } from "@/lib/auth";
import { listHref, paginate, textMatches } from "@/lib/paging";
import { companyStats } from "@/lib/reports";
import type { PageProps } from "@/lib/flash";

export const dynamic = "force-dynamic";

export default async function CoordinatorCompaniesPage(props: PageProps) {
  const searchParams = await props.searchParams;
  await requireCompanyStaff();
  const path = "/coordinator/companies";
  const q = (searchParams?.q ?? "").trim();
  const all = await companyStats();
  const paged = paginate(all.filter(({ company: c }) => textMatches(q, [c.name, c.industry, c.city, c.address, ...c.skill_tags])), searchParams?.page);
  return (
    <>
      <Flash searchParams={searchParams} />
      <Card
        title="Partner companies (HTEs)"
        action={
          <div className="flex flex-wrap gap-2">
            <Link href="/coordinator/companies/upload" className={`${BUTTON_BASE} ${BUTTON.secondary}`}>
              Upload a list
            </Link>
            <Link href="/coordinator/companies/ratings" className={`${BUTTON_BASE} ${BUTTON.secondary}`}>
              Company ratings
            </Link>
          </div>
        }
      >
        <p className="mb-4 text-xs text-muted-light">
          Only companies with an active Memorandum of Agreement are shown to students. Documented competency requirements drive the skill-based recommendations.
        </p>
        <ListSearch path={path} q={q} label="Search partner companies" placeholder="Search by company, industry, city or skill" />
        <CompanyTable stats={paged.rows} back={listHref(path, { q, page: paged.page })} empty={q ? `No company matches "${q}".` : undefined} />
        <Pagination paged={paged} path={path} params={{ q }} label="Company pages" noun={paged.total === 1 ? "company" : "companies"} />
      </Card>
      <Card title="Add a company">
        <CompanyForm back="/coordinator/companies" />
      </Card>
    </>
  );
}
