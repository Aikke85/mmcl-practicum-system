import { NextResponse, type NextRequest } from "next/server";
import { getCurrentProfile } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { coordinatorMonitoring, filterStudentRows, monitoringCsvRows } from "@/lib/coordinator";
import { listPrograms } from "@/lib/db";
import { toCsv } from "@/lib/reports";
import { todayManila } from "@/lib/time";

export const dynamic = "force-dynamic";

// The coordinator's Students sheet as CSV (opens in Excel): ?q=&status=&company=&program=&section=&qualified=, the same filters
// as /coordinator/students. Scope is coordinatorRows: own program for a coordinator, all for an admin.
export async function GET(request: NextRequest) {
  const me = await getCurrentProfile();
  if (!me || (me.role !== "coordinator" && me.role !== "admin")) return new NextResponse("Forbidden", { status: 403 });

  const params = request.nextUrl.searchParams;
  const isAdmin = me.role === "admin";
  const filters = {
    q: params.get("q") ?? "",
    status: params.get("status") ?? "",
    company: params.get("company") ?? "",
    program: isAdmin ? (params.get("program") ?? "") : "",
    section: params.get("section") ?? "",
    qualified: params.get("qualified") ?? "",
  };
  const { term, rows } = await coordinatorMonitoring();
  const out = monitoringCsvRows(filterStudentRows(rows, filters));
  const csv = toCsv(out);

  const own = isAdmin ? null : (await listPrograms()).find((p) => p.id === me.program_id)?.code;
  const label = (isAdmin ? filters.program || "all" : own || "program").replace(/[^A-Za-z0-9-]+/g, "_");
  await audit(me, "students.download", "terms", term?.id ?? null, { ...filters, rows: out.length });
  return new NextResponse("﻿" + csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="students-${label}-${todayManila()}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
