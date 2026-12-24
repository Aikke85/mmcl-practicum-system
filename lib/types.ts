// App-level shapes. They are mapped from the team schema in lib/db.ts, so
// pages do not depend on raw table and column names.

export type Role = "student" | "faculty" | "coordinator" | "hte" | "admin" | "ospge";
export type Phase = "pre" | "deployment" | "monitoring" | "evaluation";

export type Profile = {
  id: string; // users.user_id (= Supabase Auth user id)
  role: Role;
  full_name: string;
  email: string;
  active: boolean;
  program_id: string | null;
  // student
  student_id: string | null;
  student_no: string | null;
  section: string | null;
  year_level: number | null;
  phone_enc: string | null;
  address_enc: string | null;
  guardian_enc: string | null;
  // practicum adviser
  adviser_id: string | null;
  max_load: number | null;
  // coordinator
  coordinator_id: string | null;
  // HTE representative (supervisor)
  rep_id: string | null;
  company_id: string | null;
  position: string | null;
};

export type Department = { id: string; name: string; code: string };

export type Program = {
  id: string;
  department_id: string;
  code: string;
  name: string;
  college: string | null;
  sba_eligible: boolean;
  required_hours: number | null;
  hours_source: string | null;
  max_preferred_hte: number;
  max_preferred_hte_source: string | null;
  phase_lock: boolean;
  phase_lock_source: string | null;
};

export type Term = { id: string; name: string; starts_on: string | null; ends_on: string | null; is_current: boolean };

/** A practicum section of one program in one term (DUR-2). It only groups students. */
export type Section = { id: string; program_id: string; term_id: string; name: string };

export type MoaStatus = "active" | "pending" | "expired" | "none";

export type Company = {
  id: string;
  name: string;
  industry: string | null;
  address: string | null;
  city: string | null;
  lat: number | null;
  lng: number | null;
  contact_person: string | null;
  contact_position: string | null;
  contact_email: string | null;
  contact_number: string | null;
  description: string | null;
  slots: number | null;
  competency_requirements: Record<string, number>;
  skill_tags: string[];
  // from the latest MOA row
  moa_id: string | null;
  moa_status: MoaStatus;
  moa_signed_on: string | null;
  moa_expires_on: string | null;
};

export type PlacementStatus = "pending" | "endorsed" | "deployed" | "completed" | "not_completed" | "withdrawn";

export type Placement = {
  id: string;
  student_id: string; // student.student_id
  term_id: string | null;
  section_id: string | null;
  status: PlacementStatus;
  company_id: string | null; // hte_id
  adviser_id: string | null; // faculty_adviser.adviser_id
  coordinator_id: string | null;
  supervisor_id: string | null; // hte_representative.rep_id
  position: string | null;
  ojt_type: "on-site" | "remote" | "hybrid" | null;
  start_date: string | null;
  end_date: string | null;
  required_hours: number | null;
  acceptance_confirmed_at: string | null;
  /** PRE-14: the coordinator let this placed student request another endorsement. */
  new_endorsement_allowed: boolean;
  /** PRE-1: when staff marked the student qualified for this term's practicum (a mark only, blocks nothing). */
  qualified_at: string | null;
  qualified_by: string | null;
  adviser_eval: "P" | "F" | "C" | null;
  adviser_eval_notes: string | null;
  adviser_eval_at: string | null;
  presentation_at: string | null;
  presentation_score: number | null;
  presentation_comments: string | null;
  final_grade: string | null;
  grade_notes: string | null;
  grade_encoded_at: string | null;
  /** Sealed groups that failed their integrity check (SEC-1): their fields above are null but NOT empty. */
  integrity_failed: ("grade" | "presentation" | "adviser_eval")[];
};

/** A checklist item: a document to upload (requires_file) or a step to tick. */
export type Stage = {
  id: string;
  program_id: string | null;
  phase: Phase;
  sort: number;
  code: string | null;
  title: string;
  description: string | null;
  responsible: string | null;
  requires_file: boolean;
  physical_original: boolean;
  auto_key: string | null;
  source: string | null;
  verification: string | null;
  active: boolean;
  /** Blank form uploaded by an administrator (file name), or null when there is none. */
  template_name: string | null;
};

/** A blank form for practicum advisers (DUR-20), apart from the students' checklist forms. null program = all programs. */
export type AdviserForm = { id: string; program_id: string | null; name: string; file_name: string; created_at: string };

export type Submission = {
  id: string;
  placement_id: string;
  stage_id: string;
  version: number;
  file_path: string | null;
  file_name: string | null;
  mime_type: string | null;
  size_bytes: number | null;
  file_hmac: string | null;
  note: string | null;
  status: "pending" | "approved" | "rejected";
  reviewed_by: string | null;
  reviewed_at: string | null;
  review_remarks: string | null;
  created_at: string;
};

export type EndorsementStatus = "requested" | "issued" | "declined_by_school" | "accepted" | "not_accepted" | "withdrawn";

export type Endorsement = {
  id: string;
  placement_id: string;
  company_id: string;
  company_name: string;
  company_address: string | null;
  recipient_name: string | null;
  recipient_position: string | null;
  rank: number;
  source: string;
  status: EndorsementStatus;
  reference_no: string | null;
  issued_at: string | null;
  issued_by: string | null;
  remarks: string | null;
  created_at: string;
  /** PRE-8: when the student reported the company's answer (null for answers reported before 2026-11-30). */
  answered_at: string | null;
};

export type TimeRecord = {
  id: string;
  placement_id: string;
  date: string;
  time_in: string | null;
  time_out: string | null;
  hours: number;
  verified: boolean;
  status: ReviewStatus;
  review_reason: string | null;
  reviewed_at: string | null;
  attendance: Attendance | null;
  attendance_note: string | null;
};

/** company supervisor decision on a DTR day or a journal. */
export type ReviewStatus = "pending" | "approved" | "rejected";
export type Attendance = "present" | "late" | "absent";

export type Journal = {
  id: string;
  placement_id: string;
  week_date: string;
  content: string;
  verified_by_rep: boolean;
  rep_status: ReviewStatus;
  rep_reason: string | null;
  rep_reviewed_at: string | null;
  status: "submitted" | "acknowledged" | "returned";
  adviser_remarks: string | null;
  reviewed_at: string | null;
  submitted_at: string;
};

export type Visit = {
  id: string;
  placement_id: string;
  adviser_id: string;
  visit_date: string | null;
  mode: "on-site" | "online" | "phone" | null;
  observations: string | null;
  supervisor_feedback: string | null;
  company_strengths: string | null;
  endorse_next_batch: "yes" | "no" | "undecided";
  proof_path: string | null;
  proof_name: string | null;
  proof_hmac: string | null;
  created_at: string;
};

export type Evaluation = {
  id: string;
  placement_id: string;
  kind: "performance" | "host";
  evaluator_id: string;
  /** null = the rater chose NA (not applicable); it does not count toward the average. */
  ratings: Record<string, number | null>;
  average: number;
  comments: string | null;
  /** One comment per criterion section (host evaluation, OVPAA-030K); `comments` holds them joined. */
  section_comments?: Record<string, string> | null;
  /** The sealed result failed its integrity check (SEC-1): leave it out of averages. */
  integrity_failed?: boolean;
  created_at: string;
};

export type Criterion = { id: string; kind: "performance" | "host"; sort: number; label: string; source: string | null; active: boolean; section: string | null };
export type AssessmentItem = { id: string; cluster: string; prompt: string };
export type Assessment = { id: string; program_id: string; title: string | null; items: AssessmentItem[]; source: string | null };
export type Notification = { id: string; user_id: string; title: string; body: string | null; link: string | null; read_at: string | null; created_at: string };
export type Message = { id: string; sender_id: string; recipient_id: string; body: string; read_at: string | null; created_at: string };

export type Moa = {
  id: string;
  company_id: string;
  status: string;
  date_signed: string | null;
  expiry_date: string | null;
  document_url: string | null;
  notes: string | null;
};

export type Posting = {
  id: string;
  company_id: string;
  title: string;
  description: string | null;
  skill_tags: string[];
  competency_requirements: Record<string, number>;
  program_id: string | null;
  ojt_type: "on-site" | "remote" | "hybrid" | null;
  slots: number | null;
  /** PRE-12: what the company gives, in the OSPGE's words; null = not stated. */
  allowance: string | null;
  status: "open" | "closed";
  closes_on: string | null;
  created_at: string;
};

export type Announcement = { id: string; author_id: string; title: string; body: string | null; audience: string; created_at: string };
