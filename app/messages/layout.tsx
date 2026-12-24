import { redirect } from "next/navigation";
import { PortalLayout } from "@/components/layout/PortalLayout";
import { requireRole } from "@/lib/auth";
import { MESSAGING_ENABLED, ROLE_HOME } from "@/lib/constants";

export default async function MessagesLayout({ children }: { children: React.ReactNode }) {
  const profile = await requireRole("student", "faculty", "coordinator", "hte", "admin", "ospge");
  // Messages are turned off (see MESSAGING_ENABLED): old links and notifications go to the dashboard.
  if (!MESSAGING_ENABLED) redirect(`${ROLE_HOME[profile.role]}?error=${encodeURIComponent("Messages are not part of the system. Use Announcements instead.")}`);
  return <PortalLayout profile={profile}>{children}</PortalLayout>;
}
