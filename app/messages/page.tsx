import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { Button, Empty, Flash, Textarea } from "@/components/ui/Form";
import { createAdminClient } from "@/utils/supabase/admin";
import { requireRole } from "@/lib/auth";
import { getContacts } from "@/lib/contacts";
import { ROLE_LABEL } from "@/lib/constants";
import { formatDateTime, type PageProps } from "@/lib/flash";
import { sendMessage } from "@/app/actions";
import type { Message } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function MessagesPage(props: PageProps) {
  const searchParams = await props.searchParams;
  const me = await requireRole("student", "faculty", "coordinator", "hte", "admin", "ospge");
  const contacts = await getContacts(me);
  const other = contacts.find((c) => c.id === searchParams?.with) ?? null;
  const db = createAdminClient();

  let thread: Message[] = [];
  if (other) {
    const { data } = await db
      .from("message")
      .select("*")
      .or(`and(sender_id.eq.${me.id},recipient_id.eq.${other.id}),and(sender_id.eq.${other.id},recipient_id.eq.${me.id})`)
      .order("created_at");
    thread = (data ?? []).map((m) => ({ ...m, id: m.message_id })) as Message[];
    await db.from("message").update({ read_at: new Date().toISOString() }).eq("sender_id", other.id).eq("recipient_id", me.id).is("read_at", null);
  }

  const { data: unreadRows } = await db.from("message").select("sender_id").eq("recipient_id", me.id).is("read_at", null);
  const unreadFrom = new Map<string, number>();
  for (const r of unreadRows ?? []) unreadFrom.set(r.sender_id as string, (unreadFrom.get(r.sender_id as string) ?? 0) + 1);

  return (
    <>
      <Flash searchParams={searchParams} />
      <div className="grid gap-5 lg:grid-cols-3">
        {/* On a phone an open conversation takes the screen; "All contacts" goes back to the list. */}
        <Card title="Contacts" className={`lg:col-span-1 ${other ? "hidden lg:block" : ""}`}>
          {contacts.length === 0 ? (
            <Empty>No contacts yet. Contacts appear once you are assigned.</Empty>
          ) : (
            <ul className="max-h-[520px] space-y-1 overflow-y-auto">
              {contacts.map((c) => (
                <li key={c.id}>
                  <Link
                    href={`/messages?with=${c.id}`}
                    className={`flex items-center justify-between rounded-lg px-3 py-2 text-sm ${
                      c.id === other?.id ? "bg-action-soft text-action" : "hover:bg-surface"
                    }`}
                  >
                    <span className="min-w-0">
                      <span className="block truncate font-medium">{c.full_name}</span>
                      <span className="block truncate text-[11px] text-muted-light">{ROLE_LABEL[c.role]}</span>
                    </span>
                    {unreadFrom.get(c.id) ? (
                      <span className="ml-2 rounded-full bg-action px-1.5 text-[10px] font-bold text-white">{unreadFrom.get(c.id)}</span>
                    ) : null}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card title={other ? other.full_name : "Conversation"} className="lg:col-span-2">
          {!other ? (
            <Empty>Choose a contact to read or send messages.</Empty>
          ) : (
            <>
              <Link href="/messages" className="-mt-1 mb-3 inline-flex min-h-10 items-center text-xs font-semibold text-info lg:hidden">
                ← All contacts
              </Link>
              {/* Newest message first in a reversed column, so the scroller opens at the latest message. */}
              <div className="mb-4 flex max-h-[60dvh] flex-col-reverse gap-3 overflow-y-auto lg:max-h-[420px]">
                {thread.length === 0 && <Empty>No messages yet.</Empty>}
                {[...thread].reverse().map((m) => (
                  <div key={m.id} className={`flex ${m.sender_id === me.id ? "justify-end" : "justify-start"}`}>
                    <div className={`max-w-[80%] rounded-xl px-3.5 py-2 text-sm ${m.sender_id === me.id ? "bg-navy text-white" : "bg-surface text-ink"}`}>
                      <p className="whitespace-pre-wrap">{m.body}</p>
                      <p className={`mt-1 text-[10px] ${m.sender_id === me.id ? "text-white/60" : "text-muted-light"}`}>{formatDateTime(m.created_at)}</p>
                    </div>
                  </div>
                ))}
              </div>
              <form action={sendMessage} className="flex items-end gap-2">
                <input type="hidden" name="to" value={other.id} />
                <Textarea aria-label="Message" name="body" rows={2} placeholder="Write a message" required maxLength={4000} />
                <Button pendingText="Sending…">Send</Button>
              </form>
            </>
          )}
        </Card>
      </div>
    </>
  );
}
