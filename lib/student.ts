import { requireRole } from "@/lib/auth";
import { ensureCurrentPlacement, loadPlacementBundle } from "@/lib/practicum";

/** The signed-in student and their current-term placement bundle (null if no term exists). */
export async function getStudentBundle() {
  const me = await requireRole("student");
  const placement = await ensureCurrentPlacement(me);
  const bundle = placement ? await loadPlacementBundle(placement.id) : null;
  return { me, bundle };
}
