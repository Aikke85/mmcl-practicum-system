import { redirect } from "next/navigation";
import { stateHome } from "@/lib/auth";
import { getSessionState } from "@/lib/session";

export const dynamic = "force-dynamic";

/** Sends each person to their role's portal, or to the role chooser or account status page. */
export default async function RootPage() {
  redirect(stateHome(await getSessionState()));
}
