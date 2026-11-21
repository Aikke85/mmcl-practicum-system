import { Card } from "@/components/ui/Card";
import { Button, Field, Flash, Input, Textarea } from "@/components/ui/Form";
import { KeepDraft } from "@/components/ui/KeepDraft";
import { Announcements } from "@/components/practicum/Announcements";
import { requireRole } from "@/lib/auth";
import type { PageProps } from "@/lib/flash";
import { postAdviseeAnnouncement } from "@/app/faculty/actions";

export const dynamic = "force-dynamic";

export default async function FacultyAnnouncementsPage(props: PageProps) {
  const searchParams = await props.searchParams;
  const me = await requireRole("faculty");
  return (
    <>
      <Flash searchParams={searchParams} />
      <Card title="Announce to my advisees">
        <p className="mb-4 text-xs text-muted-light">Goes to every student assigned to you this term. They see it on their dashboard and get a notification.</p>
        <form action={postAdviseeAnnouncement} className="space-y-3">
          <KeepDraft id="announcement" />
          <Field label="Title">
            <Input name="title" required maxLength={150} placeholder="e.g. Company visit schedule next week" />
          </Field>
          <Field label="Details">
            <Textarea name="body" rows={4} maxLength={2000} />
          </Field>
          <Button pendingText="Sending…" confirm="Send this announcement to all your advisees now? It can't be recalled.">Send</Button>
        </form>
      </Card>
      <Announcements author={me.id} title="Sent announcements" limit={20} />
    </>
  );
}
