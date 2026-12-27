/**
 * Upload checks shared by every server action that accepts a file.
 * The type is decided from the file's first bytes, not from what the browser says.
 */

// Vercel refuses request bodies over 4.5 MB, so the app's own limit stays under it.
export const MAX_UPLOAD_MB = 4;
export const MAX_UPLOAD_BYTES = MAX_UPLOAD_MB * 1024 * 1024;

type Kind = "pdf" | "png" | "jpg" | "docx" | "doc";

const SIGNATURES: { kind: Kind; bytes: number[] }[] = [
  { kind: "pdf", bytes: [0x25, 0x50, 0x44, 0x46] }, // %PDF
  { kind: "png", bytes: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a] },
  { kind: "jpg", bytes: [0xff, 0xd8, 0xff] },
  { kind: "docx", bytes: [0x50, 0x4b, 0x03, 0x04] }, // ZIP container (.docx)
  { kind: "doc", bytes: [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1] }, // OLE (.doc)
];

export const MIME: Record<Kind, string> = {
  pdf: "application/pdf",
  png: "image/png",
  jpg: "image/jpeg",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  doc: "application/msword",
};

export function sniff(head: Uint8Array): Kind | null {
  for (const s of SIGNATURES) if (s.bytes.every((b, i) => head[i] === b)) return s.kind;
  return null;
}

/**
 * Reads and checks an uploaded file. Returns the bytes and the detected type,
 * or an error message for the user.
 */
export async function readUpload(
  file: File,
  allowed: Kind[],
  label = "Upload a PDF, JPG, PNG, or Word file.",
): Promise<{ bytes: Buffer; mime: string; error: null } | { bytes: null; mime: null; error: string }> {
  if (file.size > MAX_UPLOAD_BYTES) return { bytes: null, mime: null, error: `Files must be ${MAX_UPLOAD_MB} MB or smaller.` };
  const bytes = Buffer.from(await file.arrayBuffer());
  const kind = sniff(bytes.subarray(0, 8));
  if (!kind || !allowed.includes(kind)) return { bytes: null, mime: null, error: label };
  return { bytes, mime: MIME[kind], error: null };
}
