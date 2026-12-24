import type { Phase, PlacementStatus, Role } from "@/lib/types";

/**
 * One-to-one Messages are turned off (owner decision 2026-11-11): the E-Practicum
 * authors confirmed their system had announcements only, not messaging. The code
 * and the stored messages are kept, so setting this to true brings Messages back.
 */
export const MESSAGING_ENABLED = false;

export const ROLE_LABEL: Record<Role, string> = {
  student: "Student Intern",
  faculty: "Practicum Adviser",
  coordinator: "Practicum Coordinator",
  hte: "Company Supervisor",
  admin: "Administrator",
  ospge: "OSPGE Staff",
};

export const ROLE_HOME: Record<Role, string> = {
  student: "/student",
  faculty: "/faculty",
  coordinator: "/coordinator",
  hte: "/hte",
  admin: "/coordinator",
  ospge: "/coordinator/moa",
};

export const PHASE_LABEL: Record<Phase, string> = {
  pre: "Pre-practicum",
  deployment: "Deployment",
  monitoring: "Monitoring",
  evaluation: "Evaluation and completion",
};
export const PHASES: Phase[] = ["pre", "deployment", "monitoring", "evaluation"];

// Project default status list. The institution's official stage names are
// still pending (decision A3), so these are broad buckets the coordinator
// sets by hand; nothing moves a student automatically.
export const STATUS_LABEL: Record<PlacementStatus, string> = {
  pending: "Pre-practicum",
  endorsed: "Endorsed",
  deployed: "Deployed",
  completed: "Completed",
  not_completed: "Not completed",
  withdrawn: "Withdrawn",
};
export const STATUSES = Object.keys(STATUS_LABEL) as PlacementStatus[];

export const STATUS_TONE: Record<PlacementStatus, "neutral" | "blue" | "green" | "amber" | "red" | "navy"> = {
  pending: "neutral",
  endorsed: "blue",
  deployed: "blue",
  completed: "green",
  not_completed: "red",
  withdrawn: "neutral",
};

// Skill clusters for the assessment and recommendation. Named after the
// TOPCIT competency areas the manuscript proposes as the anchor instrument.
// The instrument itself is not yet approved, so the seeded items are
// placeholders the coordinator replaces.
export const CLUSTERS: { key: string; label: string }[] = [
  { key: "software", label: "Software Development" },
  { key: "data", label: "Data Management" },
  { key: "network", label: "Network and Security" },
  { key: "business", label: "IT Business and Ethics" },
  { key: "communication", label: "Technical Communication" },
  { key: "project", label: "Project Management" },
];
export const CLUSTER_LABEL: Record<string, string> = Object.fromEntries(CLUSTERS.map((c) => [c.key, c.label]));

/** The assessment's 1-5 scale words, in order. */
export const LEVELS = ["No experience", "Basic", "Working", "Proficient", "Advanced"] as const;

/**
 * A 1-5 skill level as the scale's word, so a level reads the same on every student page.
 * An average between two levels (2.5, 3.67) names both, so it never reads as a level the
 * student does not reach: the match compares the exact average.
 */
export function levelWord(x: number) {
  const level = Math.min(5, Math.max(1, Math.round(x * 100) / 100));
  const word = (n: number) => LEVELS[n - 1];
  return Number.isInteger(level) ? word(level) : `between ${word(Math.floor(level))} and ${word(Math.ceil(level))}`;
}

export const MOA_TONE = { active: "green", pending: "amber", expired: "red", none: "neutral" } as const;
// Short on purpose: these sit in small pills. Headings, menus and sentences say "Memorandum of Agreement" in full.
export const MOA_LABEL = { active: "Agreement active", pending: "Agreement pending", expired: "Agreement expired", none: "No agreement" } as const;

export const ENDORSEMENT_LABEL = {
  requested: ["Requested", "amber"],
  issued: ["Letter issued", "blue"],
  declined_by_school: ["Not approved", "red"],
  accepted: ["Accepted by company", "green"],
  not_accepted: ["Not accepted by company", "neutral"],
  withdrawn: ["Withdrawn", "neutral"],
} as const;

export const JOURNAL_STATUS = {
  submitted: ["Waiting for adviser", "amber"],
  acknowledged: ["Acknowledged", "green"],
  returned: ["Returned", "red"],
} as const;

export const VISIT_MODE_LABEL: Record<string, string> = { "on-site": "On-site", online: "Online", phone: "Phone" };
export const OJT_TYPE_LABEL: Record<string, string> = { "on-site": "On-site", remote: "Remote", hybrid: "Hybrid" };

export const ENDORSE_NEXT_BATCH = {
  yes: ["Endorse for next batch", "green"],
  no: ["Do not endorse", "red"],
  undecided: ["Undecided", "neutral"],
} as const;

// company supervisor decision on a DTR day or a weekly journal.
export const REVIEW_STATUS = {
  pending: ["Waiting for supervisor", "neutral"],
  approved: ["Approved", "green"],
  rejected: ["Rejected", "red"],
} as const;

export const ATTENDANCE_LABEL = { present: "Present", late: "Late", absent: "Absent" } as const;

export const POSTING_STATUS = { open: ["Open", "green"], closed: ["Closed", "neutral"] } as const;
