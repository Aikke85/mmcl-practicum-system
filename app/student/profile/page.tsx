import Link from "next/link";
import { Button, Field, Flash, Input } from "@/components/ui/Form";
import { BUTTON, BUTTON_BASE } from "@/components/ui/button-styles";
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

  const phone = openForDisplay(me.phone_enc);
  const guardian = openForDisplay(me.guardian_enc);
  // Saved details show as text with an Edit button (aike, 2026-12-13); the boxes show when editing
  // or when nothing is on record yet.
  const editing = searchParams.edit === "1" || (!phone && !guardian);
  const contacts: [string, string][] = [
    ["Mobile number", phone || "Not given"],
    ["Parent or guardian", guardian || "Not given"],
  ];

  return (
    <>
      <Flash searchParams={searchParams} />
      {/* Side by side on a computer, stacked on a phone, cards the same height; larger text so the
          page doesn't look empty (aike, 2026-12-13). */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section aria-labelledby="school-record" className="flex flex-col">
          <h2 id="school-record" className="mb-1 text-xl font-bold text-ink">
            Your school record
          </h2>
          <p className="mb-4 text-sm text-muted">Set by the school. Ask your coordinator if something is wrong.</p>
          <dl className="flex-1 divide-y divide-border rounded-[8px] border border-border bg-white">
            {facts.map(([k, v]) => (
              <div key={k} className="flex flex-wrap gap-x-6 gap-y-1 px-5 py-4 text-base">
                <dt className="w-40 shrink-0 text-muted">{k}</dt>
                <dd className="min-w-0 break-words font-semibold text-ink">{v}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section aria-labelledby="contact" className="flex flex-col">
          <div className="mb-1 flex items-center justify-between gap-3">
            <h2 id="contact" className="text-xl font-bold text-ink">
              Contact details
            </h2>
            {!editing && (
              <Link href="/student/profile?edit=1" className={`${BUTTON_BASE} ${BUTTON.secondary}`}>
                Edit
              </Link>
            )}
          </div>
          <p className="mb-4 text-sm text-muted">Only you, your practicum adviser and your program&apos;s practicum coordinator can see these.</p>
          {editing ? (
            <form action={saveProfile} className="flex flex-1 flex-col gap-5 rounded-[8px] border border-border bg-white p-5 sm:p-6">
              <Field label="Mobile number">
                <Input name="phone" type="tel" autoComplete="tel" defaultValue={phone} maxLength={40} />
              </Field>
              {/* Home address removed: nobody used it (aike, 2026-12-13). */}
              <Field label="Parent or guardian and their number" hint="Needed on the liability waiver if you are under 18.">
                <Input name="guardian" defaultValue={guardian} maxLength={300} />
              </Field>
              <div className="mt-auto flex flex-wrap gap-3">
                <Button>Save</Button>
                {(phone || guardian) && (
                  // Cancel stops the change: red (aike, 2026-12-13).
                  <Link href="/student/profile" className={`${BUTTON_BASE} ${BUTTON.danger}`}>
                    Cancel
                  </Link>
                )}
              </div>
            </form>
          ) : (
            <dl className="flex-1 divide-y divide-border rounded-[8px] border border-border bg-white">
              {contacts.map(([k, v]) => (
                <div key={k} className="flex flex-wrap gap-x-6 gap-y-1 px-5 py-4 text-base">
                  <dt className="w-40 shrink-0 text-muted">{k}</dt>
                  <dd className={`min-w-0 break-words ${v === "Not given" ? "text-muted" : "font-semibold text-ink"}`}>{v}</dd>
                </div>
              ))}
            </dl>
          )}
        </section>
      </div>
    </>
  );
}
