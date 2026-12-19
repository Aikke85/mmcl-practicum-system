import { Flash } from "@/components/ui/Form";
import { SchoolUpdates } from "@/components/practicum/StudentHome";
import { requireRole } from "@/lib/auth";
import { loadUpdates } from "@/lib/student-updates";
import type { PageProps } from "@/lib/flash";

export const dynamic = "force-dynamic";

/** Every notice and announcement for the student (the bell's "See all updates"). */
export default async function StudentUpdatesPage(props: PageProps) {
  const searchParams = await props.searchParams;
  const me = await requireRole("student");
  const updates = await loadUpdates(me.id, 50);
  return (
    <>
      <Flash searchParams={searchParams} />
      <SchoolUpdates items={updates.items} unread={updates.unread} />
    </>
  );
}
