import { Flash } from "@/components/ui/Form";
import { SchoolUpdates } from "@/components/practicum/StudentHome";
import { requireRole } from "@/lib/auth";
import { loadUpdates } from "@/lib/student-updates";
import type { PageProps } from "@/lib/flash";

export const dynamic = "force-dynamic";

/** Every notice for the adviser (the bell's "See all updates"; AD3, 2026-12-14: notices left the home page). */
export default async function FacultyUpdatesPage(props: PageProps) {
  const searchParams = await props.searchParams;
  const me = await requireRole("faculty");
  const updates = await loadUpdates(me.id, 50);
  return (
    <>
      <Flash searchParams={searchParams} />
      <SchoolUpdates items={updates.items} unread={updates.unread} back="/faculty/updates" emptyText="No notifications yet." />
    </>
  );
}
