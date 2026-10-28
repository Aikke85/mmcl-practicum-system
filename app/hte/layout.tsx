import { PortalLayout } from "@/components/layout/PortalLayout";
import { requireRole } from "@/lib/auth";

export default async function HteLayout({ children }: { children: React.ReactNode }) {
  const profile = await requireRole("hte");
  return <PortalLayout profile={profile}>{children}</PortalLayout>;
}
