import { redirect } from "next/navigation";
import { Button, Field, Flash, Input } from "@/components/ui/Form";
import { getCompany, getProgram } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { openForDisplay } from "@/lib/crypto";
import { ROLE_LABEL } from "@/lib/constants";
import type { PageProps } from "@/lib/flash";
import { accountFacts } from "@/lib/profile";
import { saveContactNumber } from "@/app/profile/actions";

export const dynamic = "force-dynamic";

export default async function ProfilePage(props: PageProps) {
  const searchParams = await props.searchParams;
  const me = await requireRole("student", "faculty", "coordinator", "hte", "admin", "ospge");
  if (me.role === "student") redirect("/student/profile");
  const [program, company] = await Promise.all([getProgram(me.program_id), getCompany(me.company_id)]);
  const facts = accountFacts({
    role: me.role,
    roleLabel: ROLE_LABEL[me.role],
    full_name: me.full_name,
    email: me.email,
    position: me.position,
    programName: program?.name ?? null,
    companyName: company?.name ?? null,
  });

  return (
    <>
      <Flash searchParams={searchParams} />
      <section aria-labelledby="account" className="max-w-3xl">
        <h2 id="account" className="mb-1 text-lg font-bold text-ink">
          Your account
        </h2>
        <p className="mb-3 text-sm text-muted">Set by the school. Ask an administrator if something is wrong.</p>
        <dl className="divide-y divide-border rounded-[8px] border border-border bg-white">
          {facts.map(([k, v]) => (
            <div key={k} className="flex flex-wrap gap-x-6 gap-y-0.5 px-4 py-3 text-sm">
              <dt className="w-40 shrink-0 text-muted">{k}</dt>
              <dd className="min-w-0 font-medium text-ink">{v}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="contact" className="max-w-3xl">
        <h2 id="contact" className="mb-1 text-lg font-bold text-ink">
          Contact number
        </h2>
        <p className="mb-3 text-sm text-muted">Stored encrypted. Leave it empty to remove it.</p>
        <form action={saveContactNumber} className="grid gap-4 rounded-[8px] border border-border bg-white p-4 sm:p-5 md:grid-cols-2">
          <Field label="Contact number" hint="Digits, spaces and + ( ) - only.">
            <Input name="phone" type="tel" autoComplete="tel" defaultValue={openForDisplay(me.phone_enc)} maxLength={40} />
          </Field>
          <div className="md:col-span-2">
            <Button>Save contact number</Button>
          </div>
        </form>
      </section>
    </>
  );
}
