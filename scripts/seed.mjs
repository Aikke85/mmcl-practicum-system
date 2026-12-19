// Seeds the dev database (after supabase/migrations 001 and 002).
//
//   npm run seed        reference data: departments, programs, current term,
//                       checklist items, evaluation criteria, and an admin
//                       account from SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD
//   npm run seed:demo   the same, plus fake demo accounts and records
//
// Reference data is inserted only into empty tables, so re-running is safe.
// Every demo person and company is invented (decision A5: synthetic data only).

import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY in .env.local first.");
  process.exit(1);
}
const supabase = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
const db = (table) => supabase.from(table);
const DEMO = process.argv.includes("--demo");
// Shared with scripts/demo-data.mjs, so every demo account signs in the same way.
import { requireDemoPassword } from "./demo-password.mjs";

const IRR = "2016 Practicum Supervision IRR, Rev 01";
const IRR_STATUS = "Unconfirmed: 2016 IRR currency pending (matrix C-1)";
const E5 = "BSIT Program Chair interview (manuscript Appendix C, E5)";
const E5_STATUS = "Single respondent, BSIT only; not verified";
const E23 = "Program Chair interviews E2 (BMMA) and E3 (ME)";
const E23_STATUS = "Verified in practice for BMMA and ME only";

async function must(promise, label) {
  const { data, error } = await promise;
  if (error) throw new Error(`${label}: ${error.message}`);
  return data;
}

async function isEmpty(table) {
  const { count, error } = await db(table).select("*", { count: "exact", head: true });
  if (error) throw new Error(`${table}: ${error.message}. Did you run both migrations in supabase/migrations?`);
  return (count ?? 0) === 0;
}

// ------------------------------------------------------------------ accounts

async function ensureUser(email, name, role, roleRow = {}) {
  const { data: existing } = await db("users").select("user_id").eq("email", email).maybeSingle();
  if (existing) return existing.user_id;
  const password = role === "admin" && process.env.SEED_ADMIN_PASSWORD && email === process.env.SEED_ADMIN_EMAIL ? process.env.SEED_ADMIN_PASSWORD : requireDemoPassword();
  let { data, error } = await supabase.auth.admin.createUser({ email, password, email_confirm: true });
  let id = data?.user?.id;
  if (error) {
    // The auth user may exist without a users row (for example after a failed run).
    const { data: list } = await supabase.auth.admin.listUsers({ perPage: 1000 });
    id = list?.users.find((u) => u.email === email)?.id;
    if (!id) throw new Error(`${email}: ${error.message}`);
  }
  await must(db("users").insert({ user_id: id, name, email, role, status: "active" }), `users ${email}`);
  const table = { student: "student", faculty: "faculty_adviser", coordinator: "practicum_coordinator", hte: "hte_representative", admin: "admin" }[role];
  // OSPGE staff have only a users row (no role table).
  if (table) await must(db(table).insert({ user_id: id, ...roleRow }), `${table} ${email}`);
  return id;
}

async function roleId(table, column, userId) {
  return (await must(db(table).select(column).eq("user_id", userId).single(), table))[column];
}

// ------------------------------------------------------------------ reference data

async function seedReference() {
  if (await isEmpty("department")) {
    await must(
      db("department").insert([
        { code: "CCIS", name: "College of Computer and Information Science" },
        { code: "CAS", name: "College of Arts and Science" },
        { code: "TBD", name: "College not yet recorded (Mechanical Engineering)" },
      ]),
      "department",
    );
    console.log("department: seeded");
  }
  const departments = await must(db("department").select("department_id, code"), "department");
  const dept = Object.fromEntries(departments.map((d) => [d.code, d.department_id]));

  if (await isEmpty("program")) {
    const hte = `${IRR} p.2 (unconfirmed)`;
    await must(
      db("program").insert([
        { code: "BSIT", name: "BS Information Technology", department_id: dept.CCIS, sba_eligible: true, hours_source: "Not yet known for BSIT (matrix T-1b)", max_preferred_hte: 3, max_preferred_hte_source: hte },
        { code: "BSCS", name: "BS Computer Science", department_id: dept.CCIS, sba_eligible: true, hours_source: "Not yet known for BSCS (matrix T-1b)", max_preferred_hte: 3, max_preferred_hte_source: hte },
        { code: "BMMA", name: "BA Multimedia Arts", department_id: dept.CAS, sba_eligible: false, required_hours: 480, hours_source: `${E23}: 480 hours (verified in practice, BMMA)`, max_preferred_hte: 3, max_preferred_hte_source: hte },
        { code: "BSME", name: "BS Mechanical Engineering", department_id: dept.TBD, sba_eligible: false, required_hours: 480, hours_source: `${E23}: 480 hours (verified in practice, ME)`, max_preferred_hte: 3, max_preferred_hte_source: hte },
      ]),
      "program",
    );
    console.log("program: seeded");
  }
  const programs = await must(db("program").select("program_id, code, required_hours"), "program");
  const pid = Object.fromEntries(programs.map((p) => [p.code, p.program_id]));

  if (await isEmpty("term")) {
    await must(db("term").insert({ name: "AY 2026-2027 Term 1", is_current: true }), "term");
    console.log("term: seeded");
  }

  if (await isEmpty("pre_deployment_stage")) {
    // Steps (requires_file false) and documents (requires_file true), across all phases.
    const step = (program_id, phase, n, name, responsible, auto_key, source, verification) => ({
      program_id, phase, stage_number: n, stage_name: name, responsible, auto_key, requires_file: false, physical_original: false, code: null, description: null, source, verification,
    });
    const doc = (program_id, phase, n, code, name, responsible, extra, source = IRR, verification = IRR_STATUS) => ({
      program_id, phase, stage_number: n, code, stage_name: name, responsible, auto_key: null, description: null, requires_file: true, physical_original: false, source, verification, ...extra,
    });
    const irr = (page) => `${IRR}, ${page}`;
    const rows = [
      step(null, "pre", 10, "Practicum orientation attended", "Program Chair", null, irr("p.2"), IRR_STATUS),
      doc(null, "pre", 20, "OVPAA-030A", "Practicum Intent Form", "Not specified in the IRR", { description: "Submit preferably one term before enrolling in the practicum course." }),
      doc(null, "pre", 30, "RESUME", "Resume with recent photo", "Program Chair", { description: "Checked for appropriateness and correct format." }),
      step(null, "pre", 40, "Endorsement letter issued", "Program Chair", "endorsement_issued", irr("p.2"), IRR_STATUS),
      step(null, "deployment", 10, "Enrolled in the practicum course", "Student", null, irr("p.3"), IRR_STATUS),
      step(null, "deployment", 20, "Faculty adviser assigned", "Coordinator / Program Chair", "adviser_assigned", irr("p.3"), IRR_STATUS),
      doc(null, "deployment", 30, "OVPAA-030B", "Practicum Confirmation and Acceptance Form", "Not specified in the IRR", { physical_original: true }),
      doc(null, "deployment", 40, "OVPAA-030C", "Liability Waiver", "Not specified in the IRR", {
        physical_original: true,
        description: "Signed by the student, a parent or guardian for minors, the adviser or coordinator, and the host company.",
        verification: `${IRR_STATUS}. Timing and signatories verified in practice for BMMA and ME only (matrix D-3)`,
      }),
      doc(null, "deployment", 50, "OVPAA-030D", "Training Plan", "Not specified in the IRR", { description: "Agreed with the HTE practicum supervisor." }),
      step(null, "monitoring", 10, "Weekly journal reviewed by the adviser", "Student / Adviser", "weekly_reports", irr("p.3"), IRR_STATUS),
      step(null, "monitoring", 20, "Adviser visit (at least one)", "Practicum Adviser", "visit_logged", irr("p.3"), IRR_STATUS),
      step(null, "monitoring", 30, "Required hours completed", "Student", "hours_completed", "Project default", "Hour targets are set per program"),
      step(null, "evaluation", 10, "Performance evaluation by the HTE supervisor", "Practicum Supervisor", "performance_evaluated", irr("p.4"), IRR_STATUS),
      doc(null, "evaluation", 20, "REPORT", "Practicum Report", "Practicum Adviser", { description: "Due one week after the end of training. The HTE evaluation (OVPAA-030K) is filled in online under Rate your company." }),
      step(null, "evaluation", 30, "Validation interview / oral presentation", "Student, Adviser, Coordinator", "presentation_scored", irr("p.4"), IRR_STATUS),
      step(null, "evaluation", 40, "Adviser evaluation (P / F / C)", "Practicum Adviser", "adviser_evaluated", irr("p.4"), IRR_STATUS),
      step(null, "evaluation", 50, "Final grade encoded", "Practicum Coordinator", "grade_encoded", irr("p.4"), IRR_STATUS),
      step(pid.BSIT, "pre", 21, "Guidance office (CGC) clearance", "Guidance office", null, E5, E5_STATUS),
      step(pid.BSIT, "pre", 22, "Clinic (medical) clearance", "Clinic", null, E5, E5_STATUS),
      step(pid.BSIT, "pre", 23, "Plan of study checked", "Program Chair", null, E5, E5_STATUS),
      step(pid.BSIT, "pre", 24, "Intent form approved by the Dean", "Dean", null, E5, E5_STATUS),
      step(pid.BSIT, "deployment", 51, "Training plan reviewed by the coordinator", "Practicum Coordinator", null, E5, E5_STATUS),
      doc(pid.BSIT, "evaluation", 21, "COMPLETION", "Certificate of completion and signed DTR", "Practicum Coordinator", { physical_original: true }, E5, E5_STATUS),
      doc(pid.BSIT, "evaluation", 22, "PORTFOLIO", "Web portfolio (for the presentation)", "Practicum Coordinator", {}, E5, E5_STATUS),
    ];
    for (const code of ["BMMA", "BSME"]) {
      rows.push(
        step(pid[code], "pre", 25, "Medical and psychological exams cleared", "Clinic / guidance center", null, E23, E23_STATUS),
        step(pid[code], "deployment", 25, "Signed MOA with the company before starting", "Program Chair / OSPAGE", null, E23, E23_STATUS),
      );
    }
    await must(db("pre_deployment_stage").insert(rows), "pre_deployment_stage");
    console.log("pre_deployment_stage: seeded");
  }

  if (await isEmpty("evaluation_criterion")) {
    const perf = "Placeholder until the current OVPAA-030J items are collected";
    const rows = [
      ["performance", "Quality and accuracy of work"],
      ["performance", "Productivity and timeliness"],
      ["performance", "Applies technical knowledge and skills"],
      ["performance", "Initiative and willingness to learn"],
      ["performance", "Communication"],
      ["performance", "Teamwork and cooperation"],
      ["performance", "Professional conduct and attendance"],
    ].map(([kind, label], i) => ({ kind, label, sort: i, source: perf }));
    // Host statements: the blank OVPAA-030K (Rev 00, May 13, 2016) aike supplied on 2026-12-13.
    // Same list as supabase/migrations/20261213072844_host_evaluation_030k.sql.
    const host = "OVPAA-030K Rev 00 (May 13, 2016), blank form supplied by aike 2026-12-13";
    const partOne = "Part I: Evaluation on practicum host company";
    const partTwo = "Part II: Evaluation on practicum training";
    const skills = ["interpersonal", "technical", "analytical", "management", "customer relations"];
    const hostRows = [
      ...[
        "I was given an orientation about the company rules, regulations, and enough explanation of my practicum assignment at the beginning of the training.",
        "The employees I worked with served as resource persons, sharing ideas and materials.",
        "The people I worked with were perceptive of my needs.",
        "The practicum supervisor spent time observing my performance.",
        "The practicum supervisor provided me with enough constructive criticism.",
        "The practicum supervisor sufficiently answered my questions and clarifications.",
        "The practicum supervisor was objective when critiquing my skills.",
        "The demands placed upon me were realistic in this practicum experience.",
        "I felt comfortable in my overall relationship with the people in the host company.",
        "The practicum supervisor was fair in her/his judgment of my skills.",
        "I benefited from the supervision provided by the practicum supervisor.",
        "I was given sufficient opportunities for the development of my skills and abilities.",
        "The practicum supervisor served a good professional model.",
        "The company promotes a healthy working environment.",
      ].map((label, i) => ({ kind: "host", section: partOne, label, sort: 100 + i, source: host })),
      ...[
        "The training permitted me to generate the minimum number of direct contact hours required within a specified timeframe.",
        ...skills.map((k) => `The training provided me with experiences that encouraged and developed my ${k} skills.`),
        "Facilities and equipment are adequate and made available for the training.",
        "Overall, the establishment provided me with a good on-the-job training.",
      ].map((label, i) => ({ kind: "host", section: partTwo, label, sort: 200 + i, source: host })),
    ];
    rows.push(...hostRows);
    await must(db("evaluation_criterion").insert(rows), "evaluation_criterion");
    console.log("evaluation_criterion: seeded");
  }

  if (process.env.SEED_ADMIN_EMAIL && process.env.SEED_ADMIN_PASSWORD) {
    await ensureUser(process.env.SEED_ADMIN_EMAIL, process.env.SEED_ADMIN_NAME ?? "Administrator", "admin");
    console.log(`admin: ${process.env.SEED_ADMIN_EMAIL} ready`);
  }
  return pid;
}

async function seedAssessments(pid) {
  if (!(await isEmpty("skill_assessment"))) return;
  const { data: admin } = await db("users").select("user_id").eq("role", "admin").limit(1).maybeSingle();
  if (!admin) {
    console.log("skill_assessment: skipped (needs an admin account; add one, then run the seed again)");
    return;
  }
  const src = "Placeholder self-rating items aligned to TOPCIT areas; replace with the validated instrument";
  const prompts = {
    software: ["I can build a working application from a written requirement.", "I can read, debug, and test code written by others.", "I can use version control (for example Git) in a team."],
    data: ["I can design a relational database and write SQL queries.", "I can clean and analyze a dataset and explain the result."],
    network: ["I can set up and troubleshoot a small network.", "I can apply basic security practices (passwords, access control, updates)."],
    business: ["I can explain how an IT solution supports a business process.", "I understand data privacy and professional ethics in IT work."],
    communication: ["I can write clear technical documentation.", "I can present a technical topic to a non-technical audience."],
    project: ["I can plan tasks and estimate effort for a small project.", "I can track progress and report issues to a team lead."],
  };
  let n = 0;
  const items = Object.entries(prompts).flatMap(([cluster, list]) => list.map((prompt) => ({ id: `i${++n}`, cluster, prompt })));
  for (const code of ["BSIT", "BSCS"]) {
    await must(
      db("skill_assessment").insert({ program_id: pid[code], title: `${code} skill assessment`, criteria: { items, source: src }, created_by: admin.user_id }),
      "skill_assessment",
    );
  }
  console.log("skill_assessment: seeded for BSIT and BSCS");
}

// ------------------------------------------------------------------ demo data

async function seedDemo(pid) {
  // Added after the first demo seed (2026-11-10), so it is checked on its own.
  const { data: ospge } = await db("users").select("user_id").eq("email", "2099oospge@live.mcl.edu.ph").maybeSingle();
  if (!ospge) await ensureUser("2099oospge@live.mcl.edu.ph", "Olive OSPGE (demo)", "ospge");
  const { data: marker } = await db("users").select("user_id").eq("email", "2099mcoordinator@live.mcl.edu.ph").maybeSingle();
  if (marker) {
    console.log("demo: already seeded, skipping");
    return;
  }
  const term = await must(db("term").select("term_id").eq("is_current", true).limit(1).single(), "term");

  const companies = await must(
    db("hte_company")
      .insert([
        { name: "NorthPeak Software Solutions", industry: "Web and mobile development", address: "Paseo de Sta. Rosa", city: "Santa Rosa, Laguna", lat: 14.2843, lng: 121.0889, contact_person: "Ana Reyes", contact_position: "HR Manager", contact_email: "hr@northpeak.example", slots: 4, competency_requirements: { software: 3.5, data: 2.5, communication: 3 }, description: "Builds web and mobile apps for retail clients." },
        { name: "Vantage Data Systems", industry: "Data analytics", address: "National Highway", city: "Biñan, Laguna", lat: 14.3346, lng: 121.0832, contact_person: "Mark Santos", contact_position: "Operations Lead", contact_email: "ops@vantage.example", slots: 3, competency_requirements: { data: 3.5, software: 2.5, business: 3 }, description: "Dashboards, reporting and data pipelines." },
        { name: "Cabuyao IT Services Corp.", industry: "IT support and networking", address: "Pulo-Diezmo Road", city: "Cabuyao, Laguna", lat: 14.2471, lng: 121.1367, contact_person: "Joy Cruz", contact_position: "IT Manager", contact_email: "it@cabuyaoits.example", slots: 5, competency_requirements: { network: 3.5, communication: 3, project: 2.5 }, description: "Helpdesk, networking and hardware support." },
        { name: "Lakeshore Media Studio", industry: "Multimedia and design", address: "Real Street", city: "Calamba, Laguna", lat: 14.2117, lng: 121.1653, contact_person: "Paolo Lim", contact_position: "Studio Head", contact_email: "studio@lakeshore.example", slots: 2, competency_requirements: { communication: 3.5, project: 3 }, description: "Video, motion graphics and brand design." },
        { name: "Calamba Precision Works", industry: "Manufacturing", address: "Light Industry Park", city: "Calamba, Laguna", lat: 14.1953, lng: 121.118, contact_person: "Ruben Garcia", contact_position: "Plant Engineer", contact_email: "eng@cpw.example", slots: 3, competency_requirements: {}, description: "Machining and maintenance engineering." },
      ])
      .select("hte_id, name"),
    "hte_company",
  );
  const co = Object.fromEntries(companies.map((c) => [c.name.split(" ")[0], c.hte_id]));
  await must(
    db("moa").insert([
      { hte_id: co.NorthPeak, status: "active", date_signed: "2025-06-01", expiry_date: "2027-05-31" },
      { hte_id: co.Vantage, status: "active", date_signed: "2024-11-15", expiry_date: "2026-11-14" },
      { hte_id: co.Cabuyao, status: "active", date_signed: "2025-01-10", expiry_date: "2027-01-09" },
      { hte_id: co.Lakeshore, status: "active", date_signed: "2025-03-01", expiry_date: "2027-02-28" },
      { hte_id: co.Calamba, status: "pending" },
    ]),
    "moa",
  );

  await ensureUser("2099aadmin@live.mcl.edu.ph", "Alex Admin (demo)", "admin");
  const coordUser = await ensureUser("2099mcoordinator@live.mcl.edu.ph", "Maria Coordinator (demo)", "coordinator", { program_id: pid.BSIT });
  const adv1User = await ensureUser("2099radviser@live.mcl.edu.ph", "Prof. Ramon Adviser (demo)", "faculty", { program_id: pid.BSIT, max_load: 5 });
  const adv2User = await ensureUser("2099ladviser@live.mcl.edu.ph", "Prof. Liza Adviser (demo)", "faculty", { program_id: pid.BSCS, max_load: 5 });
  const sup1User = await ensureUser("northpeak@example.com", "Ana Reyes (demo supervisor)", "hte", { hte_id: co.NorthPeak, position: "HR Manager" });
  const sup2User = await ensureUser("cabuyaoits@example.com", "Joy Cruz (demo supervisor)", "hte", { hte_id: co.Cabuyao, position: "IT Manager" });
  const coordinatorId = await roleId("practicum_coordinator", "coordinator_id", coordUser);
  const adv1 = await roleId("faculty_adviser", "adviser_id", adv1User);
  const adv2 = await roleId("faculty_adviser", "adviser_id", adv2User);
  const sup1 = await roleId("hte_representative", "rep_id", sup1User);
  const sup2 = await roleId("hte_representative", "rep_id", sup2User);

  const students = [
    ["2099gstudent@live.mcl.edu.ph", "Gian Student (demo)", "BSIT", "2023-100001", "BSIT-4A"],
    ["2099bstudent@live.mcl.edu.ph", "Bea Student (demo)", "BSIT", "2023-100002", "BSIT-4A"],
    ["2099cstudent@live.mcl.edu.ph", "Carlo Student (demo)", "BSCS", "2023-100003", "BSCS-4A"],
    ["2099dstudent@live.mcl.edu.ph", "Dana Student (demo)", "BMMA", "2023-100004", "BMMA-4B"],
    ["2099estudent@live.mcl.edu.ph", "Elle Student (demo)", "BSIT", "2023-100005", "BSIT-4B"],
  ];
  const sid = {};
  for (const [email, name, code, student_number, section] of students) {
    const userId = await ensureUser(email, name, "student", { program_id: pid[code], student_number, section, year_level: 4 });
    sid[email] = await roleId("student", "student_id", userId);
  }

  const placement = async (email, fields) =>
    (await must(db("placement").insert({ student_id: sid[email], term_id: term.term_id, status: "pending", ...fields }).select("placement_id").single(), `placement ${email}`)).placement_id;

  const p1 = await placement("2099gstudent@live.mcl.edu.ph", {
    status: "deployed", hte_id: co.NorthPeak, adviser_id: adv1, rep_id: sup1, coordinator_id: coordinatorId, position: "Junior web developer", ojt_type: "hybrid",
    start_date: "2026-08-17", end_date: "2026-11-27", acceptance_confirmed_at: new Date().toISOString(),
  });
  const p2 = await placement("2099bstudent@live.mcl.edu.ph", { status: "endorsed", coordinator_id: coordinatorId });
  const p3 = await placement("2099cstudent@live.mcl.edu.ph", {
    status: "deployed", hte_id: co.Cabuyao, adviser_id: adv2, rep_id: sup2, position: "IT support intern", ojt_type: "on-site", start_date: "2026-08-24", end_date: "2026-12-04",
  });
  await placement("2099dstudent@live.mcl.edu.ph", { required_hours: 480 });
  const p5 = await placement("2099estudent@live.mcl.edu.ph", { coordinator_id: coordinatorId });

  // Two weeks of daily time records for student1 (first week verified by the supervisor).
  const days = ["2026-08-17", "2026-08-18", "2026-08-19", "2026-08-20", "2026-08-21", "2026-08-24", "2026-08-25", "2026-08-26", "2026-08-27", "2026-08-28"];
  await must(
    db("dtr").insert(days.map((date, i) => ({ placement_id: p1, date, time_in: "08:00", time_out: "17:00", hours: 8, verified: i < 5 }))),
    "dtr",
  );
  await must(db("dtr").insert({ placement_id: p3, date: "2026-08-24", time_in: "08:30", time_out: "17:30", hours: 8 }), "dtr p3");
  await must(
    db("daily_journal").insert([
      { placement_id: p1, week_date: "2026-08-17", content: "Week 1: onboarding, set up the dev environment, fixed two UI bugs in the client portal.", verified_by_rep: true, status: "acknowledged", adviser_remarks: "Good start.", reviewed_at: new Date().toISOString() },
      { placement_id: p1, week_date: "2026-08-24", content: "Week 2: wrote unit tests for the checkout module and joined daily stand-ups.", verified_by_rep: false, status: "submitted", adviser_remarks: null, reviewed_at: null },
      { placement_id: p3, week_date: "2026-08-24", content: "Set up workstations, documented the network map, and handled helpdesk tickets.", verified_by_rep: false, status: "submitted", adviser_remarks: null, reviewed_at: null },
    ]),
    "daily_journal",
  );
  await must(
    db("progress_report").insert({
      placement_id: p1, adviser_id: adv1, visit_date: "2026-09-10", mode: "online",
      remarks: "Student is handling front-end tickets independently and attends daily stand-ups.",
      supervisor_feedback: "Reliable and quick to learn.", company_strengths: "Structured mentoring and code reviews.", endorse_next_batch: "yes",
    }),
    "progress_report",
  );
  await must(
    db("student_hte_preference").insert([
      { placement_id: p1, hte_id: co.NorthPeak, rank: 1, source: "student", recipient_name: "Ana Reyes", recipient_position: "HR Manager", company_address: "Paseo de Sta. Rosa, Santa Rosa, Laguna", status: "accepted", reference_no: "END-2026-0001", issued_at: "2026-07-20T09:00:00Z" },
      { placement_id: p2, hte_id: co.Vantage, rank: 1, source: "sba_recommended", recipient_name: "Mark Santos", recipient_position: "Operations Lead", company_address: "National Highway, Biñan, Laguna", status: "issued", reference_no: "END-2026-0002", issued_at: "2026-09-01T09:00:00Z" },
      { placement_id: p5, hte_id: co.Cabuyao, rank: 1, source: "student", recipient_name: "Joy Cruz", recipient_position: "IT Manager", status: "requested" },
    ]),
    "student_hte_preference",
  );
  console.log("demo: seeded. Every demo account uses DEMO_PASSWORD from .env.local.");
}

const pid = await seedReference();
if (DEMO) await seedDemo(pid);
await seedAssessments(pid);
console.log("done");
