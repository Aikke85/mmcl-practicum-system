import { NextResponse, type NextRequest } from "next/server";
import { getCurrentProfile } from "@/lib/auth";
import { staffStudentFilter } from "@/lib/access";
import { audit } from "@/lib/audit";
import { getCurrentTerm, listTerms } from "@/lib/practicum";
import { buildReport, isReportKey, REPORTS, toCsv } from "@/lib/reports";

export const dynamic = "force-dynamic";

// Downloads one of the coordinator reports as CSV: ?r=<report>&term=<term id>[&moa=with|without]
export async function GET(request: NextRequest) {
  const me = await getCurrentProfile();
  if (!me || (me.role !== "coordinator" && me.role !== "admin")) return new NextResponse("Forbidden", { status: 403 });

  const key = request.nextUrl.searchParams.get("r");
  if (!isReportKey(key)) return new NextResponse("Unknown report", { status: 400 });
  const termId = request.nextUrl.searchParams.get("term");
  const term = termId ? (await listTerms()).find((t) => t.id === termId) ?? null : await getCurrentTerm();
  if (!term) return new NextResponse("No term found", { status: 404 });
  const moa = request.nextUrl.searchParams.get("moa") ?? "";

  const csv = toCsv(await buildReport(key, term.id, await staffStudentFilter(me), moa));
  await audit(me, "report.download", "terms", term.id, { report: key, moa: moa || null });
  const name = `${REPORTS[key]}-${term.name}`.replace(/[^A-Za-z0-9-]+/g, "_");
  return new NextResponse("﻿" + csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${name}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
