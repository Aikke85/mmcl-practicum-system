import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { BUTTON, BUTTON_BASE } from "@/components/ui/button-styles";
import { Flash } from "@/components/ui/Form";
import { CompanyTable } from "@/components/practicum/CompanyTable";
import { CompanyForm } from "@/components/practicum/CompanyForm";
import { requireCompanyStaff } from "@/lib/auth";
import { companyStats } from "@/lib/reports";
import type { PageProps } from "@/lib/flash";

export const dynamic = "force-dynamic";

export default async function CoordinatorCompaniesPage(props: PageProps) {
  const searchParams = await props.searchParams;
  await requireCompanyStaff();
  const stats = await companyStats();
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
          Only companies with an active MOA are shown to students. Documented competency requirements drive the skill-based recommendations.
        </p>
        <CompanyTable stats={stats} back="/coordinator/companies" />
      </Card>
      <Card title="Add a company">
        <CompanyForm back="/coordinator/companies" />
      </Card>
    </>
  );
}
