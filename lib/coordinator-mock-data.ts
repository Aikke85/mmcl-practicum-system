export const COORDINATOR_MOCK_STAGES = [
  "Application",
  "Requirements",
  "Endorsement",
  "Placement",
  "Deployment",
  "Monitoring",
  "Evaluation",
  "Completion",
] as const;

export type CoordinatorMockStage = (typeof COORDINATOR_MOCK_STAGES)[number];
export type CoordinatorMockStatus =
  | "Under Review"
  | "Requirements Pending"
  | "Endorsed"
  | "Placement Pending"
  | "Deployed"
  | "Monitoring"
  | "For Evaluation"
  | "Completed";

export type CoordinatorMockStudent = {
  id: string;
  studentNumber: string;
  name: string;
  program: string;
  enrollmentBatch: string;
  stage: CoordinatorMockStage;
  status: CoordinatorMockStatus;
  company: string;
  adviser: string | null;
  requirementsStatus: "Complete" | "In progress" | "Incomplete";
  placementStatus: "Not started" | "Pending" | "Confirmed";
  monitoringStatus: "Not started" | "Scheduled" | "Active" | "Complete";
  evaluationStatus: "Not started" | "Pending" | "Submitted" | "Complete";
  exportEligibility: "Not eligible" | "Eligible";
};

type MockStudentSeed = {
  name: string;
  batch: "2023" | "2024" | "2025";
  program: string;
  company: string;
  adviser: string | null;
};

const STUDENT_SEEDS: MockStudentSeed[] = [
  { name: "Gian Kyruh Acosta", batch: "2023", program: "BS Information Technology", company: "NorthPeak Software Solutions", adviser: "Prof. Revano" },
  { name: "Raikken Dipus", batch: "2023", program: "BS Information Technology", company: "Vantage Data Systems", adviser: "Prof. Revano" },
  { name: "Darren Gonzales", batch: "2023", program: "BS Information Technology", company: "Cabuyao IT Services Corp.", adviser: "Prof. Santos" },
  { name: "Alyssa Mae Villanueva", batch: "2023", program: "BS Computer Science", company: "Lakeside Digital Labs", adviser: "Prof. Marasigan" },
  { name: "Joshua Miguel Reyes", batch: "2023", program: "BS Information Technology", company: "Cabuyao IT Services Corp.", adviser: "Prof. Santos" },
  { name: "Mikaela Joy Santos", batch: "2023", program: "BS Computer Science", company: "NorthPeak Software Solutions", adviser: "Prof. Revano" },
  { name: "Carlo Andres Mendoza", batch: "2023", program: "BS Information Technology", company: "Vantage Data Systems", adviser: null },
  { name: "Beatrice Anne Flores", batch: "2023", program: "BS Information Technology", company: "Lakeside Digital Labs", adviser: "Prof. Marasigan" },
  { name: "Noel Patrick Cruz", batch: "2024", program: "BS Information Technology", company: "NorthPeak Software Solutions", adviser: "Prof. Revano" },
  { name: "Sofia Isabelle Lim", batch: "2024", program: "BS Computer Science", company: "Vantage Data Systems", adviser: "Prof. Santos" },
  { name: "Gabriel Luis Navarro", batch: "2024", program: "BS Information Technology", company: "Cabuyao IT Services Corp.", adviser: "Prof. Santos" },
  { name: "Hannah Nicole Bautista", batch: "2024", program: "BS Computer Science", company: "Lakeside Digital Labs", adviser: null },
  { name: "Miguel Angelo Garcia", batch: "2024", program: "BS Information Technology", company: "NorthPeak Software Solutions", adviser: "Prof. Revano" },
  { name: "Ella Marie Torres", batch: "2024", program: "BS Information Technology", company: "Vantage Data Systems", adviser: "Prof. Santos" },
  { name: "Nathaniel Paul Aquino", batch: "2024", program: "BS Computer Science", company: "Cabuyao IT Services Corp.", adviser: "Prof. Marasigan" },
  { name: "Clarisse Joy Dela Cruz", batch: "2024", program: "BS Information Technology", company: "Lakeside Digital Labs", adviser: null },
  { name: "Adrian Vincent Tan", batch: "2025", program: "BS Information Technology", company: "NorthPeak Software Solutions", adviser: "Prof. Revano" },
  { name: "Kyla Beatriz Ramos", batch: "2025", program: "BS Computer Science", company: "Vantage Data Systems", adviser: "Prof. Santos" },
  { name: "Marco Luis Fernandez", batch: "2025", program: "BS Information Technology", company: "Cabuyao IT Services Corp.", adviser: "Prof. Marasigan" },
  { name: "Janelle Marie Ong", batch: "2025", program: "BS Computer Science", company: "Lakeside Digital Labs", adviser: null },
  { name: "Rafael Dominic Castillo", batch: "2025", program: "BS Information Technology", company: "NorthPeak Software Solutions", adviser: "Prof. Revano" },
  { name: "Angela Sofia Mercado", batch: "2025", program: "BS Information Technology", company: "Vantage Data Systems", adviser: "Prof. Santos" },
  { name: "Luis Antonio Cabrera", batch: "2025", program: "BS Computer Science", company: "Cabuyao IT Services Corp.", adviser: "Prof. Marasigan" },
  { name: "Patricia Louise Uy", batch: "2025", program: "BS Information Technology", company: "Lakeside Digital Labs", adviser: null },
  { name: "Ethan Gabriel Salazar", batch: "2023", program: "BS Information Technology", company: "NorthPeak Software Solutions", adviser: "Prof. Revano" },
  { name: "Mary Grace Pineda", batch: "2023", program: "BS Computer Science", company: "Vantage Data Systems", adviser: "Prof. Santos" },
  { name: "John Carlo Manalo", batch: "2024", program: "BS Information Technology", company: "Cabuyao IT Services Corp.", adviser: "Prof. Marasigan" },
  { name: "Francesca Mae Rivera", batch: "2024", program: "BS Computer Science", company: "Lakeside Digital Labs", adviser: null },
  { name: "Daniel Jose Herrera", batch: "2025", program: "BS Information Technology", company: "NorthPeak Software Solutions", adviser: "Prof. Revano" },
  { name: "Nicole Andrea Valdez", batch: "2025", program: "BS Computer Science", company: "Vantage Data Systems", adviser: "Prof. Santos" },
  { name: "Samuel Miguel David", batch: "2024", program: "BS Information Technology", company: "Cabuyao IT Services Corp.", adviser: "Prof. Marasigan" },
  { name: "Isabel Camille Yao", batch: "2023", program: "BS Computer Science", company: "Lakeside Digital Labs", adviser: null },
];

function detailsForStage(stage: CoordinatorMockStage) {
  const stageIndex = COORDINATOR_MOCK_STAGES.indexOf(stage);
  return {
    status: ["Under Review", "Requirements Pending", "Endorsed", "Placement Pending", "Deployed", "Monitoring", "For Evaluation", "Completed"][stageIndex] as CoordinatorMockStatus,
    requirementsStatus: stageIndex >= 2 ? "Complete" : stageIndex === 1 ? "In progress" : "Incomplete",
    placementStatus: stageIndex >= 4 ? "Confirmed" : stageIndex === 3 ? "Pending" : "Not started",
    monitoringStatus: stageIndex >= 7 ? "Complete" : stageIndex >= 5 ? "Active" : stageIndex === 4 ? "Scheduled" : "Not started",
    evaluationStatus: stageIndex >= 7 ? "Complete" : stageIndex === 6 ? "Submitted" : stageIndex >= 5 ? "Pending" : "Not started",
    exportEligibility: stageIndex === 7 ? "Eligible" : "Not eligible",
  } as const;
}

export const COORDINATOR_MOCK_STUDENTS: CoordinatorMockStudent[] = STUDENT_SEEDS.map((seed, index) => {
  const stage = COORDINATOR_MOCK_STAGES[index % COORDINATOR_MOCK_STAGES.length];
  const uniqueId = String(250620 + index).padStart(6, "0");

  return {
    id: `${seed.batch}-${uniqueId}`,
    studentNumber: `${seed.batch}${uniqueId}`,
    name: seed.name,
    program: seed.program,
    enrollmentBatch: seed.batch,
    stage,
    company: seed.company,
    adviser: seed.adviser,
    ...detailsForStage(stage),
  };
});

export const COORDINATOR_MOCK_FACULTY_ADVISERS = [
  "Prof. Revano",
  "Prof. Santos",
  "Prof. Marasigan",
];

export const COORDINATOR_MOCK_COMPANY_LOCATIONS: Record<string, string> = {
  "NorthPeak Software Solutions": "Ayala Ave, Makati City",
  "Vantage Data Systems": "National Hwy, Biñan, Laguna",
  "Cabuyao IT Services Corp.": "Pulo Diezmo Rd, Cabuyao City",
  "Lakeside Digital Labs": "Local mock placement location",
};
