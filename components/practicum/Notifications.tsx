import { Bell } from "lucide-react";
import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { Button, Empty } from "@/components/ui/Form";
import { createAdminClient } from "@/utils/supabase/admin";
import { markNotificationsRead } from "@/app/actions";
import { formatDateTime } from "@/lib/flash";
import { MESSAGING_ENABLED } from "@/lib/constants";
import type { Notification } from "@/lib/types";

export async function Notifications({ userId, back, className = "" }: { userId: string; back: string; className?: string }) {
  const { data } = await createAdminClient()
    .from("notification")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(8);
  // Old "New message from…" notifications are hidden while Messages are turned off.
  const items: Notification[] = (data ?? [])
    .map((n) => ({ ...n, id: n.notification_id }))
    .filter((n) => MESSAGING_ENABLED || !n.link?.startsWith("/messages"));
  const unread = items.some((n) => !n.read_at);

  return (
    <Card
      id="notifications"
      title="Notifications"
      className={className}
      action={
        unread ? (
          <form action={markNotificationsRead}>
            <input type="hidden" name="back" value={back} />
            <Button variant="secondary" pendingText="Marking…" className="min-h-11 sm:!min-h-9 !px-3 !py-1 text-xs">
              Mark all read
            </Button>
          </form>
        ) : undefined
      }
    >
      {items.length === 0 ? (
        <Empty>No notifications yet.</Empty>
      ) : (
        <ul className="space-y-3">
          {items.map((n) => (
            <li key={n.id} className="flex items-start gap-3">
              <div
                className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                  n.read_at ? "bg-surface text-muted-light" : "bg-action-soft text-action"
                }`}
              >
                <Bell size={14} />
              </div>
              <div className="min-w-0">
                <p className={`text-xs leading-snug text-ink ${n.read_at ? "font-medium" : "font-semibold"}`}>
                  {!n.read_at && <span className="sr-only">Unread: </span>}
                  {n.link?.startsWith("/api/") ? (
                    // File downloads (for example a blank form a coordinator sent) are plain links, not page navigation.
                    <a href={n.link} className="hover:underline">
                      {n.title}
                    </a>
                  ) : n.link ? (
                    <Link href={n.link} className="hover:underline">
                      {n.title}
                    </Link>
                  ) : (
                    n.title
                  )}
                </p>
                {n.body && <p className="mt-0.5 line-clamp-2 text-[11px] text-muted">{n.body}</p>}
                <p className="mt-0.5 text-[11px] text-muted-light">{formatDateTime(n.created_at)}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
