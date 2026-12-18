import { NextResponse } from "next/server";
import { getCurrentProfile } from "@/lib/auth";
import { TEMPLATE_CSV } from "@/lib/student-list";

/** The practicum list template (one synthetic example row). */
export async function GET() {
  const me = await getCurrentProfile();
  if (!me || (me.role !== "coordinator" && me.role !== "admin")) return new NextResponse("Not allowed", { status: 403 });
  return new NextResponse(TEMPLATE_CSV, {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="practicum-list-template.csv"' },
  });
}
