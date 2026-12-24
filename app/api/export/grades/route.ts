import { NextResponse, type NextRequest } from "next/server";
import { getCurrentProfile } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { coordinatorGradeSheet, filterStudentRows, gradeSheetCsvRows } from "@/lib/coordinator";
import { listPrograms } from "@/lib/db";
import { toCsv } from "@/lib/reports";
import { todayManila } from "@/lib/time";

export const dynamic = "force-dynamic";

// The class grade sheet as CSV (opens in Excel). Same scope as /coordinator/grades (coordinatorRows):
// own program for a coordinator, every program for an admin. Project layout, not the official template.
export async function GET(request: NextRequest) {
  const me = await getCurrentProfile();
  if (!me || (me.role !== "coordinator" && me.role !== "admin")) return new NextResponse("Forbidden", { status: 403 });

  const { term, rows } = await coordinatorGradeSheet();
  // ?section= : the same section filter as the page (DUR-2).
  const out = gradeSheetCsvRows(filterStudentRows(rows, { section: request.nextUrl.searchParams.get("section") ?? "" }));
  const csv = toCsv(out);

  const program = me.role === "admin" ? "all" : ((await listPrograms()).find((p) => p.id === me.program_id)?.code ?? "program");
  const slug = (s: string) => s.replace(/[^A-Za-z0-9-]+/g, "_").replace(/^_+|_+$/g, "");
  const name = ["grade-sheet", slug(program), slug(term?.name ?? "no-term"), todayManila()].join("-");
  await audit(me, "grades.download", "terms", term?.id ?? null, { rows: out.length });
  return new NextResponse("﻿" + csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${name}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
