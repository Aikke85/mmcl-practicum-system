// Checks on the OSPGE's company and posting forms (OSPGE hand walk 2026-12-10, findings O1 to O3 and O5;
// docs/changes/2026-12-10-ospge-hand-walk.md). Plain functions with no imports, so the unit tests can load them.

/** Company names compare without case and extra spaces: "NorthPeak  software" is "Northpeak Software". */
export function sameName(a: string, b: string) {
  const norm = (s: string) => s.trim().replace(/\s+/g, " ").toLowerCase();
  return norm(a) === norm(b);
}

/** O1: true when another company (not the one being edited) already has this name. */
export function nameTaken(name: string, companies: { id: string; name: string }[], editingId?: string | null) {
  return companies.some((c) => c.id !== editingId && sameName(c.name, name));
}

/** O2: a map pin needs both numbers, inside the real ranges. Returns the problem, or null when fine. */
export function coordinateProblem(lat: number | null, lng: number | null): string | null {
  if (lat === null && lng === null) return null;
  if (lat === null || lng === null) return "Enter both the latitude and the longitude, or leave both blank.";
  if (lat < -90 || lat > 90) return "Latitude goes from -90 to 90 (Laguna is about 14.2).";
  if (lng < -180 || lng > 180) return "Longitude goes from -180 to 180 (Laguna is about 121.2).";
  return null;
}

/** O3: slots are a whole number, 0 or more, or blank. Returns the problem, or null when fine. */
export function slotsProblem(slots: number | null): string | null {
  if (slots === null) return null;
  if (!Number.isInteger(slots) || slots < 0) return "Slots must be a whole number, 0 or more.";
  return null;
}

/** O5: an open posting whose closing date has passed is hidden from students (app/student/companies). */
export function closedByDate(closesOn: string | null, today: string) {
  return !!closesOn && closesOn < today;
}
