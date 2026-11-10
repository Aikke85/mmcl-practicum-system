import { db, getProfilesByUserIds, listProfiles, profilesByEntity, queryPlacements } from "@/lib/db";
import { getCurrentTerm, staffUserIdsFor } from "@/lib/practicum";
import type { Profile } from "@/lib/types";

/** People a user may message, based on their role and current-term assignments. */
export async function getContacts(me: Profile): Promise<Profile[]> {
  if (me.role === "admin") return (await listProfiles({ activeOnly: true })).filter((p) => p.id !== me.id);

  if (me.role === "ospge") {
    // OSPGE staff work with the practicum offices: coordinators, admins and each other.
    const all = await listProfiles({ activeOnly: true });
    return all.filter((p) => p.id !== me.id && (p.role === "coordinator" || p.role === "admin" || p.role === "ospge"));
  }

  if (me.role === "coordinator") {
    // Everyone in their program, plus company supervisors, admins and OSPGE staff.
    const all = await listProfiles({ activeOnly: true });
    return all.filter((p) => p.id !== me.id && (p.role === "hte" || p.role === "admin" || p.role === "ospge" || p.role === "coordinator" || p.program_id === me.program_id));
  }

  const ids = new Set<string>();
  const term = await getCurrentTerm();
  if (term) {
    const filter =
      me.role === "student" && me.student_id
        ? { studentIds: [me.student_id] }
        : me.role === "faculty" && me.adviser_id
          ? { adviserId: me.adviser_id }
          : me.role === "hte" && me.rep_id
            ? { repId: me.rep_id }
            : null;
    if (filter) {
      const placements = await queryPlacements({ termId: term.id, ...filter });
      const [students, advisers, reps] = await Promise.all([
        profilesByEntity("student", placements.map((p) => p.student_id)),
        profilesByEntity("faculty", placements.map((p) => p.adviser_id)),
        profilesByEntity("hte", placements.map((p) => p.supervisor_id)),
      ]);
      for (const map of [students, advisers, reps]) for (const p of map.values()) ids.add(p.id);
    }
  }
  for (const id of await staffUserIdsFor(me.program_id)) ids.add(id);
  if (me.role === "hte") {
    const { data } = await db().from("users").select("user_id").eq("role", "coordinator").eq("status", "active");
    for (const r of data ?? []) ids.add(r.user_id);
  }
  ids.delete(me.id);
  return (await getProfilesByUserIds(Array.from(ids))).filter((p) => p.active).sort((a, b) => a.full_name.localeCompare(b.full_name));
}
