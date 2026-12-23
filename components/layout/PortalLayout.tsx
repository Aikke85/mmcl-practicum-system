import { RoleShell } from "@/components/layout/RoleShell";
import { createAdminClient } from "@/utils/supabase/admin";
import { MESSAGING_ENABLED, ROLE_LABEL } from "@/lib/constants";
import { getCurrentTerm } from "@/lib/practicum";
import { loadUpdates } from "@/lib/student-updates";
import { hasSeveralRoles } from "@/lib/session";
import type { Profile } from "@/lib/types";

export async function PortalLayout({ profile, children }: { profile: Profile; children: React.ReactNode }) {
  let unreadQuery = createAdminClient()
    .from("notification")
    .select("notification_id", { count: "exact", head: true })
    .eq("user_id", profile.id)
    .is("read_at", null);
  // While Messages are turned off, old message notifications don't count as unread.
  if (!MESSAGING_ENABLED) unreadQuery = unreadQuery.or("link.is.null,link.not.like./messages*");
  const { count } = await unreadQuery;
  const sub = profile.role === "student" && profile.student_no ? `${profile.student_no}${profile.section ? ` · ${profile.section}` : ""}` : ROLE_LABEL[profile.role];

  // Students: once placed with a company this term, the menu leads with the practicum pages.
  let placed = false;
  if (profile.role === "student" && profile.student_id) {
    const term = await getCurrentTerm();
    if (term) {
      const { data } = await createAdminClient().from("placement").select("hte_id").eq("student_id", profile.student_id).eq("term_id", term.id).maybeSingle();
      placed = Boolean(data?.hte_id);
    }
  }

  // Every role's bell opens a pop-up with the unread notices (students 2026-12-12; advisers AD3 and
  // supervisors HF1, 2026-12-14; coordinators, admins and OSPGE 2026-12-23).
  const bellItems =
    profile.role === "student" || profile.role === "faculty" || profile.role === "hte" || profile.role === "coordinator" || profile.role === "admin" || profile.role === "ospge"
      ? (await loadUpdates(profile.id, 8, true)).items.map(({ id, at, title, from, link }) => ({ id, at, title, from, link }))
      : undefined;

  return (
    <RoleShell role={profile.role} name={profile.full_name} sub={sub} unread={count ?? 0} placed={placed} bellItems={bellItems} canSwitchRole={await hasSeveralRoles()}>
      {children}
    </RoleShell>
  );
}
