export type StatusTone = "green" | "blue" | "amber";

export const STATUS_TONE: Record<string, StatusTone> = {
  Deployed: "green",
  Endorsed: "blue",
  "Under Review": "amber",
};

export const COMPANIES = [
  {
    name: "NorthPeak Software Solutions",
    addr: "Ayala Ave, Makati City",
    pos: [30, 60] as [number, number],
  },
  {
    name: "Vantage Data Systems",
    addr: "National Hwy, Biñan, Laguna",
    pos: [55, 30] as [number, number],
  },
  {
    name: "Cabuyao IT Services Corp.",
    addr: "Pulo Diezmo Rd, Cabuyao City",
    pos: [75, 65] as [number, number],
  },
];

export const STUDENT = {
  name: "Gian Kyruh Acosta",
  sub: "BSIT-4A · Practicum Applicant",
  skills: [
    { label: "Technical Skills", value: 88 },
    { label: "Communication", value: 76 },
    { label: "Problem-Solving", value: 82 },
    { label: "Teamwork", value: 90 },
  ],
  companies: [
    {
      name: "NorthPeak Software Solutions",
      match: 94,
      industry: "Web & Mobile Development",
      loc: "Makati City",
      slots: 3,
    },
    {
      name: "Vantage Data Systems",
      match: 87,
      industry: "Data Analytics",
      loc: "Biñan, Laguna",
      slots: 2,
    },
    {
      name: "Cabuyao IT Services Corp.",
      match: 81,
      industry: "IT Support & Networking",
      loc: "Cabuyao City",
      slots: 5,
    },
  ],
  steps: ["Applied", "Under Review", "Endorsed", "Deployed", "Completed"],
  currentStep: 1,
  notifs: [
    {
      text: "Your skill assessment results are ready.",
      time: "2h ago",
      tone: "green" as const,
    },
    {
      text: "NorthPeak Software Solutions viewed your profile.",
      time: "5h ago",
      tone: "blue" as const,
    },
    {
      text: "Prof. Revano sent you a message about your endorsement.",
      time: "1d ago",
      tone: "amber" as const,
    },
  ],
};

export const FACULTY = {
  name: "Prof. Teodoro Revano",
  sub: "Practicum Adviser · CCIS",
  students: [
    {
      name: "Gian Kyruh Acosta",
      company: "NorthPeak Software Solutions",
      status: "Deployed",
      progress: 65,
      updated: "Jul 3",
    },
    {
      name: "Raikken Dipus",
      company: "Vantage Data Systems",
      status: "Endorsed",
      progress: 40,
      updated: "Jul 2",
    },
    {
      name: "Darren Gonzales",
      company: "Cabuyao IT Services Corp.",
      status: "Under Review",
      progress: 20,
      updated: "Jul 1",
    },
  ],
  logs: [
    {
      date: "Jul 3, 2026",
      company: "NorthPeak Software Solutions",
      note: "Site visit completed. Student is well-integrated with the dev team; workstation and equipment confirmed adequate.",
    },
    {
      date: "Jun 28, 2026",
      company: "Vantage Data Systems",
      note: "Virtual check-in. Supervisor reports consistent attendance; minor concern on task documentation.",
    },
  ],
  chart: [
    { label: "Deployed", value: 48 },
    { label: "Endorsed", value: 27 },
    { label: "Under Review", value: 18 },
    { label: "Completed", value: 7 },
  ],
};

export const COORDINATOR = {
  name: "Adomar Ilao",
  sub: "Practicum Coordinator · CCIS",
  students: [
    {
      name: "Gian Kyruh Acosta",
      status: "Deployed",
      company: "NorthPeak Software Solutions",
      adviser: "Prof. Revano",
    },
    {
      name: "Raikken Dipus",
      status: "Endorsed",
      company: "Vantage Data Systems",
      adviser: "Prof. Revano",
    },
    {
      name: "Darren Gonzales",
      status: "Under Review",
      company: "Cabuyao IT Services Corp.",
      adviser: "Prof. Santos",
    },
  ],
  faculty: [
    { name: "Prof. Teodoro Revano", load: 18, cap: 25 },
    { name: "Prof. Michael Santos", load: 14, cap: 25 },
    { name: "Prof. Anna Marasigan", load: 9, cap: 20 },
  ],
  eligible: [
    { name: "Gian Kyruh Acosta", req: "All requirements complete" },
    { name: "Raikken Dipus", req: "All requirements complete" },
    { name: "Darren Gonzales", req: "Pending: MOA signature" },
  ],
};
