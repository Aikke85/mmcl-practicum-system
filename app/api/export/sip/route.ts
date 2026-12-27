import { NextResponse, type NextRequest } from "next/server";
import { getCurrentProfile } from "@/lib/auth";
import { staffStudentFilter } from "@/lib/access";
import { audit } from "@/lib/audit";
import { getCurrentTerm, listTerms } from "@/lib/practicum";
import { sipForTerm, toCsv } from "@/lib/reports";

export const dynamic = "force-dynamic";

// Downloads the Student Internship Program (SIP) report as CSV.
export async function GET(request: NextRequest) {
  const me = await getCurrentProfile();
  if (!me || (me.role !== "coordinator" && me.role !== "admin")) return new NextResponse("Forbidden", { status: 403 });

  const termId = request.nextUrl.searchParams.get("term");
  const term = termId ? (await listTerms()).find((t) => t.id === termId) ?? null : await getCurrentTerm();
  if (!term) return new NextResponse("No term found", { status: 404 });

  const filter = await staffStudentFilter(me);
  const csv = toCsv(await sipForTerm(term.id, filter));
  await audit(me, "sip_report.download", "terms", term.id);
  return new NextResponse("\uFEFF" + csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="SIP-report-${term.name.replace(/[^A-Za-z0-9-]+/g, "_")}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
