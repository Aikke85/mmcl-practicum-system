// The synthetic UAT-TEST records the lifecycle test creates, and how to remove all of them.
// Safe to run any time: it only touches rows traceable to these names and emails.
// Audit log rows are kept on purpose (they are the record of what was tested).
import { db } from "./helpers";

export const UAT = {
  department: "UAT-TEST Department",
  term: "UAT-TEST Term",
  criterion: "UAT-TEST criterion: follows company procedures",
  company: "UAT-TEST Company (synthetic)",
  posting: "UAT-TEST Posting (synthetic)",
  studentName: "UAT-TEST Student",
  studentEmail: "uat.student@example.com",
  supervisorName: "UAT-TEST Supervisor",
  supervisorEmail: "uat.supervisor@example.com",
  importEmails: ["uat.import1@example.com", "uat.import2@example.com"],
  announcement: "UAT-TEST announcement",
};

async function del(table: string, col: string, values: string[]) {
  if (!values.length) return 0;
  const { data, error } = await db.from(table).delete().in(col, values).select();
  if (error) throw new Error(`${table}: ${error.message}`);
  return data.length;
}

export async function cleanupUat() {
  const out: Record<string, number> = {};
  const emails = [UAT.studentEmail, UAT.supervisorEmail, ...UAT.importEmails];
  const { data: users } = await db.from("users").select("user_id").in("email", emails);
  const userIds = (users ?? []).map((u) => u.user_id as string);
  const { data: students } = userIds.length ? await db.from("student").select("student_id").in("user_id", userIds) : { data: [] };
  const studentIds = (students ?? []).map((s) => s.student_id as string);
  const { data: placements } = studentIds.length ? await db.from("placement").select("placement_id").in("student_id", studentIds) : { data: [] };
  const pIds = (placements ?? []).map((p) => p.placement_id as string);

  if (pIds.length) {
    out.linked_notifications = 0;
    for (const id of pIds) out.linked_notifications += (await db.from("notification").delete().like("link", `%${id}%`).select()).data?.length ?? 0;
    const { data: subs } = await db.from("student_stage_submission").select("file_url").in("placement_id", pIds);
    const { data: visits } = await db.from("progress_report").select("proof_url").in("placement_id", pIds);
    const files = [...(subs ?? []).map((s) => s.file_url), ...(visits ?? []).map((v) => v.proof_url)].filter(Boolean) as string[];
    if (files.length) await db.storage.from("documents").remove(files);
    out.files = files.length;
    for (const t of ["dtr", "daily_journal", "progress_report", "performance_evaluation", "hte_evaluation", "final_grade", "student_stage_submission", "student_hte_preference", "training_plan", "student_status_log"]) {
      out[t] = await del(t, "placement_id", pIds);
    }
    out.placement = await del("placement", "placement_id", pIds);
  }
  if (studentIds.length) {
    out.assessment_result = await del("assessment_result", "student_id", studentIds);
    out.student = await del("student", "student_id", studentIds);
  }
  if (userIds.length) {
    out.hte_representative = await del("hte_representative", "user_id", userIds);
    for (const id of userIds) {
      await db.from("users").delete().eq("user_id", id);
      await db.auth.admin.deleteUser(id);
    }
    out.users = userIds.length;
  }
  const { data: cos } = await db.from("hte_company").select("hte_id").eq("name", UAT.company);
  const cIds = (cos ?? []).map((c) => c.hte_id as string);
  if (cIds.length) {
    const { data: left } = await db.from("placement").select("placement_id").in("hte_id", cIds);
    if (left?.length) throw new Error("A non-UAT placement uses the UAT company; not deleting it.");
    await db.from("assessment_result").update({ recommended_hte_id: null }).in("recommended_hte_id", cIds);
    out.posting = await del("internship_posting", "hte_id", cIds);
    out.moa = await del("moa", "hte_id", cIds);
    out.preferences = await del("student_hte_preference", "hte_id", cIds);
    out.company = await del("hte_company", "hte_id", cIds);
  }
  await db.from("internship_posting").delete().eq("title", UAT.posting);
  out.announcement = (await db.from("announcement").delete().like("title", `${UAT.announcement}%`).select()).data?.length ?? 0;
  out.notifications = (await db.from("notification").delete().like("title", "%UAT-TEST%").select()).data?.length ?? 0;
  out.criterion = (await db.from("evaluation_criterion").delete().eq("label", UAT.criterion).select()).data?.length ?? 0;
  out.term = (await db.from("term").delete().eq("name", UAT.term).eq("is_current", false).select()).data?.length ?? 0;
  out.department = (await db.from("department").delete().eq("name", UAT.department).select()).data?.length ?? 0;
  return out;
}
