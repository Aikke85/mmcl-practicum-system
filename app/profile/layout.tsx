import { PortalLayout } from "@/components/layout/PortalLayout";
import { requireRole } from "@/lib/auth";

// Profile for staff and company supervisors (DUR-16). Students have their own page at /student/profile.
export default async function ProfileLayout({ children }: { children: React.ReactNode }) {
  const profile = await requireRole("student", "faculty", "coordinator", "hte", "admin", "ospge");
  return <PortalLayout profile={profile}>{children}</PortalLayout>;
}
