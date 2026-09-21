export type DemoRole = "student" | "faculty" | "coordinator";

export const DEMO_AUTH_KEY = "ccis-practicum-demo-auth";
export const DEMO_AUTH_COOKIE = "ccis-practicum-demo-auth";

const DEMO_ROLE_TITLES: Record<DemoRole, string> = {
  student: "Student",
  faculty: "Faculty Adviser",
  coordinator: "Practicum Coordinator",
};

export function isDemoRole(value: string): value is DemoRole {
  return value === "student" || value === "faculty" || value === "coordinator";
}

function parseDemoRole(value: string | null): DemoRole | null {
  if (!value) {
    return null;
  }

  try {
    const parsed = JSON.parse(value) as { role?: string };
    return parsed.role && isDemoRole(parsed.role) ? parsed.role : null;
  } catch {
    return null;
  }
}

export function getDemoRole(): DemoRole | null {
  if (typeof window === "undefined") {
    return null;
  }

  const rawFromStorage = window.localStorage.getItem(DEMO_AUTH_KEY);
  if (rawFromStorage) {
    const role = parseDemoRole(rawFromStorage);
    if (role) {
      return role;
    }
  }

  const cookieValue = document.cookie
    .split("; ")
    .find((entry) => entry.startsWith(`${DEMO_AUTH_COOKIE}=`))
    ?.split("=")[1];

  return parseDemoRole(cookieValue ? decodeURIComponent(cookieValue) : null);
}

export function setDemoRole(role: DemoRole) {
  if (typeof window === "undefined") {
    return;
  }

  const payload = JSON.stringify({
    role,
    issuedAt: new Date().toISOString(),
  });

  window.localStorage.setItem(DEMO_AUTH_KEY, payload);
  document.cookie = `${DEMO_AUTH_COOKIE}=${encodeURIComponent(payload)}; path=/; SameSite=Lax`;
}

export function clearDemoRole() {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.removeItem(DEMO_AUTH_KEY);
  document.cookie = `${DEMO_AUTH_COOKIE}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/; SameSite=Lax`;
}

export function getDemoRoleLabel(role: DemoRole) {
  return DEMO_ROLE_TITLES[role];
}
