"use server";

import { db, getCompany, listCompanies } from "@/lib/db";
import { requireCompanyStaff, requireMoaStaff } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { CLUSTERS } from "@/lib/constants";
import { back as backPath, done, fail, num, optional, str, tags } from "@/lib/flash";
import { closedByDate, coordinateProblem, nameTaken, slotsProblem } from "@/lib/company-rules";
import { checkCompanyList, countCompanies, readCompanyList, type CheckedCompany } from "@/lib/company-list";
import { todayManila } from "@/lib/time";
import { isCalendarDate, tooLongProblem } from "@/lib/settings-rules";

// Partner company (HTE) records and their MOA. Coordinators and admins may edit them.
export async function saveCompany(form: FormData) {
  const me = await requireCompanyStaff();
  const back = backPath(form, "/coordinator/companies");
  const id = optional(form, "id");
  const name = str(form, "name");
  if (!name) fail(back, "Company name is required.");
  // Overnight sweep 2026-12-11: the boxes' limits are checked on the server too.
  const longField = tooLongProblem([
    ["Company name", name, 200], ["Industry", optional(form, "industry"), 120], ["Address", optional(form, "address"), 300], ["City", optional(form, "city"), 120],
    ["Contact person", optional(form, "contact_person"), 150], ["Contact position", optional(form, "contact_position"), 150], ["Contact email", optional(form, "contact_email"), 200],
    ["Contact number", optional(form, "contact_number"), 40], ["Description", optional(form, "description"), 2000], ["Skill tags", optional(form, "skill_tags"), 600],
  ]);
  if (longField) fail(back, longField);
  // O1 (OSPGE walk 2026-12-10): a second company with the same name confused every list and picker.
  const { data: others } = await db().from("hte_company").select("hte_id,name");
  if (nameTaken(name, (others ?? []).map((c) => ({ id: c.hte_id as string, name: c.name as string })), id)) {
    fail(back, `A company named "${name}" already exists. Edit that one instead.`);
  }
  // O2 and O3: off-map pins and negative slots were saved, or answered with a database message.
  const lat = num(form, "lat");
  const lng = num(form, "lng");
  const coordProblem = coordinateProblem(lat, lng);
  if (coordProblem) fail(back, coordProblem);
  const slots = num(form, "slots");
  const slotProblem = slotsProblem(slots);
  if (slotProblem) fail(back, slotProblem);
  // The company form no longer edits the MOA (it lives on the MOA page only, owner decision
  // 2026-11-16). MOA fields are applied only if a form still sends them, so a save never resets it.
  const sendsMoa = form.has("moa_status");
  const moa = str(form, "moa_status") || "none";
  if (sendsMoa && !["active", "pending", "expired", "none"].includes(moa)) fail(back, "Choose a valid Memorandum of Agreement status.");

  const requirements: Record<string, number> = {};
  for (const c of CLUSTERS) {
    const v = num(form, `req_${c.key}`);
    if (v !== null && v > 0) {
      if (v > 5) fail(back, "Competency levels go from 1 to 5.");
      requirements[c.key] = v;
    }
  }

  const row = {
    name,
    industry: optional(form, "industry"),
    address: optional(form, "address"),
    city: optional(form, "city"),
    lat,
    lng,
    contact_person: optional(form, "contact_person"),
    contact_position: optional(form, "contact_position"),
    contact_email: optional(form, "contact_email"),
    contact_number: optional(form, "contact_number"),
    description: optional(form, "description"),
    slots,
    competency_requirements: requirements,
    skill_tags: tags(form, "skill_tags"),
  };

  let hteId = id;
  if (id) {
    const { data, error } = await db().from("hte_company").update(row).eq("hte_id", id).select("hte_id").maybeSingle();
    if (error) fail(back, error.message);
    if (!data) fail(back, "That company was not found.");
  } else {
    const { data, error } = await db().from("hte_company").insert(row).select("hte_id").single();
    if (error) fail(back, error.message);
    hteId = data.hte_id as string;
  }

  // The MOA is its own table; keep one current row per company in step with the form.
  if (sendsMoa) {
    const moaRow = { status: moa, date_signed: optional(form, "moa_signed_on"), expiry_date: optional(form, "moa_expires_on") };
    const moaId = optional(form, "moa_id");
    if (moaId) {
      // Only the MOA that belongs to this company.
      const { error } = await db().from("moa").update(moaRow).eq("moa_id", moaId).eq("hte_id", hteId);
      if (error) fail(back, error.message);
    } else if (moa !== "none") {
      const { error } = await db().from("moa").insert({ hte_id: hteId, ...moaRow });
      if (error) fail(back, error.message);
    }
  }

  await audit(me, id ? "company.update" : "company.create", "hte_company", hteId, { name, ...(sendsMoa ? { moa_status: moa } : {}) });
  done(back, id ? `${name} saved.` : `${name} added. Add its Memorandum of Agreement on that page so students can see it.`);
}

// MOA records (the OEP's function). Admin only: coordinators keep the
// single MOA status on the company form.
export async function saveMoa(form: FormData) {
  const me = await requireMoaStaff();
  const back = backPath(form, "/coordinator/moa"); // the page and search the MOA was edited from
  const id = optional(form, "id");
  const hteId = str(form, "hte_id");
  const status = str(form, "status");
  if (!hteId) fail(back, "Choose a company.");
  if (!(await getCompany(hteId))) fail(back, "That company no longer exists. Choose another.");
  if (!["active", "pending", "expired"].includes(status)) fail(back, "Choose a valid Memorandum of Agreement status.");
  const signed = optional(form, "date_signed");
  const expiry = optional(form, "expiry_date");
  if ((signed && !isCalendarDate(signed)) || (expiry && !isCalendarDate(expiry))) fail(back, "Enter real dates, like 2026-12-01.");
  const longField = tooLongProblem([["Document link", optional(form, "document_url"), 500], ["Notes", optional(form, "notes"), 1000]]);
  if (longField) fail(back, longField);
  if (signed && expiry && expiry < signed) fail(back, "The expiry date is before the signing date.");

  const row = {
    hte_id: hteId,
    status,
    date_signed: signed,
    expiry_date: expiry,
    document_url: optional(form, "document_url"),
    notes: optional(form, "notes"),
    updated_at: new Date().toISOString(),
  };
  const { data, error } = id
    ? await db().from("moa").update(row).eq("moa_id", id).select("moa_id").maybeSingle()
    : await db().from("moa").insert(row).select("moa_id").single();
  if (error) fail(back, error.message);
  if (!data) fail(back, "That Memorandum of Agreement was not found.");
  await audit(me, id ? "moa.update" : "moa.create", "moa", data.moa_id as string, { hte_id: hteId, status, expiry_date: expiry });
  done(back, "Memorandum of Agreement saved.");
}

// Internship postings. Coordinators post for their own program; admins for any or all programs.
export async function savePosting(form: FormData) {
  const me = await requireCompanyStaff();
  const back = "/coordinator/postings";
  const id = optional(form, "id");
  const hteId = str(form, "hte_id");
  const title = str(form, "title");
  if (!hteId || !title) fail(back, "Company and title are required.");
  const longField = tooLongProblem([["Title", title, 150], ["Description", optional(form, "description"), 3000], ["Skill tags", optional(form, "skill_tags"), 600], ["Allowance", optional(form, "allowance"), 200]]);
  if (longField) fail(back, longField);
  const closesOn = optional(form, "closes_on");
  if (closesOn && !isCalendarDate(closesOn)) fail(back, "Enter a real closing date, like 2026-12-31.");
  const ojtType = optional(form, "ojt_type");
  if (ojtType && !["on-site", "remote", "hybrid"].includes(ojtType)) fail(back, "Choose a valid OJT type.");
  const status = str(form, "status") || "open";
  if (status !== "open" && status !== "closed") fail(back, "Choose open or closed.");

  // O3 (OSPGE walk 2026-12-10): these answered with database messages.
  const company = await getCompany(hteId);
  if (!company) fail(back, "That company no longer exists. Choose another.");
  const slots = num(form, "slots");
  const slotProblem = slotsProblem(slots);
  if (slotProblem) fail(back, slotProblem);

  let programId = optional(form, "program_id");
  if (me.role === "coordinator") programId = me.program_id;
  if (programId) {
    const { data: program } = await db().from("program").select("program_id").eq("program_id", programId).maybeSingle();
    if (!program) fail(back, "Choose a program from the list.");
  }

  if (id) {
    const { data: existing } = await db().from("internship_posting").select("program_id").eq("posting_id", id).maybeSingle();
    if (!existing) fail(back, "Posting not found.");
    if (me.role === "coordinator" && existing.program_id !== me.program_id) fail(back, "You can only edit postings for your program.");
  }

  const requirements: Record<string, number> = {};
  for (const c of CLUSTERS) {
    const v = num(form, `req_${c.key}`);
    if (v !== null && v > 0) {
      if (v > 5) fail(back, "Competency levels go from 1 to 5.");
      requirements[c.key] = v;
    }
  }

  const row = {
    hte_id: hteId,
    title,
    description: optional(form, "description"),
    skill_tags: tags(form, "skill_tags"),
    competency_requirements: requirements,
    program_id: programId,
    ojt_type: ojtType,
    slots,
    allowance: optional(form, "allowance"),
    status,
    closes_on: optional(form, "closes_on"),
    updated_at: new Date().toISOString(),
  };
  const { data, error } = id
    ? await db().from("internship_posting").update(row).eq("posting_id", id).select("posting_id").single()
    : await db().from("internship_posting").insert({ ...row, created_by: me.id }).select("posting_id").single();
  if (error) fail(back, error.message);
  await audit(me, id ? "posting.update" : "posting.create", "internship_posting", data.posting_id as string, { title, status });
  // Students only see open postings for companies with an active MOA, until the closing date (app/student/companies).
  // O5 (OSPGE walk 2026-12-10): a closing date in the past was saved as "Open" with no word that students can't see it.
  if (status === "open" && closedByDate(row.closes_on, todayManila())) {
    done(back, `${title} saved, but students won't see it: its closing date has passed. Change the date to show it again.`);
  }
  const hidden = status === "open" && company.moa_status !== "active";
  done(back, hidden ? `${title} saved, but students won't see it until ${company.name} has an active Memorandum of Agreement.` : `${title} saved.`);
}

export type CompanyListState = { error?: string; rows?: CheckedCompany[]; counts?: ReturnType<typeof countCompanies>; csv?: string; fileName?: string; saved?: string };

/** Reads the file and checks every row against the recorded companies. Used by both the preview and the save. */
async function checkCompanyUpload(form: FormData): Promise<{ rows: CheckedCompany[]; csv: string; fileName: string } | { error: string }> {
  const tooBig = { error: "The file is over 1 MB. Split it into smaller lists." };
  let csv = String(form.get("csv") ?? "");
  let fileName = String(form.get("file_name") ?? "");
  const file = form.get("file");
  if (file instanceof File && file.size > 0) {
    if (file.size > 1024 * 1024) return tooBig;
    csv = await file.text();
    fileName = file.name;
  }
  if (!csv.trim()) return { error: "Choose a CSV file." };
  if (csv.length > 1024 * 1024) return tooBig;
  const { rows, error } = readCompanyList(csv);
  if (error) return { error };
  const existing = (await listCompanies()).map((c) => ({
    id: c.id,
    name: c.name,
    moa: c.moa_id ? { id: c.moa_id, status: c.moa_status, date_signed: c.moa_signed_on, expiry_date: c.moa_expires_on } : null,
    fields: { ...c } as Record<string, unknown>,
  }));
  return { rows: checkCompanyList(rows, existing, todayManila()), csv, fileName: fileName.slice(0, 200) };
}

/** Partner list upload (DUR-14), step 1: the preview. Nothing is saved. */
export async function previewCompanyList(_prev: CompanyListState, form: FormData): Promise<CompanyListState> {
  await requireMoaStaff();
  const result = await checkCompanyUpload(form);
  if ("error" in result) return { error: result.error };
  return { ...result, counts: countCompanies(result.rows) };
}

/** Step 2: checks every row again, adds new companies with their MOA and updates recorded ones. Never deletes. */
export async function saveCompanyList(_prev: CompanyListState, form: FormData): Promise<CompanyListState> {
  const me = await requireMoaStaff();
  const result = await checkCompanyUpload(form);
  if ("error" in result) return { error: result.error };
  const { rows, fileName } = result;
  const counts = countCompanies(rows);
  const now = new Date().toISOString();
  const problems: string[] = [];
  const newMoas: { hte_id: string; status: string; expiry_date: string | null; updated_at: string }[] = [];

  // New companies go in together. If their MOAs then fail, uploading the same file again adds only the MOAs.
  const fresh = rows.filter((r) => r.verdict === "new");
  if (fresh.length) {
    const { data, error } = await db()
      .from("hte_company")
      .insert(
        fresh.map(({ name, fields: f = {} }) => ({
          name,
          industry: f.industry ?? null,
          address: f.address ?? null,
          city: f.city ?? null,
          lat: f.lat ?? null,
          lng: f.lng ?? null,
          contact_person: f.contact_person ?? null,
          contact_position: f.contact_position ?? null,
          contact_email: f.contact_email ?? null,
          contact_number: f.contact_number ?? null,
          description: f.description ?? null,
          slots: f.slots ?? null,
          skill_tags: f.skill_tags ?? [],
        })),
      )
      .select("hte_id,name");
    if (error) return { error: `Nothing was saved: ${error.message}` };
    const idByName = new Map(data.map((c) => [c.name as string, c.hte_id as string]));
    for (const r of fresh) newMoas.push({ hte_id: idByName.get(r.name)!, status: "active", expiry_date: r.moa?.expiry_date ?? null, updated_at: now });
  }

  let updated = 0;
  const changed = rows.filter((r) => r.verdict === "updated");
  const saveOne = async (r: CheckedCompany) => {
    if (r.fields && Object.keys(r.fields).length) {
      const { error } = await db().from("hte_company").update(r.fields).eq("hte_id", r.companyId!);
      if (error) return void problems.push(`Line ${r.line}: ${error.message}`);
    }
    if (r.moa?.id) {
      const { error } = await db().from("moa").update({ status: "active", expiry_date: r.moa.expiry_date, updated_at: now }).eq("moa_id", r.moa.id);
      if (error) return void problems.push(`Line ${r.line}: ${error.message}`);
    } else if (r.moa) newMoas.push({ hte_id: r.companyId!, status: "active", expiry_date: r.moa.expiry_date, updated_at: now });
    updated += 1;
  };
  for (let i = 0; i < changed.length; i += 20) await Promise.all(changed.slice(i, i + 20).map(saveOne));

  if (newMoas.length) {
    const { error } = await db().from("moa").insert(newMoas);
    if (error) problems.push(`The Memoranda of Agreement were not saved (${error.message}). Upload the same file again to add them`);
  }

  await audit(me, "company.list_uploaded", "hte_company", null, {
    file_name: fileName,
    ...counts,
    updated_saved: updated,
    problems: problems.length,
    added_names: fresh.map((r) => r.name),
    changes: changed.map((r) => `${r.name}: ${r.reason}`),
  });
  const skipped = counts.duplicate + counts.invalid;
  return {
    saved: `Saved: ${fresh.length} new, ${updated} updated, ${counts.unchanged} no change, ${counts.not_internship} not for internships${skipped ? `, ${skipped} skipped (duplicates or errors)` : ""}. No company was removed.${problems.length ? ` Problems: ${problems.slice(0, 5).join("; ")}` : ""}`,
  };
}
