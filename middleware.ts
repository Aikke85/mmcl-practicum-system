import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/utils/supabase/middleware";

type DemoRole = "student" | "faculty" | "coordinator";

const DEMO_AUTH_COOKIE = "ccis-practicum-demo-auth";

function parseDemoRole(value: string | undefined): DemoRole | null {
  if (!value) {
    return null;
  }

  try {
    const parsed = JSON.parse(decodeURIComponent(value)) as { role?: string };
    return parsed.role === "student" || parsed.role === "faculty" || parsed.role === "coordinator"
      ? parsed.role
      : null;
  } catch {
    return null;
  }
}

export async function middleware(request: NextRequest) {
  const demoRole = parseDemoRole(request.cookies.get(DEMO_AUTH_COOKIE)?.value);
  const protectedRoute = ["/coordinator", "/student", "/faculty"].some(
    (route) => request.nextUrl.pathname === route || request.nextUrl.pathname.startsWith(`${route}/`),
  );

  if (protectedRoute && demoRole) {
    const routeRoleMap: Record<string, DemoRole> = {
      "/student": "student",
      "/faculty": "faculty",
      "/coordinator": "coordinator",
    };

    const matchedRole = Object.entries(routeRoleMap).find(([route]) =>
      request.nextUrl.pathname === route || request.nextUrl.pathname.startsWith(`${route}/`),
    )?.[1];

    if (matchedRole === demoRole) {
      return NextResponse.next();
    }

    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.searchParams.set("next", request.nextUrl.pathname);
    return NextResponse.redirect(loginUrl);
  }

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
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
