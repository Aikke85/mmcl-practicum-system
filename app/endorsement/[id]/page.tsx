import { notFound, redirect } from "next/navigation";
import { getCurrentProfile } from "@/lib/auth";
import { canViewPlacement } from "@/lib/access";
import { db, getPlacement, getProfile, getProgram, listEndorsements, profilesByEntity } from "@/lib/db";
import { formatDate } from "@/lib/flash";
import { PrintButton } from "@/components/practicum/PrintButton";

export const dynamic = "force-dynamic";

// Printable endorsement letter. The wording is a project default: the
// institution's standard letter template (per program) has not been
// collected yet (matrix row H-5), so replace this text once it is.
export default async function EndorsementLetterPage(props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  const me = await getCurrentProfile();
  if (!me) redirect("/login");
  const { data: row } = await db().from("student_hte_preference").select("placement_id").eq("preference_id", params.id).maybeSingle();
  if (!row) notFound();
  const e = (await listEndorsements([row.placement_id])).find((x) => x.id === params.id);
  if (!e || (e.status !== "issued" && e.status !== "accepted" && e.status !== "not_accepted")) notFound();
  const placement = await getPlacement(e.placement_id);
  if (!placement || !(await canViewPlacement(me, placement))) notFound();

  const s = (await profilesByEntity("student", [placement.student_id])).get(placement.student_id);
  if (!s) notFound();
  const [p, issuer] = await Promise.all([getProgram(s.program_id), e.issued_by ? getProfile(e.issued_by) : Promise.resolve(null)]);

  return (
    <div className="min-h-screen bg-surface py-8 print:bg-white print:py-0">
      <div className="mx-auto mb-4 flex max-w-[800px] justify-end px-4 print:hidden">
        <PrintButton />
      </div>
      <article className="mx-auto max-w-[800px] bg-white px-10 py-12 text-[15px] leading-relaxed text-ink shadow-sm print:shadow-none">
        <header className="mb-10 flex items-center gap-4 border-b border-border pb-6">
          <img src="/images/mmcl-logo.webp" alt="Mapúa Malayan Colleges Laguna" className="h-12 w-auto" />
          <div>
            <p className="font-semibold">Mapúa Malayan Colleges Laguna</p>
            <p className="text-sm text-muted">{p ? `${p.college ? `${p.college} · ` : ""}${p.name}` : ""}</p>
          </div>
        </header>
        <p className="mb-6">{formatDate(e.issued_at)}</p>
        <p className="mb-6 text-sm text-muted">Reference No. {e.reference_no}</p>
        <p>
          <strong>{e.recipient_name}</strong>
          {e.recipient_position && <br />}
          {e.recipient_position}
          <br />
          {e.company_name}
          {e.company_address && (
            <>
              <br />
              {e.company_address}
            </>
          )}
        </p>
        <p className="mt-6">Dear {e.recipient_name}:</p>
        <p className="mt-4">
          We are pleased to endorse <strong>{s.full_name}</strong>
          {s.student_no ? <> (Student No. <span className="whitespace-nowrap">{s.student_no}</span>)</> : ""}, a student of the {p?.name ?? "institution"} program, for practicum training at{" "}
          {e.company_name}.
        </p>
        <p className="mt-4">
          The practicum is part of the student&apos;s academic requirements. Should you accept the student, the terms of the training will follow the
          institution&apos;s practicum guidelines and any Memorandum of Agreement between our institution and your organization.
        </p>
        <p className="mt-4">The student will submit a curriculum vitae with this letter. Thank you for considering our student.</p>
        <p className="mt-10">Respectfully,</p>
        <div className="mt-14 w-64 border-t border-ink pt-1">
          <p className="font-semibold">{issuer?.full_name ?? "Practicum Coordinator"}</p>
          <p className="text-sm text-muted">Practicum Coordinator / Program Chair</p>
        </div>
      </article>
    </div>
  );
}
