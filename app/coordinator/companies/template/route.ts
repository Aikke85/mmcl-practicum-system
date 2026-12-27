import { NextResponse } from "next/server";
import { getCurrentProfile } from "@/lib/auth";
import { COMPANY_TEMPLATE_CSV } from "@/lib/company-list";

/** The partner company list template (synthetic sample rows). */
export async function GET() {
  const me = await getCurrentProfile();
  if (!me || (me.role !== "ospge" && me.role !== "admin")) return new NextResponse("Not allowed", { status: 403 });
  return new NextResponse(COMPANY_TEMPLATE_CSV, {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="partner-companies-template.csv"' },
  });
}
