/**
 * Pins for the company map (docs/system-definition.md 4.4, MAP-2 to MAP-7).
 *
 * Pure functions, no database access, so the unit tests can run them (tests/map.test.ts).
 * Only `import type` from "@/lib/types" so Node's test runner can load this file.
 */
import type { Company, MoaStatus, PlacementStatus } from "@/lib/types";

export type MapRow = {
  id: string;
  status: PlacementStatus;
  adviser_id: string | null;
  student: { full_name: string; program_id?: string | null };
  company: Company | null;
};

export type MapStudent = { placementId: string; name: string; adviserId: string | null; programId: string | null; visited: boolean };

export type MapPin = {
  companyId: string;
  name: string;
  lat: number;
  lng: number;
  city: string | null;
  address: string | null;
  industry: string | null;
  moaStatus: MoaStatus;
  moaExpiresOn: string | null;
  /** Open posting titles (plain view). */
  postings: string[];
  /** [] in the plain view. */
  students: MapStudent[];
  /** [] = gray; 2 or more = split. */
  colors: string[];
  /** Adviser view only. */
  visit: "visited" | "partly" | "not_visited" | null;
  /** Student view: the company's name links to its row in the list, opened (walkthrough function 6). */
  href?: string;
};

export type LegendRow = { adviserId: string | null; name: string; color: string; count: number };

export const UNASSIGNED_COLOR = "#9CA3AF";
export const ADVISER_PALETTE = [
  "#1D4ED8",
  "#B91C1C",
  "#047857",
  "#B45309",
  "#7C3AED",
  "#0E7490",
  "#BE185D",
  "#4D7C0F",
] as const;

/** A stable color per adviser: ids sorted, palette in order, wrapping after 8. */
export function adviserColors(adviserIds: string[]): Map<string, string> {
  const ids = [...new Set(adviserIds)].sort();
  return new Map(ids.map((id, i) => [id, ADVISER_PALETTE[i % ADVISER_PALETTE.length]]));
}

function located(c: Company | null): c is Company & { lat: number; lng: number } {
  return !!c && c.lat != null && c.lng != null;
}

function basePin(c: Company & { lat: number; lng: number }): MapPin {
  return {
    companyId: c.id,
    name: c.name,
    lat: c.lat,
    lng: c.lng,
    city: c.city,
    address: c.address,
    industry: c.industry,
    moaStatus: c.moa_status,
    moaExpiresOn: c.moa_expires_on,
    postings: [],
    students: [],
    colors: [],
    visit: null,
  };
}

const byName = (a: MapPin, b: MapPin) => a.name.localeCompare(b.name);

/** Student-style map: every active-MOA company with coordinates, with its open postings. */
export function plainPins(companies: Company[], postings: { company_id: string; title: string }[]): MapPin[] {
  return companies
    .filter((c) => c.moa_status === "active")
    .filter(located)
    .map((c) => ({
      ...basePin(c),
      postings: postings.filter((p) => p.company_id === c.id).map((p) => p.title),
    }))
    .sort(byName);
}

/** Group the non-withdrawn placements by located company. */
function groupRows(rows: MapRow[], visited: Set<string>): MapPin[] {
  const pins = new Map<string, MapPin>();
  for (const r of rows) {
    if (r.status === "withdrawn" || !located(r.company)) continue;
    let pin = pins.get(r.company.id);
    if (!pin) {
      pin = basePin(r.company);
      pins.set(r.company.id, pin);
    }
    pin.students.push({
      placementId: r.id,
      name: r.student.full_name,
      adviserId: r.adviser_id,
      programId: r.student.program_id ?? null,
      visited: visited.has(r.id),
    });
  }
  return [...pins.values()].sort(byName);
}

/** Coordinator view: one pin per company with students, colored by adviser. */
export function coordinatorPins(rows: MapRow[], colors: Map<string, string>): MapPin[] {
  const order = [...colors.values()];
  return groupRows(rows, new Set()).map((pin) => {
    const own = new Set(pin.students.map((s) => (s.adviserId ? colors.get(s.adviserId) ?? UNASSIGNED_COLOR : UNASSIGNED_COLOR)));
    if (own.size === 1 && own.has(UNASSIGNED_COLOR)) return { ...pin, colors: [] };
    const list = order.filter((c) => own.has(c) && c !== UNASSIGNED_COLOR);
    // Colors repeat after 8 advisers; keep each color once.
    const unique = [...new Set(list)];
    if (own.has(UNASSIGNED_COLOR)) unique.push(UNASSIGNED_COLOR);
    return { ...pin, colors: unique };
  });
}

/** Adviser view: their advisees' companies, marked by the visit log. */
export function adviserPins(rows: MapRow[], visitedPlacementIds: Set<string>): MapPin[] {
  return groupRows(rows, visitedPlacementIds).map((pin) => {
    const done = pin.students.filter((s) => s.visited).length;
    const visit = done === pin.students.length ? "visited" : done > 0 ? "partly" : "not_visited";
    return { ...pin, visit };
  });
}

/** Names of the companies (with students) that have no coordinates yet: sorted, once each. */
export function unlocatedCompanies(rows: MapRow[]): string[] {
  const names = new Set<string>();
  for (const r of rows) {
    if (r.status === "withdrawn" || !r.company || located(r.company)) continue;
    names.add(r.company.name);
  }
  return [...names].sort((a, b) => a.localeCompare(b));
}

/** One row per adviser in palette order with their student count, plus "No adviser yet" when any. */
export function legend(
  rows: MapRow[],
  advisers: { adviserId: string; name: string }[],
  colors: Map<string, string>,
): LegendRow[] {
  const active = rows.filter((r) => r.status !== "withdrawn");
  const order = [...colors.keys()];
  const out: LegendRow[] = advisers
    .filter((a) => colors.has(a.adviserId))
    .sort((a, b) => order.indexOf(a.adviserId) - order.indexOf(b.adviserId))
    .map((a) => ({
      adviserId: a.adviserId,
      name: a.name,
      color: colors.get(a.adviserId)!,
      count: active.filter((r) => r.adviser_id === a.adviserId).length,
    }));
  const unassigned = active.filter((r) => !r.adviser_id).length;
  if (unassigned > 0) out.push({ adviserId: null, name: "No adviser yet", color: UNASSIGNED_COLOR, count: unassigned });
  return out;
}

/**
 * The advisers the coordinator map colors: every active adviser, plus any adviser still on a
 * placement whose account was deactivated (review I-5), so their students keep a color and a
 * legend row instead of turning gray. Keeps the profiles' order (by name).
 */
export function mapAdvisers(
  rows: MapRow[],
  profiles: { adviser_id: string | null; full_name: string; active: boolean }[],
): { adviserId: string; name: string }[] {
  const used = new Set(rows.filter((r) => r.status !== "withdrawn" && r.adviser_id).map((r) => r.adviser_id!));
  const out = profiles
    .filter((p) => p.adviser_id && (p.active || used.has(p.adviser_id)))
    .map((p) => ({ adviserId: p.adviser_id!, name: p.active ? p.full_name : `${p.full_name} (inactive)` }));
  const known = new Set(out.map((a) => a.adviserId));
  for (const id of used) if (!known.has(id)) out.push({ adviserId: id, name: "Unknown adviser" });
  return out;
}

/**
 * Advisers the pin's "Assign to all unassigned here" may offer (review I-4): the action assigns
 * every unassigned student there at once, so only advisers of their one program; none when the
 * unassigned students come from different programs.
 */
export function assignableAdvisers<A extends { programId: string | null }>(pin: MapPin, advisers: A[]): A[] {
  const programs = new Set(pin.students.filter((s) => !s.adviserId).map((s) => s.programId));
  if (programs.size !== 1) return [];
  const [program] = programs;
  return advisers.filter((a) => a.programId === program);
}

/** A pin's badge on screen, in pixels at the map's current zoom. */
export type ScreenPin = { id: string; x: number; y: number; size: number };

/** Size of the badge drawn for a group of close pins. */
export const GROUP_SIZE = 32;

/**
 * Pins whose badges would touch or overlap at the current zoom (closer than a 4 px gap) are
 * drawn as one group badge, so every badge stays a whole tap target (WCAG 2.5.8). Merging repeats
 * until no two badges touch, because a group's badge sits between its members and may reach
 * another pin. Returns the ids per badge; a lone pin is a group of one.
 */
export function groupClosePins(pins: ScreenPin[], gap = 4): string[][] {
  type Item = { ids: string[]; pts: ScreenPin[]; x: number; y: number; size: number };
  const items: Item[] = pins.map((p) => ({ ids: [p.id], pts: [p], x: p.x, y: p.y, size: p.size }));
  const touch = (a: Item, b: Item) => Math.hypot(a.x - b.x, a.y - b.y) < (a.size + b.size) / 2 + gap;
  for (;;) {
    let i = -1;
    let j = -1;
    for (let a = 0; a < items.length && i < 0; a++) {
      for (let b = a + 1; b < items.length; b++) {
        if (touch(items[a], items[b])) {
          i = a;
          j = b;
          break;
        }
      }
    }
    if (i < 0) return items.map((it) => it.ids);
    const pts = [...items[i].pts, ...items[j].pts];
    items[i] = {
      ids: [...items[i].ids, ...items[j].ids],
      pts,
      x: pts.reduce((n, p) => n + p.x, 0) / pts.length,
      y: pts.reduce((n, p) => n + p.y, 0) / pts.length,
      size: GROUP_SIZE,
    };
    items.splice(j, 1);
  }
}
