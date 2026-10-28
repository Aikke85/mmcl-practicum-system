import { requireStaff } from "@/lib/auth";
import { staffStudentFilter } from "@/lib/access";
import { getCurrentTerm } from "@/lib/practicum";
import { listPlacements } from "@/lib/lists";

/** The coordinator or admin, the current term, and every placement they are responsible for. */
export async function coordinatorRows() {
  const me = await requireStaff();
  const term = await getCurrentTerm();
  const rows = term ? await listPlacements(term.id, { studentIds: await staffStudentFilter(me) }) : [];
  return { me, term, rows };
}
