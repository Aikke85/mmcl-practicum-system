import { PageLoading } from "@/components/ui/PageStates";

/**
 * Loading state for one student's page. Do not remove it.
 *
 * Going from /coordinator/students to /coordinator/students/[id] only changes a
 * segment below app/coordinator/loading.tsx, so without a boundary here the
 * client navigation never finished and clicking a student seemed to do nothing
 * (fixed 2026-11-10, see docs/changes/2026-11-10-system-improvements.md).
 * Any new list page with a sibling [id] page needs the same file.
 */
export default function Loading() {
  return <PageLoading />;
}
