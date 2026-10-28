import { PortalLayout } from "@/components/layout/PortalLayout";
import { requireStaff } from "@/lib/auth";

export default async function CoordinatorLayout({ children }: { children: React.ReactNode }) {
  const profile = await requireStaff();
  return <PortalLayout profile={profile}>{children}</PortalLayout>;
}
