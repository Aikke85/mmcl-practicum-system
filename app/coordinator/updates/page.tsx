import { Flash } from "@/components/ui/Form";
import { SchoolUpdates } from "@/components/practicum/StudentHome";
import { requirePortalStaff } from "@/lib/auth";
import { loadUpdates } from "@/lib/student-updates";
import type { PageProps } from "@/lib/flash";

export const dynamic = "force-dynamic";

/** Every notice for coordinator, admin and OSPGE staff (the bell's "See all updates"; 2026-12-23: notices left the coordinator home page). */
export default async function CoordinatorUpdatesPage(props: PageProps) {
  const searchParams = await props.searchParams;
  const me = await requirePortalStaff();
  const updates = await loadUpdates(me.id, 50);
  return (
    <>
      <Flash searchParams={searchParams} />
      <SchoolUpdates items={updates.items} unread={updates.unread} back="/coordinator/updates" emptyText="No notifications yet." />
    </>
  );
}
