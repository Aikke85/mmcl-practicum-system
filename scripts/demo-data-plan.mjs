// The defense demo data (PLT-3) as plain records: no database, no IDs, no randomness.
// scripts/demo-data.mjs writes it; tests/demo-data.test.ts checks it.
//
// Synthetic only (decision A5): invented names, 2099demo.* school emails, demo.*@example.com
// supervisors. Required hours come from the program setting (BMMA and BSME 480, BSIT and BSCS
// none), never invented here. Hours use the app's own lunch rule (lib/time.ts, decision C7).
import { addDays, dtrHours, mondayOf } from "../lib/time.ts";

export const PAST_TERM = { name: "AY 2025-2026 Term 3", starts_on: "2026-04-06", ends_on: "2026-07-31" };

const COMPANIES = [
  { key: "bayside", name: "Bayside Cloud Works", industry: "Cloud and web services", address: "Greenfield Avenue", city: "Santa Rosa, Laguna", lat: 14.3122, lng: 121.1114, contact_person: "Lorna Bautista", contact_position: "Engineering Manager", slots: 6, competency_requirements: { software: 3.5, data: 3, project: 2.5 }, moa: { status: "active", date_signed: "2025-08-01", expiry_date: "2027-07-31" } },
  { key: "carmona", name: "Carmona Robotics Assembly", industry: "Automation and manufacturing", address: "Governor's Drive", city: "Carmona, Cavite", lat: 14.3132, lng: 121.0577, contact_person: "Ernesto Dizon", contact_position: "Plant Supervisor", slots: 5, competency_requirements: { network: 3, project: 3 }, moa: { status: "active", date_signed: "2025-02-15", expiry_date: "2027-02-14" } },
  { key: "sanpedro", name: "San Pedro Pixel Studio", industry: "Animation and design", address: "Pacita Avenue", city: "San Pedro, Laguna", lat: 14.3595, lng: 121.0473, contact_person: "Celia Navarro", contact_position: "Creative Director", slots: 4, competency_requirements: { communication: 3.5, project: 3 }, moa: { status: "active", date_signed: "2025-05-20", expiry_date: "2027-05-19" } },
  { key: "losbanos", name: "Los Baños GreenData Lab", industry: "Agricultural data and research", address: "Lopez Avenue", city: "Los Baños, Laguna", lat: 14.1699, lng: 121.2441, contact_person: "Ramil Ocampo", contact_position: "Research Lead", slots: 4, competency_requirements: { data: 3.5, business: 2.5 }, moa: { status: "active", date_signed: "2025-09-01", expiry_date: "2027-08-31" } },
  { key: "silang", name: "Silang Agritech Systems", industry: "IoT and farm technology", address: "Aguinaldo Highway", city: "Silang, Cavite", lat: 14.2306, lng: 120.975, contact_person: "Grace Mendoza", contact_position: "Operations Head", slots: 3, competency_requirements: { network: 3, software: 2.5 }, moa: { status: "active", date_signed: "2024-12-29", expiry_date: "2026-12-28" } },
  { key: "tagaytay", name: "Tagaytay Hospitality Systems", industry: "Hotel software", address: "Tagaytay-Nasugbu Road", city: "Tagaytay, Cavite", lat: 14.1153, lng: 120.9621, contact_person: "Ben Aquino", contact_position: "IT Lead", slots: 2, competency_requirements: { software: 3, business: 3 }, moa: { status: "expired", date_signed: "2024-11-01", expiry_date: "2026-10-31" } },
];
// Invented one-line profiles (walkthrough finding F5); synthetic like the companies themselves.
const COMPANY_DESCRIPTIONS = {
  bayside: "Builds and hosts web applications for small and mid-sized businesses in Laguna.",
  carmona: "Assembles and tests robotic arms and conveyor systems for local factories.",
  sanpedro: "Produces 2D animation, motion graphics and brand design for advertising clients.",
  losbanos: "Collects and analyzes crop and weather data for farm research projects.",
  silang: "Designs sensor networks that monitor soil, water and greenhouse conditions.",
  tagaytay: "Develops booking and front-desk software for hotels and resorts.",
};
const companyName = Object.fromEntries(COMPANIES.map((c) => [c.key, c.name]));

const STAFF = [
  { key: "carmen", role: "coordinator", name: "Carmen Villanueva (demo)", program: "BSCS" },
  { key: "diego", role: "coordinator", name: "Diego Ramos (demo)", program: "BMMA" },
  { key: "rosa", role: "coordinator", name: "Rosa Evangelista (demo)", program: "BSME" },
  { key: "teresa", role: "faculty", name: "Prof. Teresa Santiago (demo)", program: "BSIT" },
  { key: "joanna", role: "faculty", name: "Prof. Joanna Lim (demo)", program: "BSCS" },
  { key: "miguel", role: "faculty", name: "Prof. Miguel Torres (demo)", program: "BMMA" },
  { key: "ricardo", role: "faculty", name: "Prof. Ricardo Flores (demo)", program: "BSME" },
].map((s) => ({ ...s, email: `2099demo.${s.key}@live.mcl.edu.ph`, max_load: s.role === "faculty" ? 8 : undefined }));

// One supervisor per company with an active MOA (Tagaytay's has expired).
const SUPERVISORS = COMPANIES.filter((c) => c.moa.status === "active").map((c) => ({
  role: "hte",
  name: `${c.contact_person} (demo supervisor)`,
  email: `demo.${c.contact_person.split(" ")[0].toLowerCase()}@example.com`,
  company: c.name,
  position: c.contact_position,
}));
const supervisorOf = Object.fromEntries(SUPERVISORS.map((s) => [s.company, s.email]));
const adviserEmail = (key) => `2099demo.${key}@live.mcl.edu.ph`;
const ADVISER_FOR = { BSIT: "teresa", BSCS: "joanna", BMMA: "miguel", BSME: "ricardo" };
const COORDINATOR_FOR = { BSCS: "carmen", BMMA: "diego", BSME: "rosa" }; // BSIT: the seed's Maria (the script looks her up)
const PROGRAM_HOURS = { BSIT: null, BSCS: null, BMMA: 480, BSME: 480 };

export const DEMO_MARKERS = {
  userEmail: /^(2099demo\.[a-z]+@live\.mcl\.edu\.ph|demo\.[a-z]+@example\.com)$/,
  companyNames: COMPANIES.map((c) => c.name),
  pastTermName: PAST_TERM.name,
  newSections: ["BSCS-4B", "BSME-4A"],
};

// [first name, last name, program, section, stage, company key, detail]
/** @type {[string, string, string, string | null, string, string | null, string | null][]} */
const PEOPLE = [
  // Pre-practicum (6)
  ["Andrea", "Cruz", "BSIT", "BSIT-4A", "pre", null, "not_qualified"],
  ["Benjo", "Reyes", "BSCS", "BSCS-4B", "pre", null, "not_qualified"],
  ["Celine", "Aragon", "BSME", "BSME-4A", "pre", null, "qualified"],
  ["Dominic", "Uy", "BSIT", "BSIT-4B", "pre", "losbanos", "requested"],
  ["Erika", "Salazar", "BMMA", "BMMA-4B", "pre", "sanpedro", "issued"],
  ["Felix", "Manalo", "BSCS", "BSCS-4A", "pre", "bayside", "not_accepted"],
  // During (11)
  ["Gabriel", "Tan", "BSIT", "BSIT-4A", "during", "bayside", "rejected_day"],
  ["Hannah", "Lopez", "BSCS", "BSCS-4A", "during", "bayside", "returned_journal"],
  ["Ivan", "Castro", "BSIT", "BSIT-4B", "during", "carmona", null],
  ["Jasmine", "Rivera", "BSME", "BSME-4A", "during", "carmona", null],
  ["Kevin", "Morales", "BMMA", "BMMA-4B", "during", "sanpedro", null],
  ["Lea", "Fernandez", "BSIT", "BSIT-4A", "during", "sanpedro", null],
  ["Marco", "Gutierrez", "BSCS", "BSCS-4B", "during", "losbanos", null],
  ["Nina", "Pascual", "BSIT", "BSIT-4B", "during", "losbanos", null],
  ["Oscar", "Domingo", "BSME", "BSME-4A", "during", "silang", null],
  ["Patricia", "Valdez", "BSIT", "BSIT-4A", "during", "silang", null],
  ["Quentin", "Ramirez", "BMMA", "BMMA-4B", "during", "sanpedro", null],
  // Finished (5)
  ["Rachel", "Mercado", "BSIT", "BSIT-4A", "finished", "bayside", null],
  ["Samuel", "Navarro", "BSCS", "BSCS-4A", "finished", "losbanos", null],
  ["Tricia", "Soriano", "BMMA", "BMMA-4B", "finished", "sanpedro", null],
  ["Ulysses", "Bernardo", "BSME", "BSME-4A", "finished", "carmona", "low_rating"],
  ["Vanessa", "Ignacio", "BSIT", "BSIT-4B", "finished", "carmona", null],
  // Past term (3): completed last term, no current-term record (DUR-24)
  ["Wendell", "Aquino", "BSIT", null, "past", "bayside", null],
  ["Xyza", "Robles", "BSIT", null, "past", "losbanos", null],
  ["Yvonne", "Dela Paz", "BMMA", null, "past", "sanpedro", null],
];

// Deployed students started in October, so by mid-December they are part-way (below 480 h) with a January end.
// Finished and past students train until they reach DEMO_PACE_HOURS; their end date is that day (2026-12-13, aike).
const START = { during: ["2026-10-05", "2026-10-12", "2026-10-19"], finished: ["2026-06-29", "2026-07-06"], past: ["2026-04-13"] };
const END = { during: "2027-01-15" };
const DEMO_PACE_HOURS = 480;
const JOURNAL_LINES = [
  "Joined the team's planning meeting and set up my workstation and accounts.",
  "Worked on assigned tickets with my mentor and documented what I learned.",
  "Tested a new feature, logged the issues I found and helped fix two of them.",
  "Prepared a short report on the week's tasks and presented it to my supervisor.",
  "Shadowed a senior staff member on a client request and wrote the meeting notes.",
];

function weekdays(from, to) {
  const out = [];
  for (let d = from; d <= to; d = addDays(d, 1)) {
    const day = new Date(`${d}T00:00:00Z`).getUTCDay();
    if (day >= 1 && day <= 5) out.push(d);
  }
  return out;
}

/** Weekdays from `start` until the hours reach `target` (the late-day rule below is the same). */
function daysToTarget(i, start, target) {
  const days = [];
  let total = 0;
  for (let d = start, n = 0; total < target; d = addDays(d, 1)) {
    const day = new Date(`${d}T00:00:00Z`).getUTCDay();
    if (day < 1 || day > 5) continue;
    days.push(d);
    total += dtrHours((n + i) % 9 === 4 ? "08:30" : "08:00", "17:00");
    n++;
  }
  return days;
}

export function timeRecords(i, stage, start, end, today, detail) {
  const days = stage === "finished" || stage === "past" ? daysToTarget(i, start, DEMO_PACE_HOURS) : weekdays(start, end < today ? end : addDays(today, -1));
  // The rejected day is the last one already reviewed, so it shows near the top of the student's list (finding F10).
  const rejectedIndex = days.findLastIndex((date) => date < addDays(today, -7));
  return days.map((date, n) => {
    const late = (n + i) % 9 === 4;
    const time_in = late ? "08:30" : "08:00";
    const time_out = "17:00";
    const recent = stage === "during" && date >= addDays(today, -7);
    let status = recent ? "pending" : "approved";
    let review_reason = null;
    if (detail === "rejected_day" && n === rejectedIndex) {
      status = "rejected";
      review_reason = "The time out does not match the company logbook. Please correct it and send it again.";
    }
    return { date, time_in, time_out, hours: dtrHours(time_in, time_out), status, attendance: late ? "late" : "present", review_reason };
  });
}

// A week's journal is sent on its Friday, the supervisor approves it the next Monday and the adviser reviews it
// two weeks after the week began. A review that would fall today or later is still waiting (2026-12-13).
const JOURNAL_SENT = 4;
const SUPERVISOR_REVIEW = 7;
const ADVISER_REVIEW = 14;

export function journals(i, stage, dtr, detail, today) {
  const weeks = [...new Set(dtr.map((d) => mondayOf(d.date)))].filter((w) => addDays(w, JOURNAL_SENT) < today);
  return weeks.map((week_date, n) => {
    const content = `Week ${n + 1}: ${JOURNAL_LINES[(n + i) % JOURNAL_LINES.length]}`;
    const submitted_at = `${addDays(week_date, JOURNAL_SENT)}T17:00:00+08:00`;
    const repDay = addDays(week_date, SUPERVISOR_REVIEW);
    const adviserDay = addDays(week_date, ADVISER_REVIEW);
    if (repDay >= today) return { week_date, content, status: "submitted", adviser_remarks: null, rep_status: "pending", submitted_at, rep_reviewed_at: null, reviewed_at: null };
    const rep_reviewed_at = `${repDay}T10:00:00+08:00`;
    if (adviserDay >= today) return { week_date, content, status: "submitted", adviser_remarks: null, rep_status: "approved", submitted_at, rep_reviewed_at, reviewed_at: null };
    const reviewed_at = `${adviserDay}T15:00:00+08:00`;
    if (stage === "during" && detail === "returned_journal" && n === 3) {
      return { week_date, content, status: "returned", adviser_remarks: "Please describe what you did each day, not only the topics.", rep_status: "approved", submitted_at, rep_reviewed_at, reviewed_at };
    }
    return { week_date, content, status: "acknowledged", adviser_remarks: n % 4 === 0 ? "Good progress. Keep it up." : null, rep_status: "approved", submitted_at, rep_reviewed_at, reviewed_at };
  });
}

/** Every dated step of one student's practicum, in order (2026-12-13: the demo reads as one story). */
export function timelineOf(stage, start, end, detail) {
  if (!start) {
    // Not placed yet: qualified in October, pre steps in early November, letters on 2026-11-16.
    return { qualified: "2026-10-26", steps: { pre: "2026-11-02" }, requested: "2026-11-12", answered: detail === "not_accepted" ? "2026-11-27" : null };
  }
  const day = (base, n) => addDays(base, n);
  return {
    qualified: day(start, -70),
    assessment: day(start, -63),
    steps: { pre: day(start, -56), deployment: day(start, -6), monitoring: day(start, 14), evaluation: end ? day(end, 4) : null },
    requested: day(start, -24),
    issued: day(start, -21),
    answered: day(start, -14),
    acceptance: day(start, -10),
    adviserAssigned: day(start, -7),
    hostEval: end ? day(end, 2) : null,
    performance: end ? day(end, 3) : null,
    presentation: end ? day(end, 7) : null,
    adviserEval: end ? day(end, 9) : null,
    grade: end ? day(end, 12) : null,
  };
}

const pick = (list, n) => list[n % list.length];
// The walkthrough logs this student's first adviser visit live (step 2.7, MAP-4: the pin turns visited), so the plan gives none (finding F7).
const LIVE_VISIT_STUDENT = "Gabriel";
const VISIT_REMARKS = [
  "The student has settled in and handles assigned tasks with little help.",
  "Steady progress; the supervisor reports good attendance.",
  "Now leads small tasks on their own and asks good questions.",
  "Met the student and the supervisor; the training plan is on track.",
  "Some delays early on, now caught up with the weekly targets.",
];
const SUPERVISOR_FEEDBACK = [
  "Reliable and willing to learn.",
  "Quick to pick up our tools; needs to speak up more in meetings.",
  "Punctual and careful with details.",
  "Works well with the team and finishes tasks on time.",
  "Shows initiative; we would welcome more trainees like this.",
  "Asks before guessing, which saved us rework more than once.",
  "Handled client calls politely; could be faster with reports.",
  "Organized and keeps the team's files in order.",
];
const COMPANY_STRENGTHS = [
  "Clear tasks and a mentor assigned to each trainee.",
  "Real projects with regular feedback from senior staff.",
  "A short orientation and a written training plan from day one.",
  "Trainees rotate across teams and see the whole process.",
  "Supportive supervisor who checks in every week.",
  "Trainees join stand-up meetings and present their own work.",
  "Good tools and a quiet space set aside for trainees.",
  "Staff explain the business side, not only the technical tasks.",
];
const HOST_COMMENTS = [
  "Helpful mentors and real work to do.",
  "I learned a lot about working with a team on deadlines.",
  "The tasks matched what we studied, and the staff were patient.",
  "Good company for trainees; I would choose it again.",
  "Busy at times, but I always knew what to work on.",
  "My supervisor explained the why behind every task.",
  "I got to present my own project at the end of the term.",
  "A friendly office; I felt part of the team from week one.",
];
const PERFORMANCE_REMARKS = [
  "Dependable trainee who finishes tasks on time.",
  "Learns fast and takes feedback well.",
  "Careful worker; should be more confident sharing ideas.",
  "A good team player who helped others when needed.",
  "Showed steady improvement over the whole practicum.",
];

// `slot` counts the visits already given to the same company, so no company lists a comment twice (finding F6b).
function visits(i, stage, start, today, detail, slot) {
  if (stage === "pre") return [];
  const count = stage === "during" ? 1 + (i % 2) : 2;
  const modes = ["on-site", "online", "phone"];
  return Array.from({ length: count }, (_, n) => ({
    visit_date: addDays(start, 30 + n * 35),
    mode: modes[(i + n) % 3],
    remarks: pick(VISIT_REMARKS, i + n * 2),
    supervisor_feedback: detail === "low_rating" ? (n === 0 ? "Needs closer guidance on safety procedures." : "Follows safety procedures now; still needs reminders on documentation.") : pick(SUPERVISOR_FEEDBACK, slot + n),
    company_strengths: detail === "low_rating" ? (n === 0 ? "Modern equipment, but trainees are often left without a task." : "Trainees now get daily tasks, but supervision is still thin.") : pick(COMPANY_STRENGTHS, slot + n),
    endorse_next_batch: detail === "low_rating" && n === 1 ? "no" : "yes",
  })).filter((v) => v.visit_date < today);
}

export function buildDemoPlan(today) {
  const visitSlot = {};
  const hostSlot = {}; // the same for the students' own comments on the company (finding F6c)
  const students = PEOPLE.map(([first, last, program, section, stage, companyKey, detail], i) => {
    const email = `2099demo.${first.toLowerCase()}@live.mcl.edu.ph`;
    const company = companyKey ? companyName[companyKey] : null;
    const placed = stage !== "pre";
    const start = placed ? START[stage][i % START[stage].length] : null;
    const dtr = placed ? timeRecords(i, stage, start, END[stage] ?? "9999-12-31", today, detail) : [];
    const end = placed ? END[stage] ?? dtr.at(-1).date : null;
    const timeline = timelineOf(stage, start, stage === "during" ? null : end, detail);
    const companyVisits = placed && first !== LIVE_VISIT_STUDENT ? visits(i, stage, start, today, detail, visitSlot[companyKey] ?? 0) : [];
    if (placed) visitSlot[companyKey] = (visitSlot[companyKey] ?? 0) + companyVisits.length;
    const finished = stage === "finished" || stage === "past";
    const hostComment = finished && detail !== "low_rating" ? pick(HOST_COMMENTS, COMPANIES.findIndex((c) => c.key === companyKey) * 3 + (hostSlot[companyKey] = (hostSlot[companyKey] ?? -1) + 1)) : null;
    const phases = finished ? ["pre", "deployment", "monitoring", "evaluation"] : stage === "during" ? ["pre", "deployment"] : detail === "issued" || detail === "not_accepted" ? ["pre"] : [];

    let endorsement = null;
    if (company) {
      const status = { requested: "requested", issued: "issued", not_accepted: "not_accepted" }[detail] ?? "accepted";
      endorsement = {
        company,
        status,
        // No reference number here: demo-data.mjs gives each issued letter the app's next END-<year>-NNNN (finding F11).
        requested_at: `${timeline.requested}T14:00:00+08:00`,
        issued_at: status === "requested" ? null : `${placed ? timeline.issued : "2026-11-16"}T09:00:00+08:00`,
        answered_at: timeline.answered ? `${timeline.answered}T10:00:00+08:00` : null,
        remarks: status === "not_accepted" ? "The company's slots for this term are already filled." : null,
      };
    }

    return {
      email,
      name: `${first} ${last} (demo)`,
      program,
      studentNumber: `2099-${String(i + 1).padStart(4, "0")}`,
      section,
      stage,
      term: stage === "past" ? "past" : "current",
      phases,
      timeline,
      placement: {
        status: { pre: detail === "issued" || detail === "not_accepted" ? "endorsed" : "pending", during: "deployed", finished: "completed", past: "completed" }[stage],
        qualified: detail !== "not_qualified",
        company: placed ? company : null,
        adviser: placed ? adviserEmail(ADVISER_FOR[program]) : null,
        coordinator: COORDINATOR_FOR[program] ? adviserEmail(COORDINATOR_FOR[program]) : null,
        supervisor: placed ? supervisorOf[company] : null,
        position: placed ? `${program === "BMMA" ? "Design" : program === "BSME" ? "Engineering" : "IT"} intern` : null,
        ojt_type: placed ? ["on-site", "hybrid", "remote"][i % 3] : null,
        start_date: start,
        end_date: end,
        required_hours: PROGRAM_HOURS[program],
        acceptance_confirmed: placed,
      },
      endorsement,
      dtr,
      journals: placed ? journals(i, stage, dtr, detail, today) : [],
      visits: placed ? companyVisits : [],
      assessment: stage === "during" && ["BSIT", "BSCS"].includes(program) && i % 2 === 0
        ? { software: 3 + (i % 3) * 0.5, data: 2.5 + (i % 2), network: 2.5, business: 3, communication: 3.5, project: 3 }
        : null,
      evaluation: finished
        ? { performance: 4 + (i % 2) * 0.5, performanceRemarks: pick(PERFORMANCE_REMARKS, i), host: detail === "low_rating" ? 2 : 4 + (i % 2), recommend: detail === "low_rating" ? 1 : 5, hostComments: detail === "low_rating" ? "The tasks were mostly unrelated to my program and supervision was limited." : hostComment }
        : null,
      grade: finished ? { adviser_eval: "P", presentation_score: 85 + (i % 10), letter: "P" } : null,
    };
  });

  return {
    term: PAST_TERM,
    sections: [
      { name: "BSIT-4A", program: "BSIT" }, { name: "BSIT-4B", program: "BSIT" }, { name: "BSCS-4A", program: "BSCS" },
      { name: "BSCS-4B", program: "BSCS" }, { name: "BMMA-4B", program: "BMMA" }, { name: "BSME-4A", program: "BSME" },
    ],
    staff: [...STAFF, ...SUPERVISORS],
    companies: COMPANIES.map(({ key, ...c }) => ({ ...c, contact_email: `${c.contact_person.split(" ")[0].toLowerCase()}@${c.name.split(" ")[0].toLowerCase()}.example`, description: COMPANY_DESCRIPTIONS[key] })),
    postings: [
      { company: companyName.bayside, title: "Web developer trainee", program: "BSIT", ojt_type: "hybrid", slots: 3, status: "open", closes_on: "2027-01-31", skill_tags: ["web", "javascript"] },
      { company: companyName.bayside, title: "Data engineering trainee", program: "BSCS", ojt_type: "remote", slots: 2, status: "open", closes_on: "2027-01-31", skill_tags: ["sql", "python"] },
      { company: companyName.sanpedro, title: "Motion graphics intern", program: "BMMA", ojt_type: "on-site", slots: 2, status: "open", closes_on: "2027-02-15", skill_tags: ["animation"] },
      { company: companyName.carmona, title: "Maintenance engineering trainee", program: "BSME", ojt_type: "on-site", slots: 2, status: "open", closes_on: "2027-01-15", skill_tags: ["maintenance"] },
      { company: companyName.losbanos, title: "Research data assistant", program: null, ojt_type: "on-site", slots: 1, status: "closed", closes_on: "2026-11-30", skill_tags: ["data"] },
      { company: companyName.tagaytay, title: "Front desk systems trainee", program: "BSIT", ojt_type: "on-site", slots: 2, status: "closed", closes_on: "2026-10-15", skill_tags: ["support"] },
    ],
    students,
    announcements: [
      { author: adviserEmail("carmen"), audience: "everyone", title: "Submit your final requirements", body: "Finished trainees: upload your completion documents before the end of the term." },
      { author: adviserEmail("teresa"), audience: "advisees", title: "Journal reminder", body: "Please send your weekly journal every Monday so I can review it on time." },
      { author: "demo.lorna@example.com", audience: "trainees", title: "Holiday schedule", body: "The office is closed on public holidays; no time records are needed on those days." },
      // From the program's existing coordinator (BSIT: the seed's Maria), so a pre-practicum student with no adviser has one too (finding F8).
      { coordinatorOf: "BSIT", audience: "everyone", title: "Check your requirements checklist", body: "Upload what is due on your checklist before you request an endorsement." },
    ],
  };
}
