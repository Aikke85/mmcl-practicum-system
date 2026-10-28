import { listCompanies, listPrograms, profilesByEntity, queryPlacements } from "@/lib/db";
import { hoursByPlacement } from "@/lib/practicum";
import type { Company, Placement, Profile, Program } from "@/lib/types";

export type PlacementRow = Placement & {
  student: Profile;
  company: Company | null;
  adviser: Profile | null;
  supervisor: Profile | null;
  program: Program | null;
  hours: number;
};

/** Placements for a term, joined with the people and company, for list views. */
export async function listPlacements(
  termId: string,
  filter: { adviserId?: string; repId?: string; studentIds?: string[] | null } = {},
): Promise<PlacementRow[]> {
  const placements = await queryPlacements({
    termId,
    adviserId: filter.adviserId,
    repId: filter.repId,
    studentIds: filter.studentIds ?? undefined,
  });
  if (!placements.length) return [];

  const [students, advisers, reps, companies, programs, hours] = await Promise.all([
    profilesByEntity("student", placements.map((p) => p.student_id)),
    profilesByEntity("faculty", placements.map((p) => p.adviser_id)),
    profilesByEntity("hte", placements.map((p) => p.supervisor_id)),
    listCompanies(Array.from(new Set(placements.map((p) => p.company_id).filter((x): x is string => Boolean(x))))),
    listPrograms(),
    hoursByPlacement(placements.map((p) => p.id)),
  ]);
  const companyById = new Map(companies.map((c) => [c.id, c]));
  const programById = new Map(programs.map((p) => [p.id, p]));

  return placements
    .filter((p) => students.has(p.student_id))
    .map((p) => {
      const student = students.get(p.student_id)!;
      return {
        ...p,
        student,
        company: p.company_id ? companyById.get(p.company_id) ?? null : null,
        adviser: p.adviser_id ? advisers.get(p.adviser_id) ?? null : null,
        supervisor: p.supervisor_id ? reps.get(p.supervisor_id) ?? null : null,
        program: student.program_id ? programById.get(student.program_id) ?? null : null,
        hours: hours.get(p.id) ?? 0,
      };
    })
    .sort((a, b) => a.student.full_name.localeCompare(b.student.full_name));
}
