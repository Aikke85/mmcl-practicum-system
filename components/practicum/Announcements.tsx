import { Megaphone } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Empty } from "@/components/ui/Form";
import { db, getProfilesByUserIds } from "@/lib/db";
import { formatDateTime } from "@/lib/flash";
import type { Announcement } from "@/lib/types";

type Row = Announcement & { author: string };

async function load(filter: { recipient?: string; author?: string }, limit: number): Promise<Row[]> {
  let q = db().from("announcement").select("*").order("created_at", { ascending: false }).limit(limit);
  if (filter.recipient) q = q.contains("recipients", [filter.recipient]);
  if (filter.author) q = q.eq("author_id", filter.author);
  const { data } = await q;
  const rows = data ?? [];
  const authors = new Map((await getProfilesByUserIds(rows.map((r) => r.author_id as string))).map((p) => [p.id, p.full_name]));
  return rows.map((r) => ({
    id: r.announcement_id,
    author_id: r.author_id,
    title: r.title,
    body: r.body ?? null,
    audience: r.audience,
    created_at: r.created_at,
    author: authors.get(r.author_id) ?? "Unknown",
  }));
}

/** Announcements sent to a user (recipient) or posted by a user (author). */
export async function Announcements({
  recipient,
  author,
  title = "Announcements",
  limit = 5,
  className = "",
}: {
  recipient?: string;
  author?: string;
  title?: string;
  limit?: number;
  className?: string;
}) {
  const items = await load({ recipient, author }, limit);
  return (
    <Card title={title} className={className}>
      {items.length === 0 ? (
        <Empty>No announcements yet.</Empty>
      ) : (
        <ul className="space-y-4">
          {items.map((a) => (
            <li key={a.id} className="flex items-start gap-3">
              <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-info-soft text-info">
                <Megaphone size={14} />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium text-ink">{a.title}</p>
                {a.body && <p className="mt-0.5 whitespace-pre-wrap text-xs text-muted">{a.body}</p>}
                <p className="mt-0.5 text-[11px] text-muted-light">
                  {author ? `To ${a.audience}` : a.author} · {formatDateTime(a.created_at)}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
