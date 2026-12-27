"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/Form";
import { issueActivationCode, type CodeState } from "@/app/coordinator/actions";
import { formatDate } from "@/lib/time";

/** Issues a supervisor's activation code and shows it here once. It is never put in a URL or stored readable. */
export function ActivationCodeButton({ id, name }: { id: string; name: string }) {
  const [state, action] = useActionState<CodeState, FormData>(issueActivationCode, {});
  return (
    <div className="space-y-1">
      <form action={action}>
        <input type="hidden" name="id" value={id} />
        <Button variant="secondary" pendingText="Creating…" className="whitespace-nowrap min-h-11 sm:!min-h-7 !px-2 !py-0.5 !text-xs" confirm={`Create a new activation code for ${name}? Any earlier unused code stops working.`}>
          {state.code ? "New code" : "Activation code"}
        </Button>
      </form>
      {state.error && (
        <p role="alert" className="text-xs text-brand">
          {state.error}
        </p>
      )}
      {state.code && (
        <div role="status" className="rounded-md border border-border bg-surface p-2 text-xs">
          <p>
            Code for {state.name}: <strong className="font-mono text-base tracking-widest text-ink">{state.code}</strong>
          </p>
          <p className="text-muted">
            Give it to the supervisor yourself (not through the student). Works once, until {formatDate(state.expires ?? "")}. It won&apos;t be shown again.
          </p>
        </div>
      )}
    </div>
  );
}
