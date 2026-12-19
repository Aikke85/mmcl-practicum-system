"use client";

import { BUTTON, BUTTON_BASE } from "@/components/ui/button-styles";

export function PrintButton({ label = "Print" }: { label?: string }) {
  return (
    <button type="button" onClick={() => window.print()} className={`${BUTTON_BASE} ${BUTTON.primary} print:hidden`}>
      {label}
    </button>
  );
}
