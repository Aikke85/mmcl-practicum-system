// Practicum sections (DUR-2): rules with no database access, so they can be unit tested.
// Sections only group students; they carry no rules of their own (aike, 2026-11-27).
import type { Section } from "./types";

export const SECTION_NAME_MAX = 40;

/** Trims and collapses inner spaces. Null when the result is empty or longer than SECTION_NAME_MAX. */
export function normalizeSectionName(raw: string): string | null {
  const name = raw.trim().replace(/\s+/g, " ");
  return name && name.length <= SECTION_NAME_MAX ? name : null;
}

/** Whether another section in the list already has this name, ignoring case. */
export function sectionNameTaken(sections: Pick<Section, "id" | "name">[], name: string, exceptId?: string): boolean {
  const key = name.toLowerCase();
  return sections.some((s) => s.id !== exceptId && s.name.toLowerCase() === key);
}

/** A section can only hold a placement of the same term whose student is in the section's program. */
export function sectionFitsPlacement(section: Pick<Section, "program_id" | "term_id">, placement: { term_id: string | null }, studentProgramId: string | null): boolean {
  return Boolean(placement.term_id) && section.term_id === placement.term_id && Boolean(studentProgramId) && section.program_id === studentProgramId;
}

/** A section can be deleted only when no placement uses it. */
export function canDeleteSection(usedBy: number): boolean {
  return usedBy === 0;
}

/** Splits rows into the ones in the given program and the ones skipped. */
export function splitByProgram<T extends { programId: string | null }>(rows: T[], programId: string): { fit: T[]; skipped: T[] } {
  const fit: T[] = [];
  const skipped: T[] = [];
  for (const r of rows) (r.programId === programId ? fit : skipped).push(r);
  return { fit, skipped };
}

/** The Students and Grade sheet section filter: a section id, "none" for no section, or empty for all. */
export function matchesSection(row: { section: { id: string } | null }, section: string | undefined): boolean {
  if (!section) return true;
  if (section === "none") return !row.section;
  return row.section?.id === section;
}

/**
 * The bulk "Move selected" choice: a section id, "none" to take students out of their section,
 * or null when nothing was chosen (refused, so a missed pick never clears anyone's section).
 */
export function parseSectionChoice(raw: string | null): { sectionId: string } | { remove: true } | null {
  if (!raw) return null;
  return raw === "none" ? { remove: true } : { sectionId: raw };
}
