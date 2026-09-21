import type { StatusTone } from "@/lib/data";

export type WorkflowState = "completed" | "current" | "upcoming";

export type StudentRecord = {
  id: string;
  name: string;
  studentNumber: string;
  program: string;
  section: string;
  status: "Deployed" | "Endorsed" | "Under Review";
  statusTone: StatusTone;
  academicYear: string;
  email: string;
  phone: string;
  company: string;
  location: string;
  adviser: string;
  currentStep: number;
  workflow: { label: string; state: WorkflowState }[];
  requirements: { name: string; status: "Verified" | "Pending" | "Not submitted" }[];
  timeline: { label: string; state: WorkflowState; detail?: string }[];
  application: {
    status: string;
    submitted: string;
    period: string;
    history: { label: string; detail: string }[];
  };
  monitoring: {
    status: string;
    date: string;
    observation: string;
    performance: string;
    concern: string;
  };
  evaluation: { status: string; result: string; detail: string };
};

const WORKFLOW_LABELS = [
  "Application",
  "Requirements",
  "Endorsement",
  "Placement",
  "Deployment",
  "Monitoring",
  "Evaluation",
  "Completion",
];

function workflow(currentStep: number) {
  return WORKFLOW_LABELS.map((label, index) => ({
    label,
    state:
      index < currentStep
        ? ("completed" as const)
        : index === currentStep
          ? ("current" as const)
          : ("upcoming" as const),
  }));
}

export const STUDENT_RECORDS: StudentRecord[] = [
  {
    id: "gian-kyruh-acosta",
    name: "Gian Kyruh Acosta",
    studentNumber: "2023-100234",
    program: "BS Information Technology",
    section: "BSIT-4A",
    status: "Deployed",
    statusTone: "green",
    academicYear: "AY 2026-2027",
    email: "gian.acosta@mmcl.edu.ph",
    phone: "Contact information on file",
    company: "NorthPeak Software Solutions",
    location: "Ayala Ave, Makati City",
    adviser: "Prof. Revano",
    currentStep: 4,
    workflow: workflow(4),
    requirements: [
      { name: "Application record", status: "Verified" },
      { name: "Placement record", status: "Verified" },
      { name: "Supervision record", status: "Verified" },
    ],
    timeline: [
      { label: "Application submitted", state: "completed" },
      { label: "Requirements verified", state: "completed" },
      { label: "Endorsed", state: "completed" },
      { label: "Placement confirmed", state: "completed" },
      { label: "Deployment started", state: "current" },
      { label: "Monitoring", state: "upcoming" },
      { label: "Evaluation", state: "upcoming" },
      { label: "Completion", state: "upcoming" },
    ],
    application: {
      status: "Approved for deployment",
      submitted: "Submission recorded in the student application record.",
      period: "Practicum period is recorded in the application file.",
      history: [
        { label: "Application submitted", detail: "Application record received and queued for review." },
        { label: "Application endorsed", detail: "Endorsement completed before placement." },
        { label: "Deployment confirmed", detail: "Host training establishment confirmed." },
      ],
    },
    monitoring: {
      status: "Currently deployed",
      date: "Jul 3, 2026",
      observation: "Student is well-integrated with the development team; workstation and equipment confirmed adequate.",
      performance: "On track",
      concern: "No active concern recorded.",
    },
    evaluation: {
      status: "Pending evaluation",
      result: "No final evaluation result available.",
      detail: "The evaluation record will appear here when submitted by the assigned evaluator.",
    },
  },
  {
    id: "raikken-dipus",
    name: "Raikken Dipus",
    studentNumber: "2023-100241",
    program: "BS Information Technology",
    section: "BSIT-4A",
    status: "Endorsed",
    statusTone: "blue",
    academicYear: "AY 2026-2027",
    email: "raikken.dipus@mmcl.edu.ph",
    phone: "Contact information on file",
    company: "Vantage Data Systems",
    location: "National Hwy, Biñan, Laguna",
    adviser: "Prof. Revano",
    currentStep: 2,
    workflow: workflow(2),
    requirements: [
      { name: "Application record", status: "Verified" },
      { name: "Placement record", status: "Pending" },
      { name: "Supervision record", status: "Not submitted" },
    ],
    timeline: [
      { label: "Application submitted", state: "completed" },
      { label: "Requirements verified", state: "completed" },
      { label: "Endorsed", state: "current" },
      { label: "Placement confirmed", state: "upcoming" },
      { label: "Deployment started", state: "upcoming" },
      { label: "Monitoring", state: "upcoming" },
      { label: "Evaluation", state: "upcoming" },
      { label: "Completion", state: "upcoming" },
    ],
    application: {
      status: "Endorsed",
      submitted: "Submission recorded in the student application record.",
      period: "Practicum period is recorded in the application file.",
      history: [
        { label: "Application submitted", detail: "Application record received and reviewed." },
        { label: "Requirements verified", detail: "Available requirements verified by the coordinator." },
        { label: "Endorsement issued", detail: "Student is ready for placement coordination." },
      ],
    },
    monitoring: {
      status: "Not yet deployed",
      date: "No monitoring record yet",
      observation: "A supervision record will be available after deployment.",
      performance: "Not available",
      concern: "Placement confirmation is still pending.",
    },
    evaluation: {
      status: "Not started",
      result: "No evaluation result available.",
      detail: "Evaluation information will appear after the monitoring stage.",
    },
  },
  {
    id: "darren-gonzales",
    name: "Darren Gonzales",
    studentNumber: "2023-100256",
    program: "BS Information Technology",
    section: "BSIT-4A",
    status: "Under Review",
    statusTone: "amber",
    academicYear: "AY 2026-2027",
    email: "darren.gonzales@mmcl.edu.ph",
    phone: "Contact information on file",
    company: "Cabuyao IT Services Corp.",
    location: "Pulo Diezmo Rd, Cabuyao City",
    adviser: "Prof. Santos",
    currentStep: 1,
    workflow: workflow(1),
    requirements: [
      { name: "Application record", status: "Verified" },
      { name: "Placement record", status: "Pending" },
      { name: "Supervision record", status: "Not submitted" },
    ],
    timeline: [
      { label: "Application submitted", state: "completed" },
      { label: "Requirements verified", state: "current" },
      { label: "Endorsed", state: "upcoming" },
      { label: "Placement confirmed", state: "upcoming" },
      { label: "Deployment started", state: "upcoming" },
      { label: "Monitoring", state: "upcoming" },
      { label: "Evaluation", state: "upcoming" },
      { label: "Completion", state: "upcoming" },
    ],
    application: {
      status: "Under coordinator review",
      submitted: "Submission recorded in the student application record.",
      period: "Practicum period is recorded in the application file.",
      history: [
        { label: "Application submitted", detail: "Application record received and queued for review." },
        { label: "Requirement review opened", detail: "One or more records require coordinator verification." },
      ],
    },
    monitoring: {
      status: "Not yet deployed",
      date: "No monitoring record yet",
      observation: "A supervision record will be available after deployment.",
      performance: "Not available",
      concern: "Requirement verification is still pending.",
    },
    evaluation: {
      status: "Not started",
      result: "No evaluation result available.",
      detail: "Evaluation information will appear after the monitoring stage.",
    },
  },
];

export function getStudentRecord(id: string) {
  return STUDENT_RECORDS.find((student) => student.id === id);
}
