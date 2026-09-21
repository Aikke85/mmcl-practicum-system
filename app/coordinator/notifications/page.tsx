"use client";

import { useMemo, useState, type FormEvent } from "react";
import {
  Bell, ClipboardCheck, Eye, LayoutDashboard, Pencil, Plus, Search,
  ShieldCheck, Trash2, UserCog, Users, X,
} from "lucide-react";
import { AppShell, type NavItem } from "@/components/layout/AppShell";
import { Card, StatCard } from "@/components/ui/Card";
import { Pill } from "@/components/ui/Pill";
import { COORDINATOR } from "@/lib/data";

type Recipient = "All students" | "Practicum coordinators";
type Priority = "Normal" | "Important" | "Urgent";
type AnnouncementStatus = "Published" | "Draft" | "Archived";
type Announcement = { id: number; title: string; content: string; recipient: Recipient; priority: Priority; status: AnnouncementStatus; publicationDate: string };
type AnnouncementForm = Pick<Announcement, "title" | "content" | "recipient" | "priority">;

const NAV: NavItem[] = [
  { label: "Dashboard", href: "/coordinator", icon: LayoutDashboard, mobile: true },
  { label: "Students", href: "/coordinator/students", icon: Users, mobile: true },
  { label: "Requirements", href: "/coordinator/requirements", icon: ClipboardCheck },
  { label: "Faculty Assignment", href: "/coordinator/faculty", icon: UserCog, mobile: true },
  { label: "Notifications", href: "/coordinator/notifications", icon: Bell },
  { label: "Export Eligibility", href: "/coordinator/export", icon: ShieldCheck, mobile: true },
];

const INITIAL_ANNOUNCEMENTS: Announcement[] = [
  { id: 1, title: "Practicum orientation schedule", content: "The practicum orientation will be held on July 12 at 9:00 AM in the CCIS laboratory.", recipient: "All students", priority: "Important", status: "Published", publicationDate: "Jul 5, 2026" },
  { id: 2, title: "Q3 supervision reports", content: "Please submit your Q3 supervision reports by July 10 for coordinator review.", recipient: "Practicum coordinators", priority: "Normal", status: "Published", publicationDate: "Jul 3, 2026" },
];
const PRIORITY_TONES: Record<Priority, "neutral" | "amber" | "red"> = { Normal: "neutral", Important: "amber", Urgent: "red" };
const EMPTY_FORM: AnnouncementForm = { title: "", content: "", recipient: "All students", priority: "Normal" };

export default function CoordinatorNotificationsPage() {
  const [announcements, setAnnouncements] = useState(INITIAL_ANNOUNCEMENTS);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [showArchived, setShowArchived] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const visibleAnnouncements = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return announcements.filter((announcement) => {
      const matchesArchive = showArchived ? announcement.status === "Archived" : announcement.status !== "Archived";
      const matchesQuery = !normalizedQuery || [announcement.title, announcement.content, announcement.recipient].some((value) => value.toLowerCase().includes(normalizedQuery));
      return matchesArchive && matchesQuery;
    });
  }, [announcements, query, showArchived]);
  const publishedCount = announcements.filter((item) => item.status === "Published").length;

  function openCreateForm() {
    setEditingId(null); setForm(EMPTY_FORM); setError(""); setIsFormOpen(true);
  }
  function openEditForm(announcement: Announcement) {
    setEditingId(announcement.id); setForm({ title: announcement.title, content: announcement.content, recipient: announcement.recipient, priority: announcement.priority }); setError(""); setIsFormOpen(true);
  }
  function saveAnnouncement(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!form.title.trim() || !form.content.trim() || !form.recipient) {
      setError("Title, content, and recipient group are required."); return;
    }
    if (editingId !== null) {
      setAnnouncements((current) => current.map((item) => item.id === editingId ? { ...item, ...form, title: form.title.trim(), content: form.content.trim(), status: "Published" } : item));
    } else {
      setAnnouncements((current) => [{ id: Date.now(), ...form, title: form.title.trim(), content: form.content.trim(), status: "Published", publicationDate: "Today" }, ...current]);
    }
    setIsFormOpen(false); setNotice("Announcement published successfully."); setError("");
  }
  function archiveAnnouncement(id: number) {
    setAnnouncements((current) => current.map((item) => item.id === id ? { ...item, status: "Archived" } : item)); setNotice("Announcement archived.");
  }
  function deleteAnnouncement(id: number) {
    setAnnouncements((current) => current.filter((item) => item.id !== id)); setNotice("Announcement deleted.");
  }

  return (
    <AppShell items={NAV} roleTag="Coordinator Portal" title="Notifications" name={COORDINATOR.name} sub={COORDINATOR.sub}>
      <div className="flex justify-end">
        <button type="button" onClick={openCreateForm} className="inline-flex items-center justify-center gap-2 rounded-[10px] bg-brand px-3.5 py-2.5 text-xs font-semibold text-white hover:opacity-90"><Plus size={15} /> Create announcement</button>
      </div>
      {notice && <div role="status" className="flex items-center justify-between gap-3 rounded-xl bg-info-soft px-4 py-3 text-xs text-info"><span>{notice}</span><button type="button" onClick={() => setNotice("")} aria-label="Dismiss notice"><X size={15} /></button></div>}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-5"><StatCard label="Published announcements" value={String(publishedCount)} hint="Visible to intended recipients" /><StatCard label="Active announcements" value={String(visibleAnnouncements.length)} hint="Available in the current view" /></div>
      <Card title="Announcement list" action={<span className="text-xs text-muted-light">{visibleAnnouncements.length} records</span>}>
        <div className="mb-5 grid grid-cols-1 gap-3 md:grid-cols-[minmax(0,1fr)_160px]"><label className="relative block"><span className="sr-only">Search announcements</span><Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-light" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search title, content, or recipient" className="h-10 w-full rounded-[10px] border border-border bg-white pl-9 pr-3 text-sm text-ink outline-none focus:border-brand" /></label><select value={showArchived ? "Archived" : "Active"} onChange={(event) => setShowArchived(event.target.value === "Archived")} className="h-10 rounded-[10px] border border-border bg-white px-3 text-sm text-ink outline-none focus:border-brand"><option>Active</option><option>Archived</option></select></div>
        {visibleAnnouncements.length > 0 ? visibleAnnouncements.map((announcement) => <div key={announcement.id} className="mb-3 rounded-xl border border-border p-4 last:mb-0"><div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between"><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><h3 className="text-sm font-semibold text-ink">{announcement.title}</h3><Pill tone={PRIORITY_TONES[announcement.priority]}>{announcement.priority}</Pill><Pill tone={announcement.status === "Published" ? "green" : "neutral"}>{announcement.status}</Pill></div><p className="mt-2 line-clamp-2 text-xs leading-5 text-muted">{announcement.content}</p><div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted-light"><span>To: {announcement.recipient}</span><span>{announcement.publicationDate}</span></div></div><div className="flex shrink-0 items-center gap-1 border-t border-border pt-3 lg:border-0 lg:pt-0"><button type="button" onClick={() => openEditForm(announcement)} title="Edit announcement" aria-label={`Edit ${announcement.title}`} className="rounded-lg p-2 text-muted-light hover:bg-surface hover:text-brand"><Pencil size={15} /></button>{announcement.status !== "Archived" && <button type="button" onClick={() => archiveAnnouncement(announcement.id)} title="Archive announcement" aria-label={`Archive ${announcement.title}`} className="rounded-lg p-2 text-muted-light hover:bg-surface hover:text-brand"><Eye size={15} /></button>}<button type="button" onClick={() => deleteAnnouncement(announcement.id)} title="Delete announcement" aria-label={`Delete ${announcement.title}`} className="rounded-lg p-2 text-muted-light hover:bg-brand-soft hover:text-brand"><Trash2 size={15} /></button></div></div></div>) : <div className="rounded-xl border border-dashed border-border px-4 py-12 text-center"><Bell size={20} className="mx-auto text-muted-light" /><p className="mt-3 text-sm font-medium text-ink">No {showArchived ? "archived" : "active"} announcements</p><p className="mt-1 text-xs text-muted">Create an announcement to share practicum updates.</p></div>}
      </Card>
      {isFormOpen && <div className="fixed inset-0 z-30 flex items-end justify-center bg-ink/20 p-0 sm:items-center sm:p-6"><div className="max-h-[92vh] w-full overflow-y-auto rounded-t-2xl border border-border bg-white p-5 shadow-sm sm:max-w-2xl sm:rounded-2xl sm:p-6"><div className="flex items-start justify-between gap-4 border-b border-border pb-4"><div><p className="text-sm font-medium text-brand">Coordinator announcement</p><h2 className="mt-1 text-xl font-semibold text-ink">{editingId === null ? "Create announcement" : "Edit announcement"}</h2></div><button type="button" onClick={() => setIsFormOpen(false)} aria-label="Close announcement form" className="rounded-lg p-2 text-muted-light hover:bg-surface hover:text-ink"><X size={18} /></button></div><form onSubmit={saveAnnouncement} className="mt-5 space-y-4"><label className="block"><span className="text-xs font-semibold text-ink">Announcement title</span><input value={form.title} onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))} placeholder="e.g. Practicum orientation schedule" className="mt-1.5 h-11 w-full rounded-[10px] border border-border px-3 text-sm text-ink outline-none focus:border-brand" /></label><label className="block"><span className="text-xs font-semibold text-ink">Announcement content</span><textarea value={form.content} onChange={(event) => setForm((current) => ({ ...current, content: event.target.value }))} rows={5} placeholder="Write the information recipients need to know..." className="mt-1.5 w-full resize-y rounded-[10px] border border-border px-3 py-2.5 text-sm text-ink outline-none focus:border-brand" /></label><div className="grid grid-cols-1 gap-4 sm:grid-cols-2"><label className="block"><span className="text-xs font-semibold text-ink">Recipient group</span><select value={form.recipient} onChange={(event) => setForm((current) => ({ ...current, recipient: event.target.value as Recipient }))} className="mt-1.5 h-11 w-full rounded-[10px] border border-border bg-white px-3 text-sm text-ink outline-none focus:border-brand"><option>All students</option><option>Practicum coordinators</option></select></label><label className="block"><span className="text-xs font-semibold text-ink">Priority</span><select value={form.priority} onChange={(event) => setForm((current) => ({ ...current, priority: event.target.value as Priority }))} className="mt-1.5 h-11 w-full rounded-[10px] border border-border bg-white px-3 text-sm text-ink outline-none focus:border-brand"><option>Normal</option><option>Important</option><option>Urgent</option></select></label></div>{error && <p role="alert" className="rounded-lg bg-brand-soft px-3 py-2 text-xs text-brand">{error}</p>}<div className="flex justify-end gap-2 border-t border-border pt-4"><button type="button" onClick={() => setIsFormOpen(false)} className="rounded-[10px] border border-border px-3 py-2.5 text-xs font-semibold text-muted hover:border-brand hover:text-brand">Cancel</button><button type="submit" className="rounded-[10px] bg-brand px-3 py-2.5 text-xs font-semibold text-white hover:opacity-90">Publish announcement</button></div></form></div></div>}
    </AppShell>
  );
}
