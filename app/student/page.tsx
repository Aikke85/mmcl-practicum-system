import { Empty, Flash } from "@/components/ui/Form";
import { db, getProfilesByUserIds } from "@/lib/db";
import { MESSAGING_ENABLED, PHASES } from "@/lib/constants";
import { phaseLocks } from "@/lib/practicum";
import { getStudentBundle } from "@/lib/student";
import { NowBlock, PracticumSteps, ReturnedStrip, SchoolUpdates, nextAction, type Update } from "@/components/practicum/StudentHome";
import type { PageProps } from "@/lib/flash";
import type { Phase, PlacementStatus } from "@/lib/types";

export const dynamic = "force-dynamic";

/** The earliest phase a placement status points to. Statuses are set by hand by the coordinator. */
const STATUS_PHASE: Partial<Record<PlacementStatus, Phase>> = {
  pending: "pre",
  endorsed: "pre",
  deployed: "deployment",
  completed: "evaluation",
  not_completed: "evaluation",
};

/** Notifications and announcements for the student, merged into one list by date. */
async function loadUpdates(userId: string, limit: number): Promise<{ items: Update[]; unread: number }> {
  const [{ data: notes }, { data: anns }, { count: unread }] = await Promise.all([
    db().from("notification").select("*").eq("user_id", userId).order("created_at", { ascending: false }).limit(limit),
    db().from("announcement").select("*").contains("recipients", [userId]).order("created_at", { ascending: false }).limit(limit),
    (() => {
      let q = db().from("notification").select("notification_id", { count: "exact", head: true }).eq("user_id", userId).is("read_at", null);
      // Same rule as the bell: old message notifications don't count while Messages are off.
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
    .sort((x, y) => y.at.localeCompare(x.at))
    .slice(0, limit);
  return { items, unread: unread ?? 0 };
}

export default async function StudentDashboard(props: PageProps) {
  const searchParams = await props.searchParams;
  const { me, bundle } = await getStudentBundle();

  if (!bundle) {
    return <Empty>No practicum term is open yet. Your coordinator will set one up.</Empty>;
  }

  const showAllSteps = searchParams.steps === "all";
  const showAllUpdates = searchParams.updates === "all";
  const returned = bundle.requirements.filter((r) => r.latest?.status === "rejected");
  // The phase shown follows the placement status the coordinator sets (option 2, aike 2026-11-16):
  // from that phase on, the first one with unfinished steps. Earlier unfinished items stay listed on top.
  const used = PHASES.filter((p) => bundle.steps.some((s) => s.phase === p));
  const statusFloor = STATUS_PHASE[bundle.placement.status] ?? "pre";
  const fromStatus = used.slice(Math.max(0, used.findIndex((p) => PHASES.indexOf(p) >= PHASES.indexOf(statusFloor))));
  const current = fromStatus.find((p) => bundle.steps.some((s) => s.phase === p && !s.done)) ?? fromStatus.at(-1) ?? used.at(-1);
  const doc = new Map(bundle.requirements.filter((r) => r.latest).map((r) => [r.requirement.id, r.latest!.status]));
  const locks = phaseLocks(bundle.requirements, bundle.program?.phase_lock ?? false);
  const uploadsOpen = bundle.requirements.some((r) => r.latest?.status !== "approved" && r.latest?.status !== "pending" && !locks.has(r.requirement.phase));
  const updates = await loadUpdates(me.id, showAllUpdates ? 30 : 6);

  return (
    <>
      <Flash searchParams={searchParams} />
      <NowBlock b={bundle} current={current} action={nextAction(bundle, current, returned)} uploadsOpen={uploadsOpen} />
      <ReturnedStrip items={returned} />

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-[1.5fr_1fr]">
        <section aria-labelledby="your-practicum">
          <h2 id="your-practicum" className="mb-4 text-lg font-bold text-ink">
            Your practicum
          </h2>
          <PracticumSteps steps={bundle.steps} current={current} doc={doc} showAll={showAllSteps} />
        </section>
        {/* The bell in the top bar links here (/student#notifications). */}
        <section id="notifications" aria-labelledby="from-school" className="scroll-mt-24">
          <h2 id="from-school" className="mb-1 text-lg font-bold text-ink">
            From your school
          </h2>
          <SchoolUpdates items={updates.items} unread={updates.unread} showAll={showAllUpdates} />
        </section>
      </div>
    </>
  );
}
