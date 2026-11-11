import { RoleShell } from "@/components/layout/RoleShell";
import { createAdminClient } from "@/utils/supabase/admin";
import { MESSAGING_ENABLED, ROLE_LABEL } from "@/lib/constants";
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

  return (
    <RoleShell role={profile.role} name={profile.full_name} sub={sub} unread={count ?? 0}>
      {children}
    </RoleShell>
  );
}
