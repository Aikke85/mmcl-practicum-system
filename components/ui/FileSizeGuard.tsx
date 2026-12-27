"use client";

import { useEffect } from "react";
import { MAX_UPLOAD_BYTES, MAX_UPLOAD_MB } from "@/lib/files";

/**
 * Stops a too-large file at the moment it is chosen, in every upload form (admin hand walk
 * 2026-12-10, finding Ad8). The server's own check (lib/files.ts) answers files up to the
 * request limit, but a bigger request is refused before the action runs (next.config.mjs
 * bodySizeLimit; on Vercel, 4.5 MB), so the person saw "Something went wrong" instead of a message.
 * Listens in the capture phase, before the form's own handlers, and clears the choice.
 */
export function FileSizeGuard() {
  useEffect(() => {
    const onChange = (e: Event) => {
      const input = e.target;
      if (!(input instanceof HTMLInputElement) || input.type !== "file" || !input.files) return;
      const big = Array.from(input.files).find((f) => f.size > MAX_UPLOAD_BYTES);
      if (!big) return;
      input.value = "";
      window.alert(`${big.name} is ${(big.size / 1024 / 1024).toFixed(1)} MB. Files must be ${MAX_UPLOAD_MB} MB or smaller. Choose a smaller file.`);
    };
    document.addEventListener("change", onChange, true);
    return () => document.removeEventListener("change", onChange, true);
  }, []);
  return null;
}
