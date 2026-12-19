import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentProfile } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { decryptBytes, IntegrityError } from "@/lib/crypto";

export const dynamic = "force-dynamic";

/**
 * Downloads the blank form attached to a checklist item (/api/templates/<stage id>).
 * Blank school forms carry no personal data, so any signed-in, active user may
 * download them: coordinators from their checklist page, and interns, advisers and
 * company supervisors from the link a coordinator sends them. The file is checked
 * (HMAC-SHA256) and decrypted on the way out, like every stored document.
 */
export async function GET(_request: Request, props: { params: Promise<{ id: string }> }) {
  const { id } = await props.params;
  const me = await getCurrentProfile();
  if (!me) return new NextResponse("Not signed in", { status: 401 });

  const { data: stage } = await db()
    .from("pre_deployment_stage")
    .select("template_path, template_hmac, template_name, template_mime")
    .eq("stage_id", id)
    .maybeSingle();
  if (!stage?.template_path || !stage.template_hmac) return new NextResponse("This checklist item has no form attached.", { status: 404 });

  const { data: blob, error } = await db().storage.from("documents").download(stage.template_path);
  if (error || !blob) return new NextResponse("File missing from storage", { status: 404 });

  try {
    const plain = decryptBytes(Buffer.from(await blob.arrayBuffer()), stage.template_hmac);
    await audit(me, "stage_template.download", "pre_deployment_stage", id);
    return new NextResponse(plain, {
      headers: {
        "Content-Type": stage.template_mime || "application/octet-stream",
        "Content-Disposition": `attachment; filename="${encodeURIComponent(stage.template_name ?? "form")}"`,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (err) {
    if (err instanceof IntegrityError) {
      await audit(me, "file.integrity_failed", "pre_deployment_stage", id);
      return new NextResponse("This file failed its integrity check and may have been tampered with.", { status: 409 });
    }
    throw err;
  }
}
