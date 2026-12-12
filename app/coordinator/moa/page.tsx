import Link from "next/link";
import { Card, StatCard } from "@/components/ui/Card";
import { Pill } from "@/components/ui/Pill";
import { Button, Empty, Field, Flash, Input, Select, Table, Td, Textarea } from "@/components/ui/Form";
import { KeepDraft } from "@/components/ui/KeepDraft";
import { db, listCompanies, mapMoa } from "@/lib/db";
import { requireMoaStaff } from "@/lib/auth";
import { MOA_TONE } from "@/lib/constants";
import { formatDate, type PageProps } from "@/lib/flash";
import { saveMoa } from "@/app/companies-actions";
import type { Company, Moa } from "@/lib/types";
import { todayManila } from "@/lib/time";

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

function MoaForm({ moa, companies }: { moa?: Moa; companies: Company[] }) {
  return (
    <form action={saveMoa} className="grid gap-3 md:grid-cols-3">
      <KeepDraft id={moa ? `moa-${moa.id}` : "moa-new"} selects />
      {moa && <input type="hidden" name="id" value={moa.id} />}
      <Field label="Company">
        <Select name="hte_id" required defaultValue={moa?.company_id ?? ""}>
          <option value="" disabled>
            Choose a company
          </option>
          {companies.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Status">
        <Select name="status" defaultValue={moa?.status ?? "pending"}>
          <option value="pending">Pending</option>
          <option value="active">Active</option>
          <option value="expired">Expired</option>
        </Select>
      </Field>
      <Field label="Document reference or link" hint="Reference number or a link to the signed copy">
        <Input name="document_url" defaultValue={moa?.document_url ?? ""} maxLength={500} />
      </Field>
      <Field label="Date signed">
        <Input type="date" name="date_signed" defaultValue={moa?.date_signed ?? ""} />
      </Field>
      <Field label="Expiry date">
        <Input type="date" name="expiry_date" defaultValue={moa?.expiry_date ?? ""} />
      </Field>
      <Field label="Notes">
        <Textarea name="notes" rows={1} defaultValue={moa?.notes ?? ""} maxLength={1000} />
      </Field>
      <div>
        <Button>{moa ? "Save MOA" : "Add MOA"}</Button>
      </div>
    </form>
  );
}

export default async function MoaPage(props: PageProps) {
  const searchParams = await props.searchParams;
  await requireMoaStaff();
  const filter = searchParams?.show ?? "all";
  const [companies, { data }] = await Promise.all([listCompanies(), db().from("moa").select("*").order("expiry_date", { ascending: true, nullsFirst: false })]);
  const names = new Map(companies.map((c) => [c.id, c.name]));
  const all = (data ?? []).map(mapMoa);
  const soon = (m: Moa) => {
    const d = daysLeft(m.expiry_date);
    return effectiveStatus(m) === "active" && d !== null && d <= SOON_DAYS;
  };
  const rows = all.filter((m) => (filter === "soon" ? soon(m) : filter === "all" ? true : effectiveStatus(m) === filter));
  const withoutMoa = companies.filter((c) => c.moa_status === "none");

  return (
    <>
      <Flash searchParams={searchParams} />
      <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-4">
        <StatCard label="Active MOAs" value={String(all.filter((m) => effectiveStatus(m) === "active").length)} />
        <StatCard label={`Expiring within ${SOON_DAYS} days`} value={String(all.filter(soon).length)} />
        <StatCard label="Expired" value={String(all.filter((m) => effectiveStatus(m) === "expired").length)} />
        <StatCard label="Companies without an MOA" value={String(withoutMoa.length)} />
      </div>

      <Card title="Memoranda of agreement">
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
              href={`/coordinator/moa?show=${key}`}
              aria-current={filter === key ? "page" : undefined}
              className={`inline-flex min-h-10 items-center rounded-full px-3 py-1.5 font-semibold ${filter === key ? "bg-navy text-white" : "border border-border bg-white text-ink hover:bg-surface"}`}
            >
              {label}
            </Link>
          ))}
        </div>
        {rows.length === 0 ? (
          <Empty>No MOAs match this filter.</Empty>
        ) : (
          <Table head={["Company", "Status", "Signed", "Expires", "Document", ""]}>
            {rows.map((m) => {
              const d = daysLeft(m.expiry_date);
              const status = effectiveStatus(m);
              return (
                <tr key={m.id}>
                  <Td className="font-medium text-ink">{names.get(m.company_id) ?? "Unknown company"}</Td>
                  <Td>
                    <Pill tone={MOA_TONE[status]}>{status.charAt(0).toUpperCase() + status.slice(1)}</Pill>
                  </Td>
                  <Td>{formatDate(m.date_signed)}</Td>
                  <Td>
                    {formatDate(m.expiry_date)}
                    {status === "active" && d !== null && <p className={`text-[11px] ${d <= SOON_DAYS ? "text-warn" : "text-muted-light"}`}>{d} days left</p>}
                  </Td>
                  <Td className="max-w-[200px] break-words text-xs">{m.document_url ?? "—"}</Td>
                  <Td>
                    <details>
                      <summary className="cursor-pointer text-xs font-semibold text-action">Edit / renew</summary>
                      <div className="mt-3 w-full rounded-xl border border-border bg-white p-4 text-left sm:w-[min(80vw,820px)]">
                        {m.notes && <p className="mb-3 text-xs text-muted">Notes: {m.notes}</p>}
                        <MoaForm moa={m} companies={companies} />
                      </div>
                    </details>
                  </Td>
                </tr>
              );
            })}
          </Table>
        )}
      </Card>

      <Card title="Add an MOA or a renewal">
        <p className="mb-4 text-xs text-muted-light">
          A renewal is a new MOA row for the same company; the company directory and student recommendations use the most recently signed one.
        </p>
        <MoaForm companies={companies} />
      </Card>
    </>
  );
}
