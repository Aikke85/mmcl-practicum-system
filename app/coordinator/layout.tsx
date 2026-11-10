import { PortalLayout } from "@/components/layout/PortalLayout";
import { requireCompanyStaff } from "@/lib/auth";

export default async function CoordinatorLayout({ children }: { children: React.ReactNode }) {
  // OSPGE staff share this portal for companies, postings and MOAs only; every other
  // page and action checks requireStaff() itself (directly or via coordinatorRows).
  const profile = await requireCompanyStaff();
  return <PortalLayout profile={profile}>{children}</PortalLayout>;
}
