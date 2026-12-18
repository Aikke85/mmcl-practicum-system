import { redirect } from "next/navigation";
import { PortalLayout } from "@/components/layout/PortalLayout";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";

export default async function StudentLayout({ children }: { children: React.ReactNode }) {
  const profile = await requireRole("student");
  // First sign-in: check the details from the practicum list before anything else.
  const { data } = await db().from("users").select("details_confirmed_at").eq("user_id", profile.id).maybeSingle();
  if (data && !data.details_confirmed_at) redirect("/account/details");
  return <PortalLayout profile={profile}>{children}</PortalLayout>;
}
