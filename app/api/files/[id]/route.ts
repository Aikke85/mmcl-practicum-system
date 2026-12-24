import { NextResponse, type NextRequest } from "next/server";
import { db, getPlacement, mapSubmission, mapVisit } from "@/lib/db";
import { getCurrentProfile } from "@/lib/auth";
import { canViewPlacement } from "@/lib/access";
import { audit } from "@/lib/audit";
import { decryptBytes, IntegrityError } from "@/lib/crypto";
import { MIME, sniff } from "@/lib/files";

export const dynamic = "force-dynamic";

// Streams a stored document after checking access, verifying its
// HMAC-SHA256 signature, and decrypting it (Encrypt-then-MAC).
// /api/files/<submission id>           requirement submission
// /api/files/<report id>?kind=visit    adviser visit proof
export async function GET(request: NextRequest, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  const me = await getCurrentProfile();
  if (!me) return new NextResponse("Not signed in", { status: 401 });
  // Company supervisors must not see school documents or adviser visit proofs (DUR-23 dropped, §3a).
  if (me.role === "hte") return new NextResponse("Forbidden", { status: 403 });

  const isVisit = request.nextUrl.searchParams.get("kind") === "visit";
  let file: { placementId: string; path: string | null; hmac: string | null; name: string | null; mime: string | null } | null = null;
  if (isVisit) {
    const { data } = await db().from("progress_report").select("*").eq("report_id", params.id).maybeSingle();
    if (data) {
      const v = mapVisit(data);
      file = { placementId: v.placement_id, path: v.proof_path, hmac: v.proof_hmac, name: v.proof_name, mime: null };
    }
  } else {
    const { data } = await db().from("student_stage_submission").select("*").eq("submission_id", params.id).maybeSingle();
    if (data) {
      const s = mapSubmission(data);
      file = { placementId: s.placement_id, path: s.file_path, hmac: s.file_hmac, name: s.file_name, mime: s.mime_type };
    }
  }
  if (!file?.path || !file.hmac) return new NextResponse("Not found", { status: 404 });

  const placement = await getPlacement(file.placementId);
  if (!placement || !(await canViewPlacement(me, placement))) return new NextResponse("Forbidden", { status: 403 });

  const { data: blob, error } = await db().storage.from("documents").download(file.path);
  if (error || !blob) return new NextResponse("File missing from storage", { status: 404 });

  try {
    const plain = decryptBytes(Buffer.from(await blob.arrayBuffer()), file.hmac);
    await audit(me, isVisit ? "visit_proof.view" : "submission.view", isVisit ? "progress_report" : "student_stage_submission", params.id);
    // Visit proofs have no stored type; they passed the same signature check on upload, so detect it again.
    const kind = file.mime ? null : sniff(plain.subarray(0, 8));
    return new NextResponse(plain, {
      headers: {
        "Content-Type": file.mime || (kind ? MIME[kind] : "application/octet-stream"),
        "Content-Disposition": `inline; filename="${encodeURIComponent(file.name ?? "document")}"`,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (err) {
    if (err instanceof IntegrityError) {
      await audit(me, "file.integrity_failed", isVisit ? "progress_report" : "student_stage_submission", params.id);
      return new NextResponse("This file failed its integrity check and may have been tampered with.", { status: 409 });
    }
    throw err;
  }
}
