import { db } from "@/lib/db";
import type { Placement, Profile } from "@/lib/types";

/**
 * Whether a user may see a placement's records.
 * Students: their own. Advisers and company supervisors: assigned ones.
 * Coordinators: students of their program. Admins: everyone.
 */
export async function canViewPlacement(me: Profile, placement: Placement) {
  if (me.role === "student") return placement.student_id === me.student_id;
  if (me.role === "faculty") return Boolean(me.adviser_id) && placement.adviser_id === me.adviser_id;
  if (me.role === "hte") return Boolean(me.rep_id) && placement.supervisor_id === me.rep_id;
  if (me.role === "admin") return true;
  if (me.role === "coordinator") return staffCovers(me, placement.student_id);
  return false;
}

/** Whether a coordinator or admin is responsible for a student (student.student_id). */
export async function staffCovers(me: Profile, studentId: string) {
  if (me.role === "admin") return true;
  if (me.role !== "coordinator" || !me.program_id) return false;
  const { data } = await db().from("student").select("program_id").eq("student_id", studentId).maybeSingle();
  return data?.program_id === me.program_id;
}

/**
 * Which accounts a coordinator may see (owner, 2026-12-22): the students, advisers and coordinators of their
 * own program, and the company supervisors of their program's students or registered by them. Never
 * administrators, OSPGE staff, or another program's people. The same rule the account actions use.
 * Admins: everyone (null).
 */
export async function visibleAccountIds(me: Profile, people: Profile[]): Promise<Set<string> | null> {
  if (me.role === "admin") return null;
  const ids = new Set<string>([me.id]);
  if (me.role !== "coordinator" || !me.program_id) return ids;
  for (const p of people) if ((p.role === "student" || p.role === "faculty" || p.role === "coordinator") && p.program_id === me.program_id) ids.add(p.id);
  const supervisors = people.filter((p) => p.role === "hte");
  if (!supervisors.length) return ids;
  const studentIds = await staffStudentFilter(me);
  const [{ data: placements }, { data: created }] = await Promise.all([
    studentIds?.length ? db().from("placement").select("rep_id").in("student_id", studentIds).not("rep_id", "is", null) : Promise.resolve({ data: [] as { rep_id: string }[] }),
    db().from("audit_log").select("entity_id").eq("action", "account.create").eq("actor_id", me.id),
  ]);
  const reps = new Set((placements ?? []).map((r) => r.rep_id as string));
  const mine = new Set((created ?? []).map((r) => r.entity_id as string));
  for (const s of supervisors) if ((s.rep_id && reps.has(s.rep_id)) || mine.has(s.id)) ids.add(s.id);
  return ids;
}

/** student.student_id values a staff member covers (null = everyone). */
export async function staffStudentFilter(me: Profile): Promise<string[] | null> {
  if (me.role === "admin") return null;
  if (!me.program_id) return [];
  const { data } = await db().from("student").select("student_id").eq("program_id", me.program_id);
  return (data ?? []).map((r) => r.student_id as string);
}
