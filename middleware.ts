import { type NextRequest } from "next/server";
import { updateSession } from "@/utils/supabase/middleware";

// Refreshes the Supabase session and sends signed-out users to /login.
// Role checks happen on the server in each portal's layout (lib/auth.ts).
export async function middleware(request: NextRequest) {
  return await updateSession(request);
}

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - image file extensions
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
