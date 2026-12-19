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

/** student.student_id values a staff member covers (null = everyone). */
export async function staffStudentFilter(me: Profile): Promise<string[] | null> {
  if (me.role === "admin") return null;
  if (!me.program_id) return [];
  const { data } = await db().from("student").select("student_id").eq("program_id", me.program_id);
  return (data ?? []).map((r) => r.student_id as string);
}
