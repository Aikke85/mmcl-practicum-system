import { PortalLayout } from "@/components/layout/PortalLayout";
import { requireRole } from "@/lib/auth";

export default async function FacultyLayout({ children }: { children: React.ReactNode }) {
  const profile = await requireRole("faculty");
  return <PortalLayout profile={profile}>{children}</PortalLayout>;
}
