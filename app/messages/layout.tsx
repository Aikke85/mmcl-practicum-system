import { PortalLayout } from "@/components/layout/PortalLayout";
import { requireRole } from "@/lib/auth";

export default async function MessagesLayout({ children }: { children: React.ReactNode }) {
  const profile = await requireRole("student", "faculty", "coordinator", "hte", "admin", "ospge");
  return <PortalLayout profile={profile}>{children}</PortalLayout>;
}
