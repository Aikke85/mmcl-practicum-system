import { PortalLayout } from "@/components/layout/PortalLayout";
import { requireRole } from "@/lib/auth";

export default async function StudentLayout({ children }: { children: React.ReactNode }) {
  const profile = await requireRole("student");
  return <PortalLayout profile={profile}>{children}</PortalLayout>;
}
