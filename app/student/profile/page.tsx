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
  const facts: [string, string][] = [
    ["Name", me.full_name],
    ["Email", me.email],
    ["Student number", me.student_no ?? "Not recorded"],
    ["Program", program ? program.name : "Not recorded"],
    ["Section", me.section ?? "Not recorded"],
  ];

  return (
    <>
      <Flash searchParams={searchParams} />
      {/* Side by side on a computer, stacked on a phone (aike, 2026-12-13: the page looked left-heavy). */}
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <section aria-labelledby="school-record">
          <h2 id="school-record" className="mb-1 text-lg font-bold text-ink">
            Your school record
          </h2>
          <p className="mb-3 text-sm text-muted">Set by the school. Ask your coordinator if something is wrong.</p>
          <dl className="divide-y divide-border rounded-[8px] border border-border bg-white">
            {facts.map(([k, v]) => (
              <div key={k} className="flex flex-wrap gap-x-6 gap-y-0.5 px-4 py-3 text-sm">
                <dt className="w-32 shrink-0 text-muted">{k}</dt>
                <dd className="min-w-0 font-medium text-ink">{v}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section aria-labelledby="contact">
          <h2 id="contact" className="mb-1 text-lg font-bold text-ink">
            Contact details
          </h2>
          <p className="mb-3 text-sm text-muted">Only you, your practicum adviser and your program&apos;s practicum coordinator can see these.</p>
          <form action={saveProfile} className="grid gap-4 rounded-[8px] border border-border bg-white p-4 sm:p-5">
            <Field label="Mobile number">
              <Input name="phone" type="tel" autoComplete="tel" defaultValue={openForDisplay(me.phone_enc)} maxLength={40} />
            </Field>
            {/* Home address removed: nobody used it (aike, 2026-12-13). */}
            <Field label="Parent or guardian and their number" hint="Needed on the liability waiver if you are under 18.">
              <Input name="guardian" defaultValue={openForDisplay(me.guardian_enc)} maxLength={300} />
            </Field>
            <div>
              <Button>Save contact details</Button>
            </div>
          </form>
        </section>
      </div>
    </>
  );
}
