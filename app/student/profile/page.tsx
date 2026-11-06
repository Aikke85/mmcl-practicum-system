import { Card } from "@/components/ui/Card";
import { Button, Field, Flash, Input } from "@/components/ui/Form";
import { getProgram } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { openForDisplay } from "@/lib/crypto";
import type { PageProps } from "@/lib/flash";
import { saveProfile } from "@/app/student/actions";

export const dynamic = "force-dynamic";

export default async function StudentProfilePage(props: PageProps) {
  const searchParams = await props.searchParams;
  const me = await requireRole("student");
  const program = await getProgram(me.program_id);

  return (
    <>
      <Flash searchParams={searchParams} />
      <Card title="Profile">
        <dl className="mb-6 grid gap-3 text-sm sm:grid-cols-3">
          <div>
            <dt className="text-[11px] text-muted-light">Name</dt>
            <dd>{me.full_name}</dd>
          </div>
          <div>
            <dt className="text-[11px] text-muted-light">Email</dt>
            <dd>{me.email}</dd>
          </div>
          <div>
            <dt className="text-[11px] text-muted-light">Student number · Program</dt>
            <dd>
              {me.student_no ?? "—"} · {program ? `${program.code}` : "No program"}
            </dd>
          </div>
        </dl>
        <form action={saveProfile} className="grid gap-4 md:grid-cols-2">
          <Field label="Section">
            <Input name="section" defaultValue={me.section ?? ""} maxLength={40} />
          </Field>
          <Field label="Mobile number" hint="Stored encrypted. Only you and the practicum staff can see it.">
            <Input name="phone" defaultValue={openForDisplay(me.phone_enc)} maxLength={40} />
          </Field>
          <Field label="Home address" hint="Stored encrypted.">
            <Input name="address" defaultValue={openForDisplay(me.address_enc)} maxLength={300} />
          </Field>
          <Field label="Parent or guardian and contact" hint="Stored encrypted. Needed for the liability waiver of minors.">
            <Input name="guardian" defaultValue={openForDisplay(me.guardian_enc)} maxLength={300} />
          </Field>
          <div>
            <Button>Save profile</Button>
          </div>
        </form>
      </Card>
    </>
  );
}
