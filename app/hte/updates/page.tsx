import { Flash } from "@/components/ui/Form";
import { SchoolUpdates } from "@/components/practicum/StudentHome";
import { requireRole } from "@/lib/auth";
import { loadUpdates } from "@/lib/student-updates";
import type { PageProps } from "@/lib/flash";

export const dynamic = "force-dynamic";

/** Every notice for the company supervisor (the bell's "See all updates"; HF1, 2026-12-14: notices left the home page). */
export default async function HteUpdatesPage(props: PageProps) {
  const searchParams = await props.searchParams;
  const me = await requireRole("hte");
  const updates = await loadUpdates(me.id, 50);
  return (
    <>
      <Flash searchParams={searchParams} />
      <SchoolUpdates items={updates.items} unread={updates.unread} back="/hte/updates" emptyText="No notifications yet." />
    </>
  );
}
