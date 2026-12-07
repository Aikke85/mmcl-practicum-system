import { Card } from "@/components/ui/Card";
import { Button, Field, Flash, Input, Select, Textarea } from "@/components/ui/Form";
import { KeepDraft } from "@/components/ui/KeepDraft";
import { Announcements } from "@/components/practicum/Announcements";
import { requireRole } from "@/lib/auth";
import { getCurrentTerm } from "@/lib/practicum";
import { listPlacements } from "@/lib/lists";
import type { PageProps } from "@/lib/flash";
import { postTraineeAnnouncement } from "@/app/hte/actions";

export const dynamic = "force-dynamic";

/** Company supervisor: announce to all their trainees or to one (DUR-22). */
export default async function HteAnnouncementsPage(props: PageProps) {
  const searchParams = await props.searchParams;
  const me = await requireRole("hte");
  const term = await getCurrentTerm();
  const trainees = (term && me.rep_id ? await listPlacements(term.id, { repId: me.rep_id }) : []).filter((r) => r.status !== "withdrawn");
  return (
    <>
      <Flash searchParams={searchParams} />
      <Card title="Announce to my trainees">
        <p className="mb-4 text-xs text-muted-light">
          Goes to the trainees you choose. They see it on their dashboard and get a notification. They can&apos;t reply here.
        </p>
        <form action={postTraineeAnnouncement} className="space-y-3">
          <KeepDraft id="trainee-announcement" />
          <Field label="To">
            <Select name="to" defaultValue="all">
              <option value="all">All my trainees ({trainees.length})</option>
              {trainees.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.student.full_name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Title">
            <Input name="title" required maxLength={150} placeholder="e.g. No work on Friday, company holiday" />
          </Field>
          <Field label="Details">
            <Textarea name="body" rows={4} maxLength={2000} />
          </Field>
          <Button pendingText="Sending…" confirm="Send this announcement now? It can't be recalled.">
            Send
          </Button>
        </form>
      </Card>
      <Announcements author={me.id} title="Sent announcements" limit={20} />
    </>
  );
}
