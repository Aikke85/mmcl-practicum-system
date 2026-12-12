import "server-only";
import { db, getProfilesByUserIds } from "@/lib/db";
import { MESSAGING_ENABLED } from "@/lib/constants";

/** One line in the student's notices: a notification, or an announcement shown once with its sender. */
export type Update = { id: string; at: string; title: string; body: string | null; from: string | null; link: string | null; unread: boolean };

/**
 * Notifications and announcements for one user, merged into one list by date (newest first).
 * Moved from the student Home page (walkthrough with aike, 2026-12-12): the notices now live
 * in the bell's pop-up (unread only) and on /student/updates (all of them).
 */
export async function loadUpdates(userId: string, limit: number, unreadOnly = false): Promise<{ items: Update[]; unread: number }> {
  let notesQuery = db().from("notification").select("*").eq("user_id", userId).order("created_at", { ascending: false }).limit(limit * 2);
  if (unreadOnly) notesQuery = notesQuery.is("read_at", null);
  const [{ data: notes }, { data: anns }, { count: unread }] = await Promise.all([
    notesQuery,
    db().from("announcement").select("*").contains("recipients", [userId]).order("created_at", { ascending: false }).limit(limit),
    (() => {
      let q = db().from("notification").select("notification_id", { count: "exact", head: true }).eq("user_id", userId).is("read_at", null);
      // Same rule as the bell count: old message notifications don't count while Messages are off.
      if (!MESSAGING_ENABLED) q = q.or("link.is.null,link.not.like./messages*");
      return q;
    })(),
  ]);
  const authors = new Map((await getProfilesByUserIds((anns ?? []).map((a) => a.author_id as string))).map((p) => [p.id, p.full_name]));
  const visibleNotes = (notes ?? []).filter((n) => MESSAGING_ENABLED || !n.link?.startsWith("/messages"));
  // Every announcement also sends a notification with the same title; show it once, with its sender,
  // and take its read state from that notification.
  const annTitles = new Set((anns ?? []).map((a) => a.title as string));
  const items: Update[] = [
    ...(anns ?? []).map((a) => {
      const twin = visibleNotes.find((n) => n.title === a.title);
      return {
        id: `a-${a.announcement_id}`,
        at: a.created_at as string,
        title: a.title as string,
        body: (a.body as string | null) ?? null,
        from: `From ${authors.get(a.author_id as string) ?? "your school"}`,
        link: null,
        unread: twin ? !twin.read_at : false,
      };
    }),
    ...visibleNotes
      .filter((n) => !annTitles.has(n.title))
      .map((n) => ({ id: `n-${n.notification_id}`, at: n.created_at as string, title: n.title as string, body: (n.body as string | null) ?? null, from: null, link: (n.link as string | null) ?? null, unread: !n.read_at })),
  ]
    .filter((u) => !unreadOnly || u.unread)
    .sort((x, y) => y.at.localeCompare(x.at))
    .slice(0, limit);
  return { items, unread: unread ?? 0 };
}
