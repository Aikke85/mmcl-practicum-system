-- 001: the team's existing schema, copied as-is from the main Supabase
-- project (Table Editor "definition" export, 2026-10-05) so a separate dev
-- project can start from the same structure. Do NOT run this on the main
-- project: these tables already exist there.

CREATE TABLE public.users (
  user_id uuid NOT NULL DEFAULT gen_random_uuid(),
  name character varying NOT NULL,
  email character varying NOT NULL UNIQUE,
  password_hash text,
  role character varying NOT NULL,
  status character varying NOT NULL DEFAULT 'active'::character varying,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT users_pkey PRIMARY KEY (user_id)
);
CREATE TABLE public.department (
  department_id uuid NOT NULL DEFAULT gen_random_uuid(),
  name character varying NOT NULL,
  code character varying NOT NULL,
  CONSTRAINT department_pkey PRIMARY KEY (department_id)
);
CREATE TABLE public.program (
  program_id uuid NOT NULL DEFAULT gen_random_uuid(),
  department_id uuid NOT NULL,
  name character varying NOT NULL,
  sba_eligible boolean NOT NULL DEFAULT false,
  CONSTRAINT program_pkey PRIMARY KEY (program_id),
  CONSTRAINT program_department_id_fkey FOREIGN KEY (department_id) REFERENCES public.department(department_id)
);
CREATE TABLE public.admin (
  admin_id uuid NOT NULL DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  CONSTRAINT admin_pkey PRIMARY KEY (admin_id),
  CONSTRAINT admin_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id)
);
CREATE TABLE public.practicum_coordinator (
  coordinator_id uuid NOT NULL DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  program_id uuid NOT NULL,
  CONSTRAINT practicum_coordinator_pkey PRIMARY KEY (coordinator_id),
  CONSTRAINT practicum_coordinator_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id),
  CONSTRAINT practicum_coordinator_program_id_fkey FOREIGN KEY (program_id) REFERENCES public.program(program_id)
);
CREATE TABLE public.faculty_adviser (
  adviser_id uuid NOT NULL DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  program_id uuid NOT NULL,
  max_load smallint NOT NULL DEFAULT 5,
  CONSTRAINT faculty_adviser_pkey PRIMARY KEY (adviser_id),
  CONSTRAINT faculty_adviser_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id),
  CONSTRAINT faculty_adviser_program_id_fkey FOREIGN KEY (program_id) REFERENCES public.program(program_id)
);
CREATE TABLE public.student (
  student_id uuid NOT NULL DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  program_id uuid NOT NULL,
  year_level smallint,
  student_number character varying NOT NULL UNIQUE,
  CONSTRAINT student_pkey PRIMARY KEY (student_id),
  CONSTRAINT student_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id),
  CONSTRAINT student_program_id_fkey FOREIGN KEY (program_id) REFERENCES public.program(program_id)
);
CREATE TABLE public.hte_company (
  hte_id uuid NOT NULL DEFAULT gen_random_uuid(),
  name character varying NOT NULL,
  industry character varying DEFAULT NULL::character varying,
  address text,
  contact_email character varying DEFAULT NULL::character varying,
  contact_number character varying DEFAULT NULL::character varying,
  CONSTRAINT hte_company_pkey PRIMARY KEY (hte_id)
);
CREATE TABLE public.hte_representative (
  rep_id uuid NOT NULL DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  hte_id uuid NOT NULL,
  position character varying DEFAULT NULL::character varying,
  CONSTRAINT hte_representative_pkey PRIMARY KEY (rep_id),
  CONSTRAINT hte_representative_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id),
  CONSTRAINT hte_representative_hte_id_fkey FOREIGN KEY (hte_id) REFERENCES public.hte_company(hte_id)
);
CREATE TABLE public.moa (
  moa_id uuid NOT NULL DEFAULT gen_random_uuid(),
  hte_id uuid NOT NULL,
  date_signed date,
  expiry_date date,
  status character varying NOT NULL DEFAULT 'active'::character varying,
  document_url text,
  CONSTRAINT moa_pkey PRIMARY KEY (moa_id),
  CONSTRAINT moa_hte_id_fkey FOREIGN KEY (hte_id) REFERENCES public.hte_company(hte_id)
);
CREATE TABLE public.placement (
  placement_id uuid NOT NULL DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL,
  hte_id uuid NOT NULL,
  adviser_id uuid NOT NULL,
  coordinator_id uuid NOT NULL,
  start_date date,
  end_date date,
  required_hours integer,
  status character varying NOT NULL DEFAULT 'pending'::character varying,
  CONSTRAINT placement_pkey PRIMARY KEY (placement_id),
  CONSTRAINT placement_student_id_fkey FOREIGN KEY (student_id) REFERENCES public.student(student_id),
  CONSTRAINT placement_hte_id_fkey FOREIGN KEY (hte_id) REFERENCES public.hte_company(hte_id),
  CONSTRAINT placement_adviser_id_fkey FOREIGN KEY (adviser_id) REFERENCES public.faculty_adviser(adviser_id),
  CONSTRAINT placement_coordinator_id_fkey FOREIGN KEY (coordinator_id) REFERENCES public.practicum_coordinator(coordinator_id)
);
CREATE TABLE public.training_plan (
  plan_id uuid NOT NULL DEFAULT gen_random_uuid(),
  placement_id uuid NOT NULL,
  objectives text,
  phases text,
  evaluation_guidelines text,
  CONSTRAINT training_plan_pkey PRIMARY KEY (plan_id),
  CONSTRAINT training_plan_placement_id_fkey FOREIGN KEY (placement_id) REFERENCES public.placement(placement_id)
);
CREATE TABLE public.dtr (
  dtr_id uuid NOT NULL DEFAULT gen_random_uuid(),
  placement_id uuid NOT NULL,
  date date NOT NULL,
  time_in time without time zone,
  time_out time without time zone,
  hours numeric DEFAULT NULL::numeric,
  verified boolean NOT NULL DEFAULT false,
  CONSTRAINT dtr_pkey PRIMARY KEY (dtr_id),
  CONSTRAINT dtr_placement_id_fkey FOREIGN KEY (placement_id) REFERENCES public.placement(placement_id)
);
CREATE TABLE public.daily_journal (
  journal_id uuid NOT NULL DEFAULT gen_random_uuid(),
  placement_id uuid NOT NULL,
  week_date date,
  content text,
  verified_by_rep boolean NOT NULL DEFAULT false,
  submitted_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT daily_journal_pkey PRIMARY KEY (journal_id),
  CONSTRAINT daily_journal_placement_id_fkey FOREIGN KEY (placement_id) REFERENCES public.placement(placement_id)
);
CREATE TABLE public.progress_report (
  report_id uuid NOT NULL DEFAULT gen_random_uuid(),
  placement_id uuid NOT NULL,
  adviser_id uuid NOT NULL,
  visit_date date,
  remarks text,
  proof_url text,
  CONSTRAINT progress_report_pkey PRIMARY KEY (report_id),
  CONSTRAINT progress_report_placement_id_fkey FOREIGN KEY (placement_id) REFERENCES public.placement(placement_id),
  CONSTRAINT progress_report_adviser_id_fkey FOREIGN KEY (adviser_id) REFERENCES public.faculty_adviser(adviser_id)
);
CREATE TABLE public.performance_evaluation (
  eval_id uuid NOT NULL DEFAULT gen_random_uuid(),
  placement_id uuid NOT NULL,
  rep_id uuid NOT NULL,
  score numeric DEFAULT NULL::numeric,
  remarks text,
  date_rated date NOT NULL DEFAULT CURRENT_DATE,
  CONSTRAINT performance_evaluation_pkey PRIMARY KEY (eval_id),
  CONSTRAINT performance_evaluation_placement_id_fkey FOREIGN KEY (placement_id) REFERENCES public.placement(placement_id),
  CONSTRAINT performance_evaluation_rep_id_fkey FOREIGN KEY (rep_id) REFERENCES public.hte_representative(rep_id)
);
CREATE TABLE public.hte_evaluation (
  hte_eval_id uuid NOT NULL DEFAULT gen_random_uuid(),
  placement_id uuid NOT NULL,
  evaluator_id uuid NOT NULL,
  rating numeric DEFAULT NULL::numeric,
  comments text,
  CONSTRAINT hte_evaluation_pkey PRIMARY KEY (hte_eval_id),
  CONSTRAINT hte_evaluation_placement_id_fkey FOREIGN KEY (placement_id) REFERENCES public.placement(placement_id),
  CONSTRAINT hte_evaluation_evaluator_id_fkey FOREIGN KEY (evaluator_id) REFERENCES public.users(user_id)
);
CREATE TABLE public.final_grade (
  grade_id uuid NOT NULL DEFAULT gen_random_uuid(),
  placement_id uuid NOT NULL,
  coordinator_id uuid NOT NULL,
  letter_grade character varying DEFAULT NULL::character varying,
  date_encoded timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT final_grade_pkey PRIMARY KEY (grade_id),
  CONSTRAINT final_grade_placement_id_fkey FOREIGN KEY (placement_id) REFERENCES public.placement(placement_id),
  CONSTRAINT final_grade_coordinator_id_fkey FOREIGN KEY (coordinator_id) REFERENCES public.practicum_coordinator(coordinator_id)
);
CREATE TABLE public.skill_assessment (
  assessment_id uuid NOT NULL DEFAULT gen_random_uuid(),
  program_id uuid NOT NULL,
  title character varying DEFAULT NULL::character varying,
  criteria jsonb,
  created_by uuid NOT NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT skill_assessment_pkey PRIMARY KEY (assessment_id),
  CONSTRAINT skill_assessment_program_id_fkey FOREIGN KEY (program_id) REFERENCES public.program(program_id),
  CONSTRAINT skill_assessment_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.users(user_id)
);
CREATE TABLE public.assessment_result (
  result_id uuid NOT NULL DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL,
  assessment_id uuid NOT NULL,
  recommended_hte_id uuid,
  score numeric DEFAULT NULL::numeric,
  taken_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT assessment_result_pkey PRIMARY KEY (result_id),
  CONSTRAINT assessment_result_student_id_fkey FOREIGN KEY (student_id) REFERENCES public.student(student_id),
  CONSTRAINT assessment_result_assessment_id_fkey FOREIGN KEY (assessment_id) REFERENCES public.skill_assessment(assessment_id),
  CONSTRAINT assessment_result_recommended_hte_id_fkey FOREIGN KEY (recommended_hte_id) REFERENCES public.hte_company(hte_id)
);
CREATE TABLE public.student_status_log (
  log_id uuid NOT NULL DEFAULT gen_random_uuid(),
  placement_id uuid NOT NULL,
  flag_type character varying NOT NULL,
  flagged_date timestamp with time zone NOT NULL DEFAULT now(),
  resolved boolean NOT NULL DEFAULT false,
  resolved_at timestamp with time zone,
  CONSTRAINT student_status_log_pkey PRIMARY KEY (log_id),
  CONSTRAINT student_status_log_placement_id_fkey FOREIGN KEY (placement_id) REFERENCES public.placement(placement_id)
);
CREATE TABLE public.pre_deployment_stage (
  stage_id uuid NOT NULL DEFAULT gen_random_uuid(),
  stage_number smallint NOT NULL,
  stage_name character varying NOT NULL,
  description text,
  requires_file boolean NOT NULL DEFAULT true,
  CONSTRAINT pre_deployment_stage_pkey PRIMARY KEY (stage_id)
);
CREATE TABLE public.student_stage_submission (
  submission_id uuid NOT NULL DEFAULT gen_random_uuid(),
  placement_id uuid NOT NULL,
  stage_id uuid NOT NULL,
  file_url text,
  status character varying NOT NULL DEFAULT 'pending'::character varying,
  remarks text,
  submitted_at timestamp with time zone NOT NULL DEFAULT now(),
  reviewed_by uuid,
  reviewed_at timestamp with time zone,
  CONSTRAINT student_stage_submission_pkey PRIMARY KEY (submission_id),
  CONSTRAINT student_stage_submission_placement_id_fkey FOREIGN KEY (placement_id) REFERENCES public.placement(placement_id),
  CONSTRAINT student_stage_submission_stage_id_fkey FOREIGN KEY (stage_id) REFERENCES public.pre_deployment_stage(stage_id),
  CONSTRAINT student_stage_submission_reviewed_by_fkey FOREIGN KEY (reviewed_by) REFERENCES public.users(user_id)
);
CREATE TABLE public.student_hte_preference (
  preference_id uuid NOT NULL DEFAULT gen_random_uuid(),
  placement_id uuid NOT NULL,
  hte_id uuid NOT NULL,
  rank smallint NOT NULL,
  source character varying NOT NULL DEFAULT 'sba_recommended'::character varying,
  confirmed_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT student_hte_preference_pkey PRIMARY KEY (preference_id),
  CONSTRAINT student_hte_preference_placement_id_fkey FOREIGN KEY (placement_id) REFERENCES public.placement(placement_id),
  CONSTRAINT student_hte_preference_hte_id_fkey FOREIGN KEY (hte_id) REFERENCES public.hte_company(hte_id)
);
