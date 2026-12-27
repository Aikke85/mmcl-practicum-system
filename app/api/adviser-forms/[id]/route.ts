import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentProfile } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { decryptBytes, IntegrityError } from "@/lib/crypto";

export const dynamic = "force-dynamic";

/**
 * Downloads an adviser form (/api/adviser-forms/<form id>, DUR-20).
 * Advisers and coordinators get the forms of their own program and the all-program ones; the admin gets every form.
 * Students and company supervisors never get adviser forms (aike, 2026-12-07).
 * The file is checked (HMAC-SHA256) and decrypted on the way out, like every stored document.
 */
export async function GET(_request: Request, props: { params: Promise<{ id: string }> }) {
  const { id } = await props.params;
  const me = await getCurrentProfile();
  if (!me) return new NextResponse("Not signed in", { status: 401 });
  if (!["faculty", "coordinator", "admin"].includes(me.role)) return new NextResponse("Adviser forms are for practicum advisers and coordinators.", { status: 403 });

  const { data: row } = await db().from("adviser_form").select("program_id, file_path, file_hmac, file_name, file_mime").eq("form_id", id).maybeSingle();
  if (!row) return new NextResponse("Form not found.", { status: 404 });
  if (me.role !== "admin" && row.program_id && row.program_id !== me.program_id) return new NextResponse("That form belongs to another program.", { status: 403 });

  const { data: blob, error } = await db().storage.from("documents").download(row.file_path);
  if (error || !blob) return new NextResponse("File missing from storage", { status: 404 });

  try {
    const plain = decryptBytes(Buffer.from(await blob.arrayBuffer()), row.file_hmac);
    await audit(me, "adviser_form.download", "adviser_form", id);
    return new NextResponse(plain, {
      headers: {
        "Content-Type": row.file_mime || "application/octet-stream",
        "Content-Disposition": `attachment; filename="${encodeURIComponent(row.file_name ?? "form")}"`,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (err) {
    if (err instanceof IntegrityError) {
      await audit(me, "file.integrity_failed", "adviser_form", id);
      return new NextResponse("This file failed its integrity check and may have been tampered with.", { status: 409 });
    }
    throw err;
  }
}
