import Link from "next/link";
import { Card, StatCard } from "@/components/ui/Card";
import { Pill } from "@/components/ui/Pill";
import { Empty, Flash, Table, Td } from "@/components/ui/Form";
import { ListSearch, Pagination } from "@/components/ui/Pagination";
import { MoaCompanies, MoaEdit, MoaForm } from "@/components/practicum/MoaForm";
import { db, listCompanies, mapMoa } from "@/lib/db";
import { requireMoaStaff } from "@/lib/auth";
import { MOA_TONE } from "@/lib/constants";
import { formatDate, type PageProps } from "@/lib/flash";
import { listHref, paginate, textMatches } from "@/lib/paging";
import type { Moa } from "@/lib/types";
import { todayManila, agreementEnd } from "@/lib/time";

export const dynamic = "force-dynamic";

// How far ahead an MOA counts as "expiring soon". A display window only, not
// an institutional validity rule (matrix row H-4 is pending).
const SOON_DAYS = 60;

function effectiveStatus(m: Moa): keyof typeof MOA_TONE {
  if (m.status === "active" && m.expiry_date && m.expiry_date < todayManila()) return "expired";
  return (["active", "pending", "expired"].includes(m.status) ? m.status : "none") as keyof typeof MOA_TONE;
}

function daysLeft(date: string | null) {
  if (!date) return null;
  return Math.round((new Date(`${date}T00:00:00Z`).getTime() - new Date(`${todayManila()}T00:00:00Z`).getTime()) / 86_400_000);
}

export default async function MoaPage(props: PageProps) {
  const searchParams = await props.searchParams;
  await requireMoaStaff();
  const path = "/coordinator/moa";
  const filter = searchParams?.show ?? "all";
  const q = (searchParams?.q ?? "").trim();
  const [companies, { data }] = await Promise.all([listCompanies(), db().from("moa").select("*").order("expiry_date", { ascending: true, nullsFirst: false })]);
  const names = new Map(companies.map((c) => [c.id, c.name]));
  const all = (data ?? []).map(mapMoa);
  const soon = (m: Moa) => {
    const d = daysLeft(m.expiry_date);
    return effectiveStatus(m) === "active" && d !== null && d <= SOON_DAYS;
  };
  const paged = paginate(
    all.filter((m) => (filter === "soon" ? soon(m) : filter === "all" ? true : effectiveStatus(m) === filter) && textMatches(q, [names.get(m.company_id), m.document_url])),
    searchParams?.page,
  );
  const withoutMoa = companies.filter((c) => c.moa_status === "none");

  return (
    <MoaCompanies companies={companies.map((c) => ({ id: c.id, name: c.name }))}>
      <Flash searchParams={searchParams} />
      <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-4">
        <StatCard label="Active agreements" value={String(all.filter((m) => effectiveStatus(m) === "active").length)} href={listHref(path, { show: "active", q })} />
        <StatCard label={`Expiring within ${SOON_DAYS} days`} value={String(all.filter(soon).length)} href={listHref(path, { show: "soon", q })} />
        <StatCard label="Expired" value={String(all.filter((m) => effectiveStatus(m) === "expired").length)} href={listHref(path, { show: "expired", q })} />
        <StatCard label="Companies without an agreement" value={String(withoutMoa.length)} href="/coordinator/companies" />
      </div>

      <Card title="Memoranda of Agreement">
        <ListSearch path={path} q={q} label="Search Memoranda of Agreement" placeholder="Search by company or document" keep={{ show: filter === "all" ? undefined : filter }} />
        <div className="mb-4 flex flex-wrap gap-2 text-xs">
          {[
            ["all", "All"],
            ["soon", "Expiring soon"],
            ["active", "Active"],
            ["pending", "Pending"],
            ["expired", "Expired"],
          ].map(([key, label]) => (
            <Link
              key={key}
              href={listHref(path, { show: key, q })}
              aria-current={filter === key ? "page" : undefined}
              className={`inline-flex min-h-10 items-center rounded-full px-3 py-1.5 font-semibold ${filter === key ? "bg-action text-white" : "border border-border bg-white text-ink hover:bg-surface"}`}
            >
              {label}
            </Link>
          ))}
        </div>
        {paged.total === 0 ? (
          <Empty>{q ? `No Memorandum of Agreement matches "${q}" in this filter.` : "No Memoranda of Agreement match this filter."}</Empty>
        ) : (
          <Table head={["Company", "Status", "Signed", "Expires", "Document", ""]}>
            {paged.rows.map((m) => {
              const d = daysLeft(m.expiry_date);
              const status = effectiveStatus(m);
              return (
                <tr key={m.id}>
                  <Td className="font-medium text-ink">{names.get(m.company_id) ?? "Unknown company"}</Td>
                  <Td>
                    <Pill tone={MOA_TONE[status]}>{status.charAt(0).toUpperCase() + status.slice(1)}</Pill>
                  </Td>
                  <Td>{m.date_signed ? formatDate(m.date_signed) : "Not recorded"}</Td>
                  <Td>
                    {agreementEnd(m.expiry_date, status)}
                    {status === "active" && d !== null && <p className={`text-[11px] ${d <= SOON_DAYS ? "text-warn" : "text-muted-light"}`}>{d} days left</p>}
                  </Td>
                  <Td className="break-words text-xs sm:max-w-[200px]">{m.document_url ?? "—"}</Td>
                  <Td>
                    <MoaEdit moa={m} back={listHref(path, { show: filter === "all" ? undefined : filter, q, page: paged.page })} />
                  </Td>
                </tr>
              );
            })}
          </Table>
        )}
        <Pagination paged={paged} path={path} params={{ show: filter === "all" ? undefined : filter, q }} label="Memorandum of Agreement pages" noun={paged.total === 1 ? "agreement" : "agreements"} />
      </Card>

      <Card title="Add a Memorandum of Agreement or a renewal">
        <p className="mb-4 text-xs text-muted-light">
          A renewal is a new Memorandum of Agreement for the same company; the company directory and student recommendations use the most recently signed one.
        </p>
        {companies.length === 0 ? (
          <Empty>
            Add a company on <Link href="/coordinator/companies" className="font-medium text-action hover:underline">Companies</Link> first.
          </Empty>
        ) : (
          <MoaForm />
        )}
      </Card>
    </MoaCompanies>
  );
}
