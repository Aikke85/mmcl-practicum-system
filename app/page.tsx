import { redirect } from "next/navigation";
import { getCurrentProfile } from "@/lib/auth";
import { ROLE_HOME } from "@/lib/constants";

export const dynamic = "force-dynamic";

export default async function RootPage() {
  const profile = await getCurrentProfile();
  redirect(profile ? ROLE_HOME[profile.role] : "/login");
}
