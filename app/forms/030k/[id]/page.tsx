import { notFound, redirect } from "next/navigation";
import { getCurrentProfile } from "@/lib/auth";
import { canViewPlacement } from "@/lib/access";
import { db, getCompany, getPlacement, listCriteria, mapHostEval, profilesByEntity } from "@/lib/db";
import { criterionSections } from "@/lib/company-ratings";
import { formatDate } from "@/lib/flash";
import { PrintButton } from "@/components/practicum/PrintButton";

export const dynamic = "force-dynamic";

const SCALE = [5, 4, 3, 2, 1, "NA"] as const;

// A student's host company rating, laid out like OVPAA-030K Rev 00 (May 13, 2016; blank form supplied by
// aike 2026-12-13), to print or save as PDF (aike, function 11 review: "online plus 030K copy").
// The answers come from the online form, so averages and reports keep working (PRE-13, DUR-18).
// The wording below is copied from the form; the statements come from Settings, where 030K was loaded.
// The company supervisor cannot open it: the student rates the company and its supervisor.
export default async function Form030KPage(props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  const me = await getCurrentProfile();
  if (!me) redirect("/login");
  if (me.role === "hte") notFound();
  const { data: row } = await db().from("hte_evaluation").select("*").eq("hte_eval_id", params.id).maybeSingle();
  if (!row) notFound();
  const e = mapHostEval(row);
  const placement = await getPlacement(e.placement_id);
  if (!placement || !(await canViewPlacement(me, placement))) notFound();

  const [students, company, criteria] = await Promise.all([
    profilesByEntity("student", [placement.student_id]),
    getCompany(placement.company_id),
    listCriteria("host"),
  ]);
  const student = students.get(placement.student_id);
  // The statements this rating answered (the online form requires every one), in the settings order. Older
  // demo ratings answered the six placeholder questions that 030K replaced, so they show those.
  const shown = criteria.filter((c) => c.id in e.ratings);
  const sections = criterionSections(shown);
  const comment = (section: string | null, i: number) =>
    (section && e.section_comments?.[section]) ?? (sections.length === 1 && i === 0 ? e.comments : null) ?? "";

  return (
    <div className="min-h-screen bg-surface py-8 print:bg-white print:py-0">
      <div className="mx-auto mb-4 flex max-w-[800px] items-center justify-between gap-4 px-4 print:hidden">
        <p className="text-sm text-muted">Your answers from Rate your company, on form OVPAA-030K. Print it, or choose Save as PDF.</p>
        <PrintButton label="Print or save as PDF" />
      </div>
      <article className="mx-auto max-w-[800px] bg-white px-4 py-6 sm:px-10 sm:py-10 text-[13px] leading-snug text-ink shadow-sm print:px-0 print:py-0 print:shadow-none">
        <header className="flex flex-col gap-2 border-b border-ink pb-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
          <div className="flex items-center gap-3">
            <img src="/images/mmcl-logo.webp" alt="Mapúa Malayan Colleges Laguna" className="h-10 w-auto" />
            <p className="text-base font-bold">Student Evaluation on Practicum Host Company and Training</p>
          </div>
          <dl className="shrink-0 text-[11px] sm:text-right">
            <div>
              <dt className="inline font-semibold">FORM: </dt>
              <dd className="inline">OVPAA 030K</dd>
            </div>
            <div>
              <dt className="inline font-semibold">REVISION NO.: </dt>
              <dd className="inline">00</dd>
            </div>
            <div>
              <dt className="inline font-semibold">REVISION DATE: </dt>
              <dd className="inline">May 13, 2016</dd>
            </div>
          </dl>
        </header>

        <section className="mt-3 text-[11px]">
          <p className="font-semibold">IMPORTANT INFORMATION</p>
          <ul className="list-disc pl-5">
            <li>This form is used to evaluate the performance of practicum host company by the student.</li>
            <li>Practicum adviser notes the evaluation and discusses results with the student.</li>
            <li>Noted OJT performance evaluation report forms part of the practicum report/ portfolio of the student.</li>
          </ul>
        </section>

        <table className="mt-3 w-full border-collapse border border-ink text-[12px]">
          <tbody>
            <tr>
              <td className="w-2/3 border border-ink px-2 py-1 align-top">
                <span className="block text-[10px] font-semibold">NAME OF HOST COMPANY</span>
                {company?.name ?? ""}
              </td>
              <td className="border border-ink px-2 py-1 align-top">
                <span className="block text-[10px] font-semibold">DEPARTMENT/SECTION/AREA ASSIGNED</span>
                {placement.position ?? ""}
              </td>
            </tr>
            <tr>
              <td colSpan={2} className="border border-ink px-2 py-1 align-top">
                <span className="block text-[10px] font-semibold">ADDRESS OF COMPANY</span>
                {[company?.address, company?.city].filter(Boolean).join(", ")}
              </td>
            </tr>
          </tbody>
        </table>

        <p className="mt-3 text-[11px]">
          <strong>INSTRUCTIONS:</strong> Please indicate how much you agree with each statement with 1 being that you strongly disagree and 5 being that you
          strongly agree.
        </p>
        <p className="mt-1 text-[11px]">
          <strong>LEGEND:</strong> 5 – Strongly Agree · 4 – Agree · 3 – Neutral · 2 – Disagree · 1 – Strongly Disagree · NA – Not applicable
        </p>

        {sections.map((g, gi) => (
          <section key={g.section ?? gi} className="mt-4 break-inside-avoid-page">
            <table className="w-full border-collapse border border-ink text-[12px]">
              <thead>
                <tr>
                  <th colSpan={7} className="border border-ink bg-surface px-2 py-1 text-left font-bold uppercase print:bg-white">
                    {g.section ?? "Statements"}
                  </th>
                </tr>
                <tr className="text-[10px]">
                  <th className="border border-ink px-2 py-1 text-left font-semibold">STATEMENTS</th>
                  {SCALE.map((s) => (
                    <th key={s} className="w-8 border border-ink py-1 font-semibold">
                      {s}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {g.items.map((c, i) => {
                  const answered = c.id in e.ratings;
                  const value = e.ratings[c.id] ?? null;
                  return (
                    <tr key={c.id}>
                      <td className="border border-ink px-2 py-1">
                        {i + 1}. {c.label}
                      </td>
                      {SCALE.map((s) => {
                        const picked = answered && (s === "NA" ? value === null : value === s);
                        return (
                          <td key={s} className="border border-ink text-center">
                            {picked ? (
                              <span className="inline-flex h-6 w-6 items-center justify-center rounded-full border-2 border-ink font-bold" aria-label={`Chosen: ${s}`}>
                                {s}
                              </span>
                            ) : (
                              <span className="text-muted print:text-[#999]">{s}</span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
                <tr>
                  <td colSpan={7} className="border border-ink px-2 py-1 align-top">
                    <span className="block text-[10px] font-semibold">ADDITIONAL COMMENTS (STRENGTHS AND AREAS TO IMPROVE)</span>
                    <p className="min-h-16 whitespace-pre-wrap">{comment(g.section, gi)}</p>
                  </td>
                </tr>
              </tbody>
            </table>
          </section>
        ))}

        <div className="mt-12 flex items-end justify-between gap-6">
          <p className="text-[11px] text-muted">Answered online on {formatDate(e.created_at)}.</p>
          <div className="w-72 border-t border-ink pt-1 text-center">
            <p className="font-semibold">{student?.full_name ?? ""}</p>
            <p className="text-[10px]">SIGNATURE OVER PRINTED NAME OF STUDENT</p>
          </div>
        </div>
        <p className="mt-6 text-[10px]">COPY: (1) STUDENT; (2) PRACTICUM COORDINATOR/PROGRAM CHAIR</p>
      </article>
    </div>
  );
}
